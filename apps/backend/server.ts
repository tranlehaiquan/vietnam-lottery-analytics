import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { getDatabase } from './db.ts';
import { crawlRange } from './crawler.ts';
import { getProvinces, computeAnalytics, getPrizeNames } from './analytics.ts';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Feature flag: set ALLOW_CRAWL=true to enable the /api/crawl endpoint
const ALLOW_CRAWL = process.env.ALLOW_CRAWL === 'true';
console.log(`[FeatureFlag] allow_crawl = ${ALLOW_CRAWL}`);

app.use(cors());
app.use(express.json());

// Global rate limiter: 100 requests per minute per IP
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

// Stricter limiter for expensive crawl operations: 3 requests per 10 minutes per IP
const crawlLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many crawl requests. Please wait before retrying.' }
});

// Apply global limiter to all /api routes
app.use('/api', apiLimiter);

// Log requests
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// --- Types for request/response ---

interface CrawlRequestBody {
  region?: string;
  days?: number | string;
  override?: boolean;
}

interface ResultsQuery {
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
  page?: string;
  limit?: string;
}

interface AnalyticsQuery {
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
  prizeNames?: string;
}

interface DrawingRow {
  id: number;
  region: string;
  province: string;
  date: string;
}

interface PrizeRow {
  prize_name: string;
  value: string;
}

// Crawl trigger endpoint — gated by ALLOW_CRAWL feature flag
app.post('/api/crawl', crawlLimiter, async (req: Request<object, object, CrawlRequestBody>, res: Response) => {
  if (!ALLOW_CRAWL) {
    res.status(403).json({
      error: 'Crawling is disabled on this instance.',
      hint: 'Set the ALLOW_CRAWL=true environment variable to enable this endpoint.'
    });
    return;
  }

  const { region, days, override } = req.body;
  if (!region) {
    res.status(400).json({ error: 'Region parameter is required' });
    return;
  }

  const daysCount = parseInt(String(days)) || 100;
  const forceOverride = override === true;
  console.log(`Triggering crawl: region=${region}, days=${daysCount}, override=${forceOverride}`);

  try {
    const result = await crawlRange(region, daysCount, { override: forceOverride });
    res.json({
      message: `Successfully crawled region: ${region}`,
      ...result
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Crawl trigger error:', err);
    res.status(500).json({ error: 'Crawl failed', details: message });
  }
});

// Provinces endpoint
app.get('/api/provinces', (_req: Request, res: Response) => {
  try {
    const list = getProvinces();
    res.json(list);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: 'Failed to retrieve provinces', details: message });
  }
});

// Prizes endpoint
app.get('/api/prizes', (req: Request, res: Response) => {
  const { region } = req.query;
  try {
    const list = getPrizeNames(region as string | undefined);
    res.json(list);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: 'Failed to retrieve prizes', details: message });
  }
});

// Raw results listing endpoint
app.get('/api/results', (req: Request<object, object, object, ResultsQuery>, res: Response) => {
  const { region, province, startDate, endDate, page = '1', limit = '10' } = req.query;
  const db = getDatabase();

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    // Count query
    let countSql = 'SELECT COUNT(*) as total FROM drawings d WHERE 1=1';
    let sql = `
      SELECT d.id, d.region, d.province, d.date
      FROM drawings d
      WHERE 1=1
    `;
    const params: string[] = [];

    if (region) {
      countSql += ' AND d.region = ?';
      sql += ' AND d.region = ?';
      params.push(region);
    }
    if (province) {
      countSql += ' AND d.province = ?';
      sql += ' AND d.province = ?';
      params.push(province);
    }
    if (startDate) {
      countSql += ' AND d.date >= ?';
      sql += ' AND d.date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      countSql += ' AND d.date <= ?';
      sql += ' AND d.date <= ?';
      params.push(endDate);
    }

    const totalCount = (db.prepare(countSql).all(...params) as Array<{ total: number }>)[0].total;

    sql += ' ORDER BY d.date DESC, d.id DESC LIMIT ? OFFSET ?';
    const drawings = db.prepare(sql).all(...params, limitNum, offset) as DrawingRow[];

    // Attach prize results for each drawing
    const detailedDrawings = drawings.map(d => {
      const prizes = db.prepare(`
        SELECT prize_name, value 
        FROM prize_results 
        WHERE drawing_id = ?
        ORDER BY 
          CASE prize_name 
            WHEN 'DB' THEN 0 
            ELSE CAST(prize_name AS INTEGER) 
          END
      `).all(d.id) as PrizeRow[];
      return { ...d, prizes };
    });

    res.json({
      drawings: detailedDrawings,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(totalCount / limitNum)
      }
    });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Failed to query results:', err);
    res.status(500).json({ error: 'Query failed', details: message });
  }
});

// Analytics endpoint
app.get('/api/analytics', (req: Request<object, object, object, AnalyticsQuery>, res: Response) => {
  const { region, province, startDate, endDate, prizeNames } = req.query;

  try {
    const parsedPrizeNames = prizeNames ? prizeNames.split(',').map(s => s.trim()).filter(Boolean) : undefined;
    const stats = computeAnalytics({ 
      region, 
      province, 
      startDate, 
      endDate, 
      prizeNames: parsedPrizeNames 
    });
    res.json(stats);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Failed to compute analytics:', err);
    res.status(500).json({ error: 'Analytics calculation failed', details: message });
  }
});

// Winning history details for a specific number and prize
app.get('/api/winning-history', (req: Request, res: Response) => {
  const { region, province, startDate, endDate, prizeName, number } = req.query;
  const db = getDatabase();

  if (!prizeName || !number) {
    res.status(400).json({ error: 'prizeName and number parameters are required' });
    return;
  }

  try {
    let sql = `
      SELECT d.id, d.region, d.province, d.date, r.prize_name, r.value
      FROM drawings d
      JOIN prize_results r ON d.id = r.drawing_id
      WHERE r.prize_name = ? AND SUBSTR(r.value, -2) = ?
    `;
    const params: string[] = [prizeName as string, number as string];

    if (region) {
      sql += ' AND d.region = ?';
      params.push(region as string);
    }
    if (province) {
      sql += ' AND d.province = ?';
      params.push(province as string);
    }
    if (startDate) {
      sql += ' AND d.date >= ?';
      params.push(startDate as string);
    }
    if (endDate) {
      sql += ' AND d.date <= ?';
      params.push(endDate as string);
    }

    sql += ' ORDER BY d.date DESC, d.id DESC LIMIT 50';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Failed to query winning history:', err);
    res.status(500).json({ error: 'Query failed', details: message });
  }
});

// Number Search API endpoint - returns stats, prize breakdown, geography breakdown and last 100 winning drawings
interface NumberSearchQuery {
  number?: string;
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
}

app.get('/api/number-search', (req: Request<object, object, object, NumberSearchQuery>, res: Response) => {
  const { number, region, province, startDate, endDate } = req.query;
  const db = getDatabase();

  if (!number || number.length < 2 || number.length > 6) {
    res.status(400).json({ error: 'A number between 2 and 6 digits is required' });
    return;
  }

  try {
    const len = number.length;
    const params: (string | number)[] = [len, number];

    // Base filters
    let filterSql = '';
    if (region) {
      filterSql += ' AND d.region = ?';
      params.push(region);
    }
    if (province) {
      filterSql += ' AND d.province = ?';
      params.push(province);
    }
    if (startDate) {
      filterSql += ' AND d.date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      filterSql += ' AND d.date <= ?';
      params.push(endDate);
    }

    // 1. Aggregation (total wins and last seen date)
    const aggSql = `
      SELECT COUNT(*) as totalWins, MAX(d.date) as lastSeen
      FROM drawings d
      JOIN prize_results r ON d.id = r.drawing_id
      WHERE SUBSTR(r.value, -?) = ? ${filterSql}
    `;
    const aggResult = (db.prepare(aggSql).all(...params) as Array<{ totalWins: number; lastSeen: string | null }>)[0];

    // 2. Prize Level Breakdown
    const prizeSql = `
      SELECT r.prize_name as prizeName, COUNT(*) as count
      FROM drawings d
      JOIN prize_results r ON d.id = r.drawing_id
      WHERE SUBSTR(r.value, -?) = ? ${filterSql}
      GROUP BY r.prize_name
      ORDER BY 
        CASE r.prize_name 
          WHEN 'DB' THEN 0 
          ELSE CAST(r.prize_name AS INTEGER) 
        END
    `;
    const prizeBreakdown = db.prepare(prizeSql).all(...params) as Array<{ prizeName: string; count: number }>;

    // 3. Region and Province Breakdown
    const geoSql = `
      SELECT d.region, d.province, COUNT(*) as count
      FROM drawings d
      JOIN prize_results r ON d.id = r.drawing_id
      WHERE SUBSTR(r.value, -?) = ? ${filterSql}
      GROUP BY d.region, d.province
      ORDER BY count DESC
    `;
    const geoBreakdown = db.prepare(geoSql).all(...params) as Array<{ region: string; province: string; count: number }>;

    // 4. Detailed history log (last 100 drawings)
    const listSql = `
      SELECT d.id, d.region, d.province, d.date, r.prize_name as prizeName, r.value
      FROM drawings d
      JOIN prize_results r ON d.id = r.drawing_id
      WHERE SUBSTR(r.value, -?) = ? ${filterSql}
      ORDER BY d.date DESC, d.id DESC
      LIMIT 100
    `;
    const historyList = db.prepare(listSql).all(...params) as Array<{ id: number; region: string; province: string; date: string; prizeName: string; value: string }>;

    res.json({
      stats: {
        totalWins: aggResult?.totalWins || 0,
        lastSeen: aggResult?.lastSeen || null
      },
      prizeBreakdown,
      geoBreakdown,
      historyList
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Failed to query number search:', err);
    res.status(500).json({ error: 'Query failed', details: message });
  }
});

app.listen(PORT, () => {
  console.log(`Express API Server running on port ${PORT}`);
});
