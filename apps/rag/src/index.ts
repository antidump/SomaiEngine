import Fastify from 'fastify';
import cors from '@fastify/cors';
import { ingestRoutes } from './routes/ingest.js';
import { searchRoutes } from './routes/search.js';

const fastify = Fastify({
  logger: {
    level: 'info',
    transport: {
      target: 'pino-pretty'
    }
  }
});

async function start() {
  try {
    // Register CORS
    await fastify.register(cors, {
      origin: true,
      credentials: true
    });

    // Health check
    fastify.get('/health', async () => {
      return {
        status: 'healthy',
        service: 'somai-rag',
        timestamp: new Date().toISOString()
      };
    });

    // Register routes
    await fastify.register(ingestRoutes);
    await fastify.register(searchRoutes);

    // Start server
    const port = parseInt(process.env.PORT || '8001');
    await fastify.listen({
      port: port,
      host: '0.0.0.0'
    });

    fastify.log.info(`🔍 Somai RAG server running on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
