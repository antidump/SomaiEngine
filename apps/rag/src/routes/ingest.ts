import { FastifyInstance } from 'fastify';
import { SomniaCrawler } from '../crawler.js';

export async function ingestRoutes(fastify: FastifyInstance) {
  // POST /ingest - Start crawling and ingesting documents
  fastify.post('/ingest', async (request, reply) => {
    try {
      const { url } = request.body as { url?: string };
      
      // Security: Basic URL validation to prevent SSRF
      if (url) {
        const allowedDomains = [
          'docs.somnia.network',
          'somnia.network',
          'github.com/somnia-network'
        ];
        
        try {
          const urlObj = new URL(url);
          const isAllowed = allowedDomains.some(domain => 
            urlObj.hostname === domain || urlObj.hostname.endsWith('.' + domain)
          );
          
          if (!isAllowed) {
            return reply.status(400).send({
              error: 'Invalid URL',
              message: 'Only Somnia documentation URLs are allowed'
            });
          }
        } catch (e) {
          return reply.status(400).send({
            error: 'Invalid URL format'
          });
        }
      }
      
      const crawler = new SomniaCrawler();
      
      // Start crawling in background
      crawler.crawlSite(url).catch(error => {
        fastify.log.error('Crawling failed:', error);
      });

      return {
        message: 'Ingestion started',
        status: 'processing',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      fastify.log.error('Ingest error:', error);
      reply.status(500).send({
        error: 'Failed to start ingestion',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // GET /ingest/status - Check ingestion status
  fastify.get('/ingest/status', async (request, reply) => {
    return {
      status: 'ready',
      message: 'Ingestion service is ready',
      timestamp: new Date().toISOString()
    };
  });
}