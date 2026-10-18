import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { crawlRange } from '../crawler.ts';
import { CrawlRequestSchema, CrawlResponseSchema, ErrorResponseSchema } from '../schemas/index.ts';

const ALLOW_CRAWL = process.env.ALLOW_CRAWL === 'true';

export const adminRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.post(
    '/admin/crawl',
    {
      config: {
        rateLimit: {
          max: 3,
          timeWindow: 10 * 60 * 1000
        }
      },
      schema: {
        tags: ['Admin'],
        summary: 'Trigger crawler sync for a region (gated by ALLOW_CRAWL=true)',
        body: CrawlRequestSchema,
        response: {
          200: CrawlResponseSchema,
          400: ErrorResponseSchema,
          403: ErrorResponseSchema,
          500: ErrorResponseSchema
        }
      }
    },
    async (request, reply) => {
      if (!ALLOW_CRAWL) {
        return reply.status(403).send({
          error: 'Crawling is disabled on this instance.',
          hint: 'Set the ALLOW_CRAWL=true environment variable to enable this endpoint.'
        });
      }

      const { region, days, override } = request.body;

      try {
        const result = await crawlRange(region, days, { override });
        return {
          message: `Successfully crawled region: ${region}`,
          ...result
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        fastify.log.error(err, 'Crawl trigger error');
        return reply.status(500).send({
          error: 'Crawl failed',
          details: message
        });
      }
    }
  );
};
