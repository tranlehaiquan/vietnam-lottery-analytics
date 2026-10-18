import { client } from '../client.ts';

export interface AnalyticsFilter {
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
  prizeNames?: string[];
}

export interface NumberFrequencyStat {
  number: string;
  count: number;
  percent: number;
  isKep: boolean;
  sum: number;
}

export interface FrequencyResult {
  totalDrawings: number;
  totalTails: number;
  numbers: NumberFrequencyStat[];
  kepStats: NumberFrequencyStat[];
}

export interface NumberGapStat {
  number: string;
  gap: number;
  count: number;
  lastSeen: string | null;
}

export interface GapResult {
  totalDrawings: number;
  numbers: NumberGapStat[];
}

export interface DigitStat {
  digit: string;
  count: number;
  percent: number;
}

export interface SumStat {
  sum: number;
  count: number;
  percent: number;
}

export interface DigitsResult {
  totalTails: number;
  headStats: DigitStat[];
  tailStats: DigitStat[];
  sumStats: SumStat[];
}

// Helper to build SQL WHERE clauses and parameter arrays
function buildFilterClauses(filter: AnalyticsFilter, drawingPrefix = 'd.', prizePrefix = 'r.') {
  const clauses: string[] = ['1=1'];
  const args: (string | number)[] = [];

  if (filter.region) {
    clauses.push(`${drawingPrefix}region = ?`);
    args.push(filter.region);
  }
  if (filter.province) {
    clauses.push(`${drawingPrefix}province = ?`);
    args.push(filter.province);
  }
  if (filter.startDate) {
    clauses.push(`${drawingPrefix}date >= ?`);
    args.push(filter.startDate);
  }
  if (filter.endDate) {
    clauses.push(`${drawingPrefix}date <= ?`);
    args.push(filter.endDate);
  }
  if (filter.prizeNames && filter.prizeNames.length > 0) {
    const placeholders = filter.prizeNames.map(() => '?').join(',');
    clauses.push(`${prizePrefix}prize_name IN (${placeholders})`);
    args.push(...filter.prizeNames);
  }

  return { whereSql: clauses.join(' AND '), args };
}

export async function getFrequencyStats(filter: AnalyticsFilter): Promise<FrequencyResult> {
  const { whereSql, args } = buildFilterClauses(filter);

  // 1. Get total drawings matching criteria
  const drawingsCountSql = `
    SELECT COUNT(DISTINCT d.id) as total
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE ${whereSql}
  `;
  const drawingsCountRes = await client.execute({ sql: drawingsCountSql, args });
  const totalDrawings = Number(drawingsCountRes.rows[0]?.total || 0);

  // 2. Frequency query grouped by 2-digit tail in SQL
  const freqSql = `
    SELECT SUBSTR(r.value, -2) as number, COUNT(*) as count
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE ${whereSql} AND LENGTH(r.value) >= 2
    GROUP BY SUBSTR(r.value, -2)
  `;
  const freqRes = await client.execute({ sql: freqSql, args });

  const countMap = new Map<string, number>();
  let totalTails = 0;
  for (const row of freqRes.rows) {
    const num = String(row.number);
    const count = Number(row.count);
    countMap.set(num, count);
    totalTails += count;
  }

  // Construct results for all 00-99
  const numbers: NumberFrequencyStat[] = [];
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    const count = countMap.get(numStr) || 0;
    const percent = totalTails > 0 ? parseFloat(((count / totalTails) * 100).toFixed(3)) : 0;
    const isKep = numStr[0] === numStr[1];
    const sum = (parseInt(numStr[0], 10) + parseInt(numStr[1], 10)) % 10;

    numbers.push({
      number: numStr,
      count,
      percent,
      isKep,
      sum
    });
  }

  const kepStats = numbers.filter((item) => item.isKep);

  return {
    totalDrawings,
    totalTails,
    numbers,
    kepStats
  };
}

export async function getGapStats(filter: AnalyticsFilter): Promise<GapResult> {
  const { whereSql: drawingWhereSql, args: drawingArgs } = buildFilterClauses(filter, '');
  const { whereSql: fullWhereSql, args: fullArgs } = buildFilterClauses(filter, 'rd.', 'r.');

  // Total drawings count for default gap when number never appeared
  const countSql = `
    SELECT COUNT(*) as total
    FROM drawings
    WHERE ${drawingWhereSql}
  `;
  const countRes = await client.execute({ sql: countSql, args: drawingArgs });
  const totalDrawings = Number(countRes.rows[0]?.total || 0);

  // CTE query using SQLite window function for gap calculation
  const gapSql = `
    WITH ranked_drawings AS (
      SELECT id, date, region, province,
             ROW_NUMBER() OVER (ORDER BY date DESC, id DESC) - 1 AS drawing_index
      FROM drawings
      WHERE ${drawingWhereSql}
    )
    SELECT SUBSTR(r.value, -2) as number,
           MIN(rd.drawing_index) as gap,
           MAX(rd.date) as last_seen,
           COUNT(*) as count
    FROM prize_results r
    JOIN ranked_drawings rd ON r.drawing_id = rd.id
    WHERE ${fullWhereSql} AND LENGTH(r.value) >= 2
    GROUP BY SUBSTR(r.value, -2)
  `;
  const gapRes = await client.execute({ sql: gapSql, args: [...drawingArgs, ...fullArgs] });

  const gapMap = new Map<string, { gap: number; count: number; lastSeen: string | null }>();
  for (const row of gapRes.rows) {
    gapMap.set(String(row.number), {
      gap: Number(row.gap),
      count: Number(row.count),
      lastSeen: row.last_seen ? String(row.last_seen) : null
    });
  }

  const numbers: NumberGapStat[] = [];
  for (let i = 0; i < 100; i++) {
    const numStr = String(i).padStart(2, '0');
    const existing = gapMap.get(numStr);
    numbers.push({
      number: numStr,
      gap: existing ? existing.gap : totalDrawings,
      count: existing ? existing.count : 0,
      lastSeen: existing ? existing.lastSeen : null
    });
  }

  // Sort by gap descending (highest gap = longest absent = most overdue)
  numbers.sort((a, b) => b.gap - a.gap || a.number.localeCompare(b.number));

  return {
    totalDrawings,
    numbers
  };
}

export async function getDigitStats(filter: AnalyticsFilter): Promise<DigitsResult> {
  const { totalTails, numbers } = await getFrequencyStats(filter);

  const headCounts: Record<string, number> = {};
  const tailCounts: Record<string, number> = {};
  const sumCounts: Record<number, number> = {};

  for (let i = 0; i < 10; i++) {
    headCounts[String(i)] = 0;
    tailCounts[String(i)] = 0;
    sumCounts[i] = 0;
  }

  for (const item of numbers) {
    const head = item.number[0];
    const tail = item.number[1];
    headCounts[head] += item.count;
    tailCounts[tail] += item.count;
    sumCounts[item.sum] += item.count;
  }

  const headStats: DigitStat[] = Object.keys(headCounts).map((digit) => ({
    digit,
    count: headCounts[digit],
    percent: totalTails > 0 ? parseFloat(((headCounts[digit] / totalTails) * 100).toFixed(3)) : 0
  }));

  const tailStats: DigitStat[] = Object.keys(tailCounts).map((digit) => ({
    digit,
    count: tailCounts[digit],
    percent: totalTails > 0 ? parseFloat(((tailCounts[digit] / totalTails) * 100).toFixed(3)) : 0
  }));

  const sumStats: SumStat[] = Object.keys(sumCounts).map((sumStr) => {
    const sum = Number(sumStr);
    return {
      sum,
      count: sumCounts[sum],
      percent: totalTails > 0 ? parseFloat(((sumCounts[sum] / totalTails) * 100).toFixed(3)) : 0
    };
  });

  return {
    totalTails,
    headStats,
    tailStats,
    sumStats
  };
}
