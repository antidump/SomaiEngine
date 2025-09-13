import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import axios from "axios";

// LLM Router configuration
const LLM_MODELS = {
  auto: {
    name: 'deepseek/deepseek-chat-v3.1:free',
    provider: 'openrouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    maxTokens: 2048,
    temperature: 0.7
  },
  concept: {
    name: 'deepseek/deepseek-chat-v3.1:free',
    provider: 'openrouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    maxTokens: 2048,
    temperature: 0.3
  },
  code: {
    name: 'qwen/qwen-2.5-72b-instruct:free',
    provider: 'openrouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    maxTokens: 2048,
    temperature: 0.1
  },
  casual: {
    name: 'mistralai/mistral-7b-instruct:free',
    provider: 'openrouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    maxTokens: 1024,
    temperature: 0.8
  },
  premium: {
    name: 'meta-llama/llama-3.1-405b-instruct:free',
    provider: 'openrouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    maxTokens: 2048,
    temperature: 0.5
  }
};

async function callOpenRouter(model: any, systemPrompt: string, userMessage: string, apiKey: string) {
  const response = await axios.post(
    model.endpoint,
    {
      model: model.name,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage }
      ],
      max_tokens: model.maxTokens,
      temperature: model.temperature,
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://somai.somnia.network',
        'X-Title': 'Somai - Somnia AI Assistant'
      }
    }
  );

  const choice = response.data.choices?.[0];
  if (!choice) {
    throw new Error('No response from OpenRouter API');
  }

  return {
    content: choice.message.content,
    model: model.name,
    usage: response.data.usage
  };
}

function getSystemPrompt(mode: string, ragContext: string = ''): string {
  const basePrompt = `You are Somai, a helpful AI assistant specialized in Somnia blockchain technology. You provide accurate, detailed, and helpful responses about Somnia blockchain, smart contracts, development, and related topics.

${ragContext ? `Context from Somnia documentation:\n${ragContext}\n\n` : ''}`;

  const modeSpecificPrompts: Record<string, string> = {
    auto: basePrompt + "Provide clear and comprehensive answers. Use the most appropriate response style for the question.",
    concept: basePrompt + "Focus on explaining concepts thoroughly with reasoning and examples. Be educational and detailed.",
    code: basePrompt + "Provide detailed code examples, documentation references, and technical implementation details. Format code blocks properly.",
    casual: basePrompt + "Keep responses friendly, concise, and conversational while still being helpful and accurate.",
    premium: basePrompt + "Provide the most comprehensive and detailed responses possible, with multiple approaches and advanced insights."
  };

  return modeSpecificPrompts[mode] || modeSpecificPrompts.auto;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Chat endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, mode = 'auto', sessionId } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Select model based on mode
      const selectedModel = LLM_MODELS[mode as keyof typeof LLM_MODELS] || LLM_MODELS.auto;
      const systemPrompt = getSystemPrompt(mode);
      
      // Call OpenRouter API
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'OpenRouter API key not configured' });
      }

      const completion = await callOpenRouter(
        selectedModel,
        systemPrompt,
        message,
        apiKey
      );

      // Generate response
      const response = {
        id: crypto.randomUUID(),
        content: completion.content,
        role: 'assistant',
        timestamp: new Date(),
        sessionId: sessionId || crypto.randomUUID(),
        metadata: {
          model: selectedModel.name,
          sources: [] // RAG sources would go here
        }
      };

      res.json(response);
    } catch (error) {
      console.error('Chat error:', error);
      res.status(500).json({
        error: 'Failed to process chat message',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Health check endpoint
  app.get('/api/health', async (req, res) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'somai-api',
      version: '1.0.0',
      uptime: process.uptime()
    });
  });

  // RPC balance endpoint
  app.post('/api/rpc/balance', async (req, res) => {
    try {
      const { address } = req.body;
      
      if (!address) {
        return res.status(400).json({ error: 'Address is required' });
      }

      // Validate Ethereum address format
      const addressRegex = /^0x[a-fA-F0-9]{40}$/;
      if (!addressRegex.test(address)) {
        return res.status(400).json({ 
          error: 'Invalid address format. Address must be a 40-character hexadecimal string starting with 0x' 
        });
      }

      // Normalize address to lowercase
      const normalizedAddress = address.toLowerCase();

      const rpcUrl = process.env.SOMNIA_RPC_TESTNET || 'https://dream-rpc.somnia.network';
      
      const rpcRequest = {
        jsonrpc: '2.0',
        method: 'eth_getBalance',
        params: [normalizedAddress, 'latest'],
        id: 1
      };

      const response = await axios.post(rpcUrl, rpcRequest, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.data.error) {
        // Map common RPC errors to user-friendly messages
        const errorCode = response.data.error.code;
        let errorMessage = 'RPC Error';
        
        switch (errorCode) {
          case -32602:
            errorMessage = 'Invalid address format';
            break;
          case -32603:
            errorMessage = 'Internal RPC error';
            break;
          default:
            errorMessage = response.data.error.message || 'RPC Error';
        }

        return res.status(400).json({
          error: errorMessage,
          details: response.data.error
        });
      }

      const balanceWei = response.data.result;
      
      // Use BigInt for safe parsing of large numbers
      const balanceWeiBigInt = BigInt(balanceWei);
      const balanceEth = Number(balanceWeiBigInt) / Math.pow(10, 18);

      res.json({
        address: normalizedAddress,
        balance: {
          wei: balanceWei,
          eth: balanceEth.toString()
        },
        network: 'somnia-testnet'
      });
    } catch (error) {
      console.error('RPC balance error:', error);
      
      // Handle network errors specifically
      if (axios.isAxiosError(error) && error.code === 'ENOTFOUND') {
        return res.status(503).json({
          error: 'Somnia testnet is currently unavailable',
          details: 'Cannot connect to RPC endpoint'
        });
      }
      
      res.status(500).json({
        error: 'Failed to query balance',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
