import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getDatabase } from './db.js';
import { crawlRange } from './crawler.js';
import { getProvinces, computeAnalytics } from './analytics.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// Log requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Crawl trigger endpoint
app.post('/api/crawl', async (req, res) => {
  const { region, days, override } = req.body;
  if (!region) {
    return res.status(400).json({ error: 'Region parameter is required' });
  }

  const daysCount = parseInt(days) || 100;
  const forceOverride = override === true;
  console.log(`Triggering crawl: region=${region}, days=${daysCount}, override=${forceOverride}`);

  try {
    const result = await crawlRange(region, daysCount, { override: forceOverride });
    res.json({
      message: `Successfully crawled region: ${region}`,
      ...result
    });
  } catch (err) {
    console.error('Crawl trigger error:', err);
    res.status(500).json({ error: 'Crawl failed', details: err.message });
  }
});

// Provinces endpoint
app.get('/api/provinces', (req, res) => {
  try {
    const list = getProvinces();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve provinces', details: err.message });
  }
});

// Raw results listing endpoint
app.get('/api/results', (req, res) => {
  const { region, province, startDate, endDate, page = 1, limit = 10 } = req.query;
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
    const params = [];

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

    const totalCount = db.prepare(countSql).all(...params)[0].total;

    sql += ' ORDER BY d.date DESC, d.id DESC LIMIT ? OFFSET ?';
    const drawings = db.prepare(sql).all(...params, limitNum, offset);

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
      `).all(d.id);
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

  } catch (err) {
    console.error('Failed to query results:', err);
    res.status(500).json({ error: 'Query failed', details: err.message });
  }
});

// Analytics endpoint
app.get('/api/analytics', (req, res) => {
  const { region, province, startDate, endDate } = req.query;

  try {
    const stats = computeAnalytics({ region, province, startDate, endDate });
    res.json(stats);
  } catch (err) {
    console.error('Failed to compute analytics:', err);
    res.status(500).json({ error: 'Analytics calculation failed', details: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Express API Server running on port ${PORT}`);
});
