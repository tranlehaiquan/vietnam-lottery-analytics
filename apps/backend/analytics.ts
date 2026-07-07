import { getDatabase } from './db.ts';

// --- Types ---

interface AnalyticsFilter {
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
  prizeNames?: string[];
}

interface ProvinceRow {
  region: string;
  province: string;
}

interface ResultRow {
  drawing_id: number;
  region: string;
  province: string;
  date: string;
  prize_name: string;
  value: string;
}

interface DrawingEntry {
  id: number;
  date: string;
  region: string;
  province: string;
  tails: string[];
}

interface NumberStat {
  number: string;
  count: number;
  percent: number;
  gap: number;
  isKep: boolean;
  sum: number;
}

interface DigitStat {
  digit: string;
  count: number;
  percent: number;
}

interface SumStat {
  sum: number;
  count: number;
  percent: number;
}

export interface AnalyticsResult {
  totalDrawings: number;
  totalTailsCount: number;
  numberStats: NumberStat[];
  headStats: DigitStat[];
  tailStats: DigitStat[];
  sumStats: SumStat[];
  kepStats: NumberStat[];
  ganStats: NumberStat[];
}

export function getProvinces(): ProvinceRow[] {
  const db = getDatabase();
  const query = db.prepare('SELECT DISTINCT region, province FROM drawings ORDER BY region, province');
  return query.all() as ProvinceRow[];
}

export function getPrizeNames(region?: string): string[] {
  const db = getDatabase();
  let sql = 'SELECT DISTINCT r.prize_name FROM prize_results r';
  const params: string[] = [];

  if (region) {
    sql += ' JOIN drawings d ON r.drawing_id = d.id WHERE d.region = ?';
    params.push(region);
  }
  
  sql += ' ORDER BY r.prize_name';
  const query = db.prepare(sql);
  const rows = query.all(...params) as { prize_name: string }[];
  return rows.map(r => r.prize_name);
}

export function computeAnalytics({ region, province, startDate, endDate, prizeNames }: AnalyticsFilter): AnalyticsResult {
  const db = getDatabase();

  // Build dynamic query
  let sql = `
    SELECT d.id as drawing_id, d.region, d.province, d.date, r.prize_name, r.value
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE 1=1
  `;
  const params: string[] = [];

  if (region) {
    sql += ' AND d.region = ?';
    params.push(region);
  }
  if (province) {
    sql += ' AND d.province = ?';
    params.push(province);
  }
  if (startDate) {
    sql += ' AND d.date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND d.date <= ?';
    params.push(endDate);
  }
  if (prizeNames && prizeNames.length > 0) {
    sql += ` AND r.prize_name IN (${prizeNames.map(() => '?').join(',')})`;
    params.push(...prizeNames);
  }

  // Sort chronologically (newest first for gap calculation)
  sql += ' ORDER BY d.date DESC, d.id DESC';

  const rows = db.prepare(sql).all(...params) as ResultRow[];

  // Group by drawing to compute drawing-level statistics and chronological order
  const drawingsMap = new Map<number, DrawingEntry>();
  for (const row of rows) {
    if (!drawingsMap.has(row.drawing_id)) {
      drawingsMap.set(row.drawing_id, {
        id: row.drawing_id,
        date: row.date,
        region: row.region,
        province: row.province,
        tails: []
      });
    }
    const tail = row.value.slice(-2); // Get the 2-digit tail
    if (tail.length === 2 && /^\d+$/.test(tail)) {
      drawingsMap.get(row.drawing_id)!.tails.push(tail);
    }
  }

  // Convert map to array sorted by date descending (newest first)
  const drawings = Array.from(drawingsMap.values()).sort((a, b) => {
    return b.date.localeCompare(a.date) || b.id - a.id;
  });

  const totalDrawings = drawings.length;
  let totalTailsCount = 0;

  // Initialize statistics maps
  const frequencies: Record<string, number> = {};
  const headFrequencies: Record<string, number> = {};
  const tailFrequencies: Record<string, number> = {};
  const sumFrequencies: Record<string, number> = {};
  const gaps: Record<string, number> = {};

  // Initialize lists
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    frequencies[numStr] = 0;
    gaps[numStr] = -1; // -1 means never appeared in the dataset
  }
  for (let i = 0; i < 10; i++) {
    const dStr = String(i);
    headFrequencies[dStr] = 0;
    tailFrequencies[dStr] = 0;
    sumFrequencies[dStr] = 0;
  }

  // Chronological traversal to count frequencies and calculate gaps
  drawings.forEach((drawing, index) => {
    const seenInDrawing = new Set<string>();
    
    drawing.tails.forEach(tail => {
      totalTailsCount++;
      frequencies[tail]++;
      
      // Update head frequency (tens digit)
      const head = tail[0];
      headFrequencies[head]++;

      // Update tail frequency (units digit)
      const tDigit = tail[1];
      tailFrequencies[tDigit]++;

      // Update sum frequency (modulo 10)
      const sum = String((parseInt(head) + parseInt(tDigit)) % 10);
      sumFrequencies[sum]++;

      seenInDrawing.add(tail);
    });

    // Calculate gap for numbers seen in this drawing
    seenInDrawing.forEach(tail => {
      if (gaps[tail] === -1) {
        gaps[tail] = index;
      }
    });
  });

  // For numbers that never appeared, set their gap to totalDrawings
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    if (gaps[numStr] === -1) {
      gaps[numStr] = totalDrawings;
    }
  }

  // Format response data
  const numberStats: NumberStat[] = [];
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    const count = frequencies[numStr];
    const percent = totalTailsCount > 0 ? (count / totalTailsCount) * 100 : 0;
    const isKep = numStr[0] === numStr[1];
    const sumVal = (parseInt(numStr[0]) + parseInt(numStr[1])) % 10;

    numberStats.push({
      number: numStr,
      count,
      percent: parseFloat(percent.toFixed(3)),
      gap: gaps[numStr],
      isKep,
      sum: sumVal
    });
  }

  const headStats: DigitStat[] = Object.keys(headFrequencies).map(digit => ({
    digit,
    count: headFrequencies[digit],
    percent: totalTailsCount > 0 ? parseFloat(((headFrequencies[digit] / totalTailsCount) * 100).toFixed(3)) : 0
  }));

  const tailStats: DigitStat[] = Object.keys(tailFrequencies).map(digit => ({
    digit,
    count: tailFrequencies[digit],
    percent: totalTailsCount > 0 ? parseFloat(((tailFrequencies[digit] / totalTailsCount) * 100).toFixed(3)) : 0
  }));

  const sumStats: SumStat[] = Object.keys(sumFrequencies).map(sum => ({
    sum: parseInt(sum),
    count: sumFrequencies[sum],
    percent: totalTailsCount > 0 ? parseFloat(((sumFrequencies[sum] / totalTailsCount) * 100).toFixed(3)) : 0
  }));

  // Lô Kép subset
  const kepStats = numberStats.filter(item => item.isKep);

  // Top Gaps (Lô Gan)
  const ganStats = [...numberStats].sort((a, b) => b.gap - a.gap);

  return {
    totalDrawings,
    totalTailsCount,
    numberStats,
    headStats,
    tailStats,
    sumStats,
    kepStats,
    ganStats
  };
}
