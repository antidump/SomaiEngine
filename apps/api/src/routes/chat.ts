import { FastifyInstance } from 'fastify';
import { ChatRequest, ChatResponse, ChatModeType, ChatResponseType } from '@shared/schema.js';
import { llmRouter } from '../services/llmRouter.js';
import axios from 'axios';

interface RAGSearchResponse {
  results: Array<{
    id: string;
    title: string;
    url: string;
    snippet: string;
    score: number;
  }>;
}

export async function chatRoutes(fastify: FastifyInstance) {
  // POST /chat - Main chat endpoint
  fastify.post('/chat', async (request, reply) => {
    try {
      const body = ChatRequest.parse(request.body);
      const { message, mode, sessionId } = body;

      // Get RAG context
      let ragContext = '';
      let sources: any[] = [];
      
      try {
        const ragUrl = process.env.RAG_SERVICE_URL || 'http://localhost:8001';
        const ragResponse = await axios.post<RAGSearchResponse>(`${ragUrl}/search`, {
          query: message,
          limit: 3
        });
        
        if (ragResponse.data?.results?.length > 0) {
          ragContext = ragResponse.data.results
            .map(r => `${r.title}: ${r.snippet}`)
            .join('\n\n');
          
          sources = ragResponse.data.results.map(r => ({
            title: r.title,
            url: r.url,
            snippet: r.snippet
          }));
        }
      } catch (ragError) {
        fastify.log.warn('RAG service unavailable, proceeding without context');
      }

      // Route to appropriate LLM based on mode
      const selectedModel = llmRouter.selectModel(mode);
      const systemPrompt = llmRouter.getSystemPrompt(mode, ragContext);
      
      // Call LLM API
      const completion = await llmRouter.callLLM(
        selectedModel,
        systemPrompt,
        message,
        process.env.OPENROUTER_API_KEY,
        process.env.ZHIPU_API_KEY
      );

      // Generate response
      const response: ChatResponseType = {
        id: crypto.randomUUID(),
        content: completion.content,
        role: 'assistant',
        timestamp: new Date(),
        sessionId: sessionId || crypto.randomUUID(),
        metadata: {
          model: selectedModel.name,
          sources: sources.length > 0 ? sources : undefined
        }
      };

      return response;
    } catch (error) {
      fastify.log.error('Chat error:', error);
      return;
      reply.status(500).send({
        error: 'Failed to process chat message',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
}
