import Fastify from 'fastify';
import cors from '@fastify/cors';
import env from '@fastify/env';
import { chatRoutes } from './routes/chat.js';
import { rpcRoutes } from './routes/rpc.js';
import { healthRoutes } from './routes/health.js';

const fastify = Fastify({
  logger: {
    level: 'info',
    transport: {
      target: 'pino-pretty'
    }
  }
});

// Environment schema
const envSchema = {
  type: 'object',
  required: ['OPENROUTER_API_KEY'],
  properties: {
    OPENROUTER_API_KEY: { type: 'string' },
    ZHIPU_API_KEY: { type: 'string' },
    SOMNIA_RPC_TESTNET: { type: 'string' },
    RAG_SERVICE_URL: { type: 'string', default: 'http://localhost:8001' },
    PORT: { type: 'number', default: 8000 }
  }
};

async function start() {
  try {
    // Register environment validation
    await fastify.register(env, {
      schema: envSchema,
      dotenv: true
    });

    // Register CORS
    await fastify.register(cors, {
      origin: true,
      credentials: true
    });

    // Register routes
    await fastify.register(chatRoutes, { prefix: '/api' });
    await fastify.register(rpcRoutes, { prefix: '/api' });
    await fastify.register(healthRoutes, { prefix: '/api' });

    // Start server
    const port = process.env.PORT || 8000;
    await fastify.listen({
      port: port,
      host: '0.0.0.0'
    });

    fastify.log.info(`🚀 Somai API server running on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
