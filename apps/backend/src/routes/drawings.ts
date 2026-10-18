import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { listDrawings, getDrawingById } from '../db/queries/drawings.ts';
import {
  DrawingsListQuerySchema,
  PaginatedDrawingsResponseSchema,
  DrawingIdParamSchema,
  DrawingResponseSchema,
  ErrorResponseSchema
} from '../schemas/index.ts';

export const drawingsRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get(
    '/drawings',
    {
      schema: {
        tags: ['Drawings'],
        summary: 'List lottery drawings with pagination and prizes inline',
        querystring: DrawingsListQuerySchema,
        response: {
          200: PaginatedDrawingsResponseSchema,
          400: ErrorResponseSchema
        }
      }
    },
    async (request) => {
      const result = await listDrawings(request.query);
      return {
        data: result.drawings,
        pagination: result.pagination
      };
    }
  );

  fastify.get(
    '/drawings/:id',
    {
      schema: {
        tags: ['Drawings'],
        summary: 'Get single lottery drawing by ID with prize results',
        params: DrawingIdParamSchema,
        response: {
          200: DrawingResponseSchema,
          404: ErrorResponseSchema,
          400: ErrorResponseSchema
        }
      }
    },
    async (request, reply) => {
      const { id } = request.params;
      const drawing = await getDrawingById(id);

      if (!drawing) {
        return reply.status(404).send({ error: 'Drawing not found' });
      }

      return drawing;
    }
  );
};
