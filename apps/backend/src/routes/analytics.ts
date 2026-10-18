import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { getFrequencyStats, getGapStats, getDigitStats, type AnalyticsFilter } from '../db/queries/analytics.ts';
import {
  AnalyticsQuerySchema,
  FrequencyResponseSchema,
  GapsResponseSchema,
  DigitsResponseSchema,
  ErrorResponseSchema
} from '../schemas/index.ts';

function parseFilter(query: {
  region?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
  prizeNames?: string;
}): AnalyticsFilter {
  const prizeNamesList = query.prizeNames
    ? query.prizeNames.split(',').map((s) => s.trim()).filter(Boolean)
    : undefined;

  return {
    region: query.region,
    province: query.province,
    startDate: query.startDate,
    endDate: query.endDate,
    prizeNames: prizeNamesList
  };
}

export const analyticsRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get(
    '/analytics/frequency',
    {
      schema: {
        tags: ['Analytics'],
        summary: 'Frequency statistics for all 2-digit numbers (00-99) and lô kép',
        querystring: AnalyticsQuerySchema,
        response: {
          200: FrequencyResponseSchema,
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      const filter = parseFilter(request.query);
      return getFrequencyStats(filter);
    }
  );

  fastify.get(
    '/analytics/gaps',
    {
      schema: {
        tags: ['Analytics'],
        summary: 'Lô gan gap statistics (ordered by overdue gaps descending)',
        querystring: AnalyticsQuerySchema,
        response: {
          200: GapsResponseSchema,
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      const filter = parseFilter(request.query);
      return getGapStats(filter);
    }
  );

  fastify.get(
    '/analytics/digits',
    {
      schema: {
        tags: ['Analytics'],
        summary: 'Head, tail, and sum digit distribution statistics',
        querystring: AnalyticsQuerySchema,
        response: {
          200: DigitsResponseSchema,
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      const filter = parseFilter(request.query);
      return getDigitStats(filter);
    }
  );
};
