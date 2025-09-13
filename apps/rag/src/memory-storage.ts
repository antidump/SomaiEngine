import { cosineSimilarity } from './embeddings.js';

interface MemoryPoint {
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

interface SearchResult {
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

export class InMemoryVectorStorage {
  private points: Map<string, MemoryPoint> = new Map();
  private collectionName: string = 'somnia_docs';
  private initialized: boolean = false;

  constructor() {
    console.log('📦 Using in-memory vector storage (development mode)');
  }

  async initialize(): Promise<void> {
    if (!this.initialized) {
      console.log('📦 Initializing in-memory vector storage...');
      this.points.clear();
      this.initialized = true;
      console.log('✅ In-memory vector storage initialized');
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
    if (!this.initialized) {
      await this.initialize();
    }

    for (const chunk of chunks) {
      const point: MemoryPoint = {
        id: chunk.id,
        vector: chunk.embedding,
        payload: {
          content: chunk.content,
          url: url,
          title: title,
          chunkIndex: chunk.metadata.chunkIndex,
          totalChunks: chunk.metadata.totalChunks
        }
      };
      
      this.points.set(chunk.id, point);
    }

    console.log(`💾 Stored ${chunks.length} chunks for "${title}" in memory`);
  }

  async search(queryEmbedding: number[], limit: number = 5): Promise<SearchResult[]> {
    if (!this.initialized) {
      await this.initialize();
    }

    const results: SearchResult[] = [];

    // Calculate similarity for all stored points
    for (const [id, point] of this.points) {
      try {
        const score = cosineSimilarity(queryEmbedding, point.vector);
        results.push({
          id: point.id,
          score: Math.max(0, score), // Ensure non-negative scores
          payload: point.payload
        });
      } catch (error) {
        console.error(`Error calculating similarity for ${id}:`, error);
        continue;
      }
    }

    // Sort by score (highest first) and limit results
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, limit);
  }

  async deleteCollection(): Promise<void> {
    this.points.clear();
    this.initialized = false;
    console.log('🗑️  In-memory collection cleared');
  }

  // Statistics and debugging
  getStats(): { totalPoints: number; collections: string[] } {
    return {
      totalPoints: this.points.size,
      collections: [this.collectionName]
    };
  }

  // Get all stored document URLs for verification
  getStoredUrls(): string[] {
    const urls = new Set<string>();
    for (const point of this.points.values()) {
      urls.add(point.payload.url);
    }
    return Array.from(urls);
  }
}