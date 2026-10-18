import { client } from '../client.ts';

export interface NumberSearchParams {
  number: string;
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
}

export interface PrizeSearchParams {
  prizeName: string;
  number: string;
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
}

export interface NumberSearchHistoryEntry {
  id: number;
  region: string;
  province: string;
  date: string;
  prizeName: string;
  value: string;
}

export interface NumberSearchResult {
  stats: {
    totalWins: number;
    lastSeen: string | null;
  };
  prizeBreakdown: Array<{
    prizeName: string;
    count: number;
  }>;
  geoBreakdown: Array<{
    region: string;
    province: string;
    count: number;
  }>;
  history: NumberSearchHistoryEntry[];
}

export async function searchNumber(params: NumberSearchParams): Promise<NumberSearchResult> {
  const len = params.number.length;
  const filterClauses = ['SUBSTR(r.value, -?) = ?'];
  const args: (string | number)[] = [len, params.number];

  if (params.region) {
    filterClauses.push('d.region = ?');
    args.push(params.region);
  }
  if (params.province) {
    filterClauses.push('d.province = ?');
    args.push(params.province);
  }
  if (params.startDate) {
    filterClauses.push('d.date >= ?');
    args.push(params.startDate);
  }
  if (params.endDate) {
    filterClauses.push('d.date <= ?');
    args.push(params.endDate);
  }

  const whereSql = filterClauses.join(' AND ');

  // 1. Stats aggregation
  const aggSql = `
    SELECT COUNT(*) as totalWins, MAX(d.date) as lastSeen
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE ${whereSql}
  `;
  const aggRes = await client.execute({ sql: aggSql, args });
  const totalWins = Number(aggRes.rows[0]?.totalWins || 0);
  const lastSeen = aggRes.rows[0]?.lastSeen ? String(aggRes.rows[0]?.lastSeen) : null;

  // 2. Prize Breakdown
  const prizeSql = `
    SELECT r.prize_name as prizeName, COUNT(*) as count
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE ${whereSql}
    GROUP BY r.prize_name
    ORDER BY 
      CASE r.prize_name 
        WHEN 'DB' THEN 0 
        ELSE CAST(r.prize_name AS INTEGER) 
      END
  `;
  const prizeRes = await client.execute({ sql: prizeSql, args });
  const prizeBreakdown = prizeRes.rows.map((row) => ({
    prizeName: String(row.prizeName),
    count: Number(row.count)
  }));

  // 3. Geo Breakdown
  const geoSql = `
    SELECT d.region, d.province, COUNT(*) as count
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE ${whereSql}
    GROUP BY d.region, d.province
    ORDER BY count DESC
  `;
  const geoRes = await client.execute({ sql: geoSql, args });
  const geoBreakdown = geoRes.rows.map((row) => ({
    region: String(row.region),
    province: String(row.province),
    count: Number(row.count)
  }));

  // 4. Last 100 history items
  const historySql = `
    SELECT d.id, d.region, d.province, d.date, r.prize_name as prizeName, r.value
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE ${whereSql}
    ORDER BY d.date DESC, d.id DESC
    LIMIT 100
  `;
  const historyRes = await client.execute({ sql: historySql, args });
  const history = historyRes.rows.map((row) => ({
    id: Number(row.id),
    region: String(row.region),
    province: String(row.province),
    date: String(row.date),
    prizeName: String(row.prizeName),
    value: String(row.value)
  }));

  return {
    stats: {
      totalWins,
      lastSeen
    },
    prizeBreakdown,
    geoBreakdown,
    history
  };
}

export async function searchPrizes(params: PrizeSearchParams): Promise<NumberSearchHistoryEntry[]> {
  const filterClauses = ['r.prize_name = ?', 'SUBSTR(r.value, -2) = ?'];
  const args: (string | number)[] = [params.prizeName, params.number];

  if (params.region) {
    filterClauses.push('d.region = ?');
    args.push(params.region);
  }
  if (params.province) {
    filterClauses.push('d.province = ?');
    args.push(params.province);
  }
  if (params.startDate) {
    filterClauses.push('d.date >= ?');
    args.push(params.startDate);
  }
  if (params.endDate) {
    filterClauses.push('d.date <= ?');
    args.push(params.endDate);
  }

  const whereSql = filterClauses.join(' AND ');

  const sql = `
    SELECT d.id, d.region, d.province, d.date, r.prize_name as prizeName, r.value
    FROM drawings d
    JOIN prize_results r ON d.id = r.drawing_id
    WHERE ${whereSql}
    ORDER BY d.date DESC, d.id DESC
    LIMIT 50
  `;

  const res = await client.execute({ sql, args });
  return res.rows.map((row) => ({
    id: Number(row.id),
    region: String(row.region),
    province: String(row.province),
    date: String(row.date),
    prizeName: String(row.prizeName),
    value: String(row.value)
  }));
}
