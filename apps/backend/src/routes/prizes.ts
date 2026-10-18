import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { getPrizeNames } from '../db/queries/drawings.ts';
import { PrizesQuerySchema, ErrorResponseSchema } from '../schemas/index.ts';

export const prizesRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get(
    '/prizes',
    {
      schema: {
        tags: ['Prizes'],
        summary: 'List distinct prize names with optional region filter',
        querystring: PrizesQuerySchema,
        response: {
          200: z.array(z.string()),
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      const { region } = request.query;
      return getPrizeNames(region);
    }
  );
};
