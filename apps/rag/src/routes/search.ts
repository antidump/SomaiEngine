import { FastifyInstance } from 'fastify';
import { QdrantStorage } from '../storage.js';
import { createEmbedding } from '../embeddings.js';

export async function searchRoutes(fastify: FastifyInstance) {
  const storage = new QdrantStorage();
  
  // Initialize storage with fallback on plugin registration
  await storage.initialize();
  fastify.log.info('Storage initialized for search routes');

  // POST /search - Search for relevant documents
  fastify.post('/search', async (request, reply) => {
    try {
      const { query, limit = 5 } = request.body as { query: string; limit?: number };
      
      if (!query) {
        return reply.status(400).send({
          error: 'Query is required'
        });
      }

      // Create embedding for the query
      const queryEmbedding = await createEmbedding(query);
      
      // Search in Qdrant
      const searchResults = await storage.search(queryEmbedding, limit);
      
      // Format results
      const results = searchResults.map(result => ({
        id: result.id,
        title: result.payload.title,
        url: result.payload.url,
        snippet: result.payload.content.substring(0, 200) + '...',
        score: result.score
      }));

      return {
        query,
        results,
        total: results.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      fastify.log.error('Search error:', error);
      reply.status(500).send({
        error: 'Failed to search documents',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
}