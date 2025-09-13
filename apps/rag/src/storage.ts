import axios from 'axios';
import { InMemoryVectorStorage } from './memory-storage.js';

interface QdrantPoint {
  id: string;
  vector: number[];
  payload: {
    content: string;
    url: string;
    title: string;
    chunkIndex: number;
    totalChunks: number;
  };
}

interface QdrantSearchResult {
  id: string;
  score: number;
  payload: {
    content: string;
    url: string;
    title: string;
    chunkIndex: number;
    totalChunks: number;
  };
}

export class QdrantStorage {
  private baseUrl: string;
  private collectionName: string = 'somnia_docs';
  private fallbackStorage: InMemoryVectorStorage | null = null;
  private useFallback: boolean = false;

  constructor() {
    this.baseUrl = process.env.QDRANT_URL || 'http://localhost:6333';
  }

  async initialize(): Promise<void> {
    try {
      // Try to connect to Qdrant
      const response = await axios.get(`${this.baseUrl}/collections/${this.collectionName}`, {
        timeout: 3000
      });
      console.log('📦 Qdrant collection already exists');
      this.useFallback = false;
    } catch (error) {
      // Try to create collection if it doesn't exist
      try {
        console.log('📦 Creating Qdrant collection...');
        await this.createCollection();
        this.useFallback = false;
      } catch (createError) {
        // Qdrant not available, use in-memory fallback
        console.log('⚠️  Qdrant unavailable, using in-memory storage');
        this.fallbackStorage = new InMemoryVectorStorage();
        await this.fallbackStorage.initialize();
        this.useFallback = true;
      }
    }
  }

  private async createCollection(): Promise<void> {
    const config = {
      vectors: {
        size: 384, // Embedding dimension
        distance: 'Cosine'
      },
      optimizers_config: {
        default_segment_number: 2
      }
    };

    try {
      await axios.put(`${this.baseUrl}/collections/${this.collectionName}`, config, {
        headers: { 'Content-Type': 'application/json' }
      });
      console.log('✅ Qdrant collection created successfully');
    } catch (error) {
      console.error('❌ Failed to create Qdrant collection:', error);
      throw error;
    }
  }

  async storeDocument(
    url: string,
    title: string,
    content: string,
    chunks: Array<{
      id: string;
      content: string;
      embedding: number[];
      metadata: any;
    }>
  ): Promise<void> {
    if (this.useFallback && this.fallbackStorage) {
      return await this.fallbackStorage.storeDocument(url, title, content, chunks);
    }

    const points: QdrantPoint[] = chunks.map(chunk => ({
      id: chunk.id,
      vector: chunk.embedding,
      payload: {
        content: chunk.content,
        url: url,
        title: title,
        chunkIndex: chunk.metadata.chunkIndex,
        totalChunks: chunk.metadata.totalChunks
      }
    }));

    try {
      await axios.put(
        `${this.baseUrl}/collections/${this.collectionName}/points`,
        { points },
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('❌ Failed to store document in Qdrant:', error);
      throw error;
    }
  }

  async search(queryEmbedding: number[], limit: number = 5): Promise<QdrantSearchResult[]> {
    if (this.useFallback && this.fallbackStorage) {
      return await this.fallbackStorage.search(queryEmbedding, limit);
    }

    const searchRequest = {
      vector: queryEmbedding,
      limit: limit,
      with_payload: true,
      with_vector: false
    };

    try {
      const response = await axios.post(
        `${this.baseUrl}/collections/${this.collectionName}/points/search`,
        searchRequest,
        { headers: { 'Content-Type': 'application/json' } }
      );

      return response.data.result || [];
    } catch (error) {
      console.error('❌ Failed to search in Qdrant:', error);
      return [];
    }
  }

  async deleteCollection(): Promise<void> {
    if (this.useFallback && this.fallbackStorage) {
      return await this.fallbackStorage.deleteCollection();
    }

    try {
      await axios.delete(`${this.baseUrl}/collections/${this.collectionName}`);
      console.log('🗑️  Qdrant collection deleted');
    } catch (error) {
      console.error('❌ Failed to delete Qdrant collection:', error);
    }
  }

  // Get storage stats for debugging
  async getStats(): Promise<any> {
    if (this.useFallback && this.fallbackStorage) {
      return {
        type: 'memory',
        ...this.fallbackStorage.getStats()
      };
    }

    try {
      const response = await axios.get(`${this.baseUrl}/collections/${this.collectionName}`);
      return {
        type: 'qdrant',
        status: response.data.result?.status || 'unknown',
        points_count: response.data.result?.points_count || 0
      };
    } catch (error) {
      return { type: 'qdrant', error: 'unreachable' };
    }
  }
}
