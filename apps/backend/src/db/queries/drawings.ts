import { eq, and, gte, lte, desc, sql, count } from 'drizzle-orm';
import { db } from '../client.ts';
import { drawings, prizeResults, type Drawing, type PrizeResult } from '../schema.ts';

export interface ListDrawingsParams {
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface DrawingWithPrizes extends Drawing {
  prizes: Array<{
    prizeName: string;
    value: string;
  }>;
}

export interface PaginatedDrawingsResult {
  drawings: DrawingWithPrizes[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export async function listDrawings(params: ListDrawingsParams): Promise<PaginatedDrawingsResult> {
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, Math.min(100, params.limit || 10));
  const offset = (page - 1) * limit;

  const conditions = [];
  if (params.region) {
    conditions.push(eq(drawings.region, params.region));
  }
  if (params.province) {
    conditions.push(eq(drawings.province, params.province));
  }
  if (params.startDate) {
    conditions.push(gte(drawings.date, params.startDate));
  }
  if (params.endDate) {
    conditions.push(lte(drawings.date, params.endDate));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // 1. Get total count
  const countResult = await db
    .select({ total: count() })
    .from(drawings)
    .where(whereClause);
  const total = countResult[0]?.total || 0;

  // 2. Fetch paginated drawings with relational prizes in 1-2 coordinated queries (No N+1)
  const items = await db.query.drawings.findMany({
    where: whereClause,
    orderBy: [desc(drawings.date), desc(drawings.id)],
    limit,
    offset,
    with: {
      prizes: {
        columns: {
          prizeName: true,
          value: true
        }
      }
    }
  });

  // Sort prizes within each drawing properly (DB first, then 1, 2, 3...)
  const formattedItems: DrawingWithPrizes[] = items.map((item) => {
    const sortedPrizes = [...item.prizes].sort((a, b) => {
      if (a.prizeName === 'DB') return -1;
      if (b.prizeName === 'DB') return 1;
      const numA = parseInt(a.prizeName, 10);
      const numB = parseInt(b.prizeName, 10);
      if (!isNaN(numA) && !isNaN(numB)) {
        return numA - numB;
      }
      return a.prizeName.localeCompare(b.prizeName);
    });

    return {
      id: item.id,
      region: item.region,
      province: item.province,
      date: item.date,
      prizes: sortedPrizes
    };
  });

  return {
    drawings: formattedItems,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit) || 1
    }
  };
}

export async function getDrawingById(id: number): Promise<DrawingWithPrizes | null> {
  const item = await db.query.drawings.findFirst({
    where: eq(drawings.id, id),
    with: {
      prizes: {
        columns: {
          prizeName: true,
          value: true
        }
      }
    }
  });

  if (!item) return null;

  const sortedPrizes = [...item.prizes].sort((a, b) => {
    if (a.prizeName === 'DB') return -1;
    if (b.prizeName === 'DB') return 1;
    const numA = parseInt(a.prizeName, 10);
    const numB = parseInt(b.prizeName, 10);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.prizeName.localeCompare(b.prizeName);
  });

  return {
    id: item.id,
    region: item.region,
    province: item.province,
    date: item.date,
    prizes: sortedPrizes
  };
}

export async function insertDrawing(params: { region: string; province: string; date: string }): Promise<number> {
  const existing = await db
    .select({ id: drawings.id })
    .from(drawings)
    .where(
      and(
        eq(drawings.region, params.region),
        eq(drawings.province, params.province),
        eq(drawings.date, params.date)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return existing[0].id;
  }

  const result = await db.insert(drawings).values({
    region: params.region,
    province: params.province,
    date: params.date
  }).returning({ id: drawings.id });

  return result[0].id;
}

export async function insertPrizeResult(params: { drawingId: number; prizeName: string; value: string }): Promise<void> {
  await db.insert(prizeResults).values({
    drawingId: params.drawingId,
    prizeName: params.prizeName,
    value: params.value
  });
}

export async function clearDrawingResults(drawingId: number): Promise<void> {
  await db.delete(prizeResults).where(eq(prizeResults.drawingId, drawingId));
}

export async function getProvinces(region?: string): Promise<Array<{ region: string; province: string }>> {
  const conditions = region ? eq(drawings.region, region) : undefined;
  const rows = await db
    .selectDistinct({
      region: drawings.region,
      province: drawings.province
    })
    .from(drawings)
    .where(conditions)
    .orderBy(drawings.region, drawings.province);

  return rows;
}

export async function getPrizeNames(region?: string): Promise<string[]> {
  if (region) {
    const rows = await db
      .selectDistinct({ prizeName: prizeResults.prizeName })
      .from(prizeResults)
      .innerJoin(drawings, eq(prizeResults.drawingId, drawings.id))
      .where(eq(drawings.region, region))
      .orderBy(prizeResults.prizeName);
    return rows.map((r) => r.prizeName);
  }

  const rows = await db
    .selectDistinct({ prizeName: prizeResults.prizeName })
    .from(prizeResults)
    .orderBy(prizeResults.prizeName);

  return rows.map((r) => r.prizeName);
}
