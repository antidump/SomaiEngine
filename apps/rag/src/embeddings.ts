import crypto from 'crypto';

/**
 * Creates a simple hash-based embedding for development purposes.
 * In production, this should be replaced with a proper embedding service
 * like OpenAI embeddings, Sentence Transformers, etc.
 */
export async function createEmbedding(text: string): Promise<number[]> {
  // Normalize text
  const normalizedText = text.toLowerCase().trim();
  
  // Create a deterministic hash-based embedding
  // This is a simple approach for development - replace with real embeddings in production
  const hash = crypto.createHash('sha256').update(normalizedText).digest('hex');
  
  // Convert hash to vector (384 dimensions for compatibility with many embedding models)
  const embedding: number[] = [];
  for (let i = 0; i < 384; i++) {
    const charIndex = i % hash.length;
    const charCode = hash.charCodeAt(charIndex);
    // Normalize to [-1, 1] range
    embedding.push((charCode / 255) * 2 - 1);
  }
  
  // Normalize vector to unit length
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => val / magnitude);
}

/**
 * Calculate cosine similarity between two embeddings
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same length');
  }
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
