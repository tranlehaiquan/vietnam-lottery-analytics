import { z } from 'zod';

// --- Shared & Common Schemas ---

export const ErrorResponseSchema = z.object({
  error: z.string(),
  details: z.any().optional(),
  hint: z.string().optional()
});

export const RegionEnum = z.enum(['MB', 'MN', 'MT']);

export const RegionItemSchema = z.object({
  id: z.string(),
  name: z.string()
});

export const ProvinceItemSchema = z.object({
  region: z.string(),
  province: z.string()
});

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

export const FilterQuerySchema = z.object({
  region: RegionEnum.optional(),
  province: z.string().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD').optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD').optional()
});

// --- Drawings Schemas ---

export const DrawingsListQuerySchema = FilterQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

export const DrawingPrizeSchema = z.object({
  prizeName: z.string(),
  value: z.string()
});

export const DrawingResponseSchema = z.object({
  id: z.number(),
  region: z.string(),
  province: z.string(),
  date: z.string(),
  prizes: z.array(DrawingPrizeSchema)
});

export const PaginatedDrawingsResponseSchema = z.object({
  data: z.array(DrawingResponseSchema),
  pagination: z.object({
    total: z.number(),
    page: z.number(),
    limit: z.number(),
    pages: z.number()
  })
});

export const DrawingIdParamSchema = z.object({
  id: z.coerce.number().int().min(1)
});

// --- Prizes Schemas ---

export const PrizesQuerySchema = z.object({
  region: RegionEnum.optional()
});

export const RegionParamSchema = z.object({
  regionId: z.string()
});

// --- Analytics Schemas ---

export const AnalyticsQuerySchema = FilterQuerySchema.extend({
  prizeNames: z.string().optional() // Comma-separated list of prize names
});

export const FrequencyItemSchema = z.object({
  number: z.string(),
  count: z.number(),
  percent: z.number(),
  isKep: z.boolean(),
  sum: z.number()
});

export const FrequencyResponseSchema = z.object({
  totalDrawings: z.number(),
  totalTails: z.number(),
  numbers: z.array(FrequencyItemSchema),
  kepStats: z.array(FrequencyItemSchema)
});

export const GapItemSchema = z.object({
  number: z.string(),
  gap: z.number(),
  count: z.number(),
  lastSeen: z.string().nullable()
});

export const GapsResponseSchema = z.object({
  totalDrawings: z.number(),
  numbers: z.array(GapItemSchema)
});

export const DigitStatSchema = z.object({
  digit: z.string(),
  count: z.number(),
  percent: z.number()
});

export const SumStatSchema = z.object({
  sum: z.number(),
  count: z.number(),
  percent: z.number()
});

export const DigitsResponseSchema = z.object({
  totalTails: z.number(),
  headStats: z.array(DigitStatSchema),
  tailStats: z.array(DigitStatSchema),
  sumStats: z.array(SumStatSchema)
});

// --- Search Schemas ---

export const NumberSearchParamSchema = z.object({
  number: z.string().regex(/^\d{2,6}$/, 'Number must be between 2 and 6 digits')
});

export const NumberSearchQuerySchema = FilterQuerySchema;

export const SearchHistoryEntrySchema = z.object({
  id: z.number(),
  region: z.string(),
  province: z.string(),
  date: z.string(),
  prizeName: z.string(),
  value: z.string()
});

export const NumberSearchResponseSchema = z.object({
  stats: z.object({
    totalWins: z.number(),
    lastSeen: z.string().nullable()
  }),
  prizeBreakdown: z.array(
    z.object({
      prizeName: z.string(),
      count: z.number()
    })
  ),
  geoBreakdown: z.array(
    z.object({
      region: z.string(),
      province: z.string(),
      count: z.number()
    })
  ),
  history: z.array(SearchHistoryEntrySchema)
});

export const PrizeSearchQuerySchema = FilterQuerySchema.extend({
  prizeName: z.string().min(1, 'prizeName parameter is required'),
  number: z.string().min(2, 'number parameter is required')
});

export const PrizeSearchResponseSchema = z.array(SearchHistoryEntrySchema);

// --- Admin / Crawl Schemas ---

export const CrawlRequestSchema = z.object({
  region: z.string().min(1, 'Region parameter is required'),
  days: z.coerce.number().int().min(1).default(100),
  override: z.boolean().default(false)
});

export const CrawlResponseSchema = z.object({
  message: z.string(),
  totalDrawingsScraped: z.number(),
  drawingsCount: z.number().optional(),
  success: z.boolean().optional()
});
