import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { getProvinces } from '../db/queries/drawings.ts';
import { RegionItemSchema, RegionParamSchema, ErrorResponseSchema } from '../schemas/index.ts';

export const regionsRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get(
    '/regions',
    {
      schema: {
        tags: ['Regions'],
        summary: 'List all lottery regions',
        response: {
          200: z.array(RegionItemSchema)
        }
      }
    },
    async () => {
      return [
        { id: 'MB', name: 'Miền Bắc' },
        { id: 'MN', name: 'Miền Nam' },
        { id: 'MT', name: 'Miền Trung' }
      ];
    }
  );

  fastify.get(
    '/regions/:regionId/provinces',
    {
      schema: {
        tags: ['Regions'],
        summary: 'List provinces in a region',
        params: RegionParamSchema,
        response: {
          200: z.array(z.string()),
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      const { regionId } = request.params;
      const rows = await getProvinces(regionId);
      return rows.map((r) => r.province);
    }
  );
};
