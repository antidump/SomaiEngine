import { FastifyInstance } from 'fastify';

export async function healthRoutes(fastify: FastifyInstance) {
  // GET /health - Health check endpoint
  fastify.get('/health', async (request, reply) => {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'somai-api',
      version: '1.0.0',
      uptime: process.uptime()
    };
  });

  // GET /health/detailed - Detailed health check
  fastify.get('/health/detailed', async (request, reply) => {
    const checks = {
      api: true,
      rag: false,
      openrouter: false,
      zhipu: false,
      somnia_rpc: false
    };

    // Check RAG service
    try {
      const ragUrl = process.env.RAG_SERVICE_URL || 'http://localhost:8001';
      const ragResponse = await fetch(`${ragUrl}/health`);
      checks.rag = ragResponse.ok;
    } catch {
      checks.rag = false;
    }

    // Check OpenRouter API
    if (process.env.OPENROUTER_API_KEY) {
      checks.openrouter = true; // Assume healthy if key is present
    }

    // Check Zhipu API
    if (process.env.ZHIPU_API_KEY) {
      checks.zhipu = true; // Assume healthy if key is present
    }

    // Check Somnia RPC
    try {
      const rpcUrl = process.env.SOMNIA_RPC_TESTNET || 'https://testnet-rpc.somnia.network';
      const rpcResponse = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_chainId',
          params: [],
          id: 1
        })
      });
      checks.somnia_rpc = rpcResponse.ok;
    } catch {
      checks.somnia_rpc = false;
    }

    const allHealthy = Object.values(checks).every(Boolean);

    return {
      status: allHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      service: 'somai-api',
      version: '1.0.0',
      uptime: process.uptime(),
      checks
    };
  });
}
