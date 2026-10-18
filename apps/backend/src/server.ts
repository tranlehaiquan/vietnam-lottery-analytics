import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider
} from 'fastify-type-provider-zod';
import dotenv from 'dotenv';
import { regionsRoutes } from './routes/regions.ts';
import { drawingsRoutes } from './routes/drawings.ts';
import { prizesRoutes } from './routes/prizes.ts';
import { analyticsRoutes } from './routes/analytics.ts';
import { searchRoutes } from './routes/search.ts';
import { adminRoutes } from './routes/admin.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 5001;
const HOST = process.env.HOST || '0.0.0.0';

export async function buildServer() {
  const server = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug'
    }
  }).withTypeProvider<ZodTypeProvider>();

  // Set Zod compilers
  server.setValidatorCompiler(validatorCompiler);
  server.setSerializerCompiler(serializerCompiler);

  // 1. CORS
  await server.register(cors, {
    origin: true
  });

  // 2. Global Rate Limiter: 100 requests per minute per IP
  await server.register(rateLimit, {
    global: true,
    max: 100,
    timeWindow: '1 minute',
    errorResponseBuilder: (_request, context) => ({
      statusCode: 429,
      error: 'Too many requests, please try again later.',
      message: 'Too many requests, please try again later.',
      details: `Rate limit exceeded. Try again in ${context.after}`
    })
  });

  // 3. Swagger (OpenAPI 3.x Specification)
  await server.register(swagger, {
    openapi: {
      info: {
        title: 'Vietnam Lottery Analytics API',
        description: 'Fastify + Turso/libSQL REST API with OpenAPI 3.x contract for lottery data analytics',
        version: '1.0.0'
      },
      servers: [
        {
          url: `http://localhost:${PORT}`,
          description: 'Local development server'
        }
      ],
      tags: [
        { name: 'Regions', description: 'Lottery region metadata and provinces' },
        { name: 'Drawings', description: 'Drawings history and inline prize results' },
        { name: 'Prizes', description: 'Prize names and classifications' },
        { name: 'Analytics', description: 'Calculated statistical frequencies, gaps (lô gan), and digit distributions' },
        { name: 'Search', description: 'Number lookup and prize winning history' },
        { name: 'Admin', description: 'Crawler management and synchronization' }
      ]
    },
    transform: jsonSchemaTransform
  });

  // 4. Swagger UI at /docs (automatically provides /docs/json and /docs/yaml)
  await server.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false
    }
  });

  // 5. Request logging hook
  server.addHook('onRequest', (request, _reply, done) => {
    console.log(`[${new Date().toISOString()}] ${request.method} ${request.url}`);
    done();
  });

  // 6. Global Error Handler
  server.setErrorHandler((error: any, _request, reply) => {
    if (error.validation) {
      return reply.status(400).send({
        error: 'Validation Error',
        details: error.validation
      });
    }

    const statusCode = error.statusCode || 500;
    if (statusCode === 429) {
      return reply.status(429).send({
        error: error.message || 'Too many requests, please try again later.',
        details: error.details
      });
    }

    server.log.error(error);
    return reply.status(statusCode).send({
      error: statusCode === 500 ? 'Internal Server Error' : error.message
    });
  });

  // 8. Register all route modules under /v1 prefix
  await server.register(
    async (v1) => {
      await v1.register(regionsRoutes);
      await v1.register(drawingsRoutes);
      await v1.register(prizesRoutes);
      await v1.register(analyticsRoutes);
      await v1.register(searchRoutes);
      await v1.register(adminRoutes);
    },
    { prefix: '/v1' }
  );

  return server;
}

// Start server directly when executed
if (import.meta.url === `file://${process.argv[1]}` || process.env.RUN_SERVER === 'true') {
  const app = await buildServer();
  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`🚀 Fastify API Server running on http://${HOST}:${PORT}`);
    console.log(`📑 Swagger Documentation available at http://${HOST}:${PORT}/docs`);
    console.log(`📄 OpenAPI Spec available at http://${HOST}:${PORT}/docs/json`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}
