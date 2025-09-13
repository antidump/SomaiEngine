import axios from 'axios';
import { ChatModeType } from '@shared/schema.js';

interface LLMModel {
  name: string;
  provider: 'openrouter' | 'zhipu';
  endpoint: string;
  maxTokens: number;
  temperature: number;
}

interface LLMResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

class LLMRouter {
  private models: Record<ChatModeType, LLMModel> = {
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

  selectModel(mode: ChatModeType): LLMModel {
    return this.models[mode] || this.models.auto;
  }

  getSystemPrompt(mode: ChatModeType, ragContext: string = ''): string {
    const basePrompt = `You are Somai, a helpful AI assistant specialized in Somnia blockchain technology. You provide accurate, detailed, and helpful responses about Somnia blockchain, smart contracts, development, and related topics.

${ragContext ? `Context from Somnia documentation:\n${ragContext}\n\n` : ''}`;

    const modeSpecificPrompts = {
      auto: basePrompt + "Provide clear and comprehensive answers. Use the most appropriate response style for the question.",
      concept: basePrompt + "Focus on explaining concepts thoroughly with reasoning and examples. Be educational and detailed.",
      code: basePrompt + "Provide detailed code examples, documentation references, and technical implementation details. Format code blocks properly.",
      casual: basePrompt + "Keep responses friendly, concise, and conversational while still being helpful and accurate.",
      premium: basePrompt + "Provide the most comprehensive and detailed responses possible, with multiple approaches and advanced insights."
    };

    return modeSpecificPrompts[mode] || modeSpecificPrompts.auto;
  }

  async callLLM(
    model: LLMModel,
    systemPrompt: string,
    userMessage: string,
    openrouterKey?: string,
    zhipuKey?: string
  ): Promise<LLMResponse> {
    if (model.provider === 'openrouter') {
      return this.callOpenRouter(model, systemPrompt, userMessage, openrouterKey);
    } else if (model.provider === 'zhipu') {
      return this.callZhipu(model, systemPrompt, userMessage, zhipuKey);
    } else {
      throw new Error(`Unsupported provider: ${model.provider}`);
    }
  }

  private async callOpenRouter(
    model: LLMModel,
    systemPrompt: string,
    userMessage: string,
    apiKey?: string
  ): Promise<LLMResponse> {
    if (!apiKey) {
      throw new Error('OpenRouter API key is required');
    }

    try {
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
    } catch (error) {
      console.error('OpenRouter API error:', error);
      throw new Error(`OpenRouter API failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async callZhipu(
    model: LLMModel,
    systemPrompt: string,
    userMessage: string,
    apiKey?: string
  ): Promise<LLMResponse> {
    if (!apiKey) {
      throw new Error('Zhipu API key is required');
    }

    try {
      const response = await axios.post(
        'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        {
          model: 'glm-4',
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
            'Content-Type': 'application/json'
          }
        }
      );

      const choice = response.data.choices?.[0];
      if (!choice) {
        throw new Error('No response from Zhipu API');
      }

      return {
        content: choice.message.content,
        model: 'glm-4',
        usage: response.data.usage
      };
    } catch (error) {
      console.error('Zhipu API error:', error);
      throw new Error(`Zhipu API failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export const llmRouter = new LLMRouter();
