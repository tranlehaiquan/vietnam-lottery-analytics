import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { searchNumber, searchPrizes } from '../db/queries/search.ts';
import {
  NumberSearchParamSchema,
  NumberSearchQuerySchema,
  NumberSearchResponseSchema,
  PrizeSearchQuerySchema,
  PrizeSearchResponseSchema,
  ErrorResponseSchema
} from '../schemas/index.ts';

export const searchRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get(
    '/search/numbers/:number',
    {
      schema: {
        tags: ['Search'],
        summary: 'Search winning stats and history for a 2-6 digit number',
        params: NumberSearchParamSchema,
        querystring: NumberSearchQuerySchema,
        response: {
          200: NumberSearchResponseSchema,
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      const { number } = request.params;
      return searchNumber({
        number,
        ...request.query
      });
    }
  );

  fastify.get(
    '/search/prizes',
    {
      schema: {
        tags: ['Search'],
        summary: 'Search winning history filtered by prize name and 2-digit number',
        querystring: PrizeSearchQuerySchema,
        response: {
          200: PrizeSearchResponseSchema,
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      return searchPrizes(request.query);
    }
  );
};
