import axios from 'axios';
import * as cheerio from 'cheerio';
import { QdrantStorage } from './storage.js';
import { createEmbedding } from './embeddings.js';

interface CrawlResult {
  url: string;
  title: string;
  content: string;
}

class SomniaCrawler {
  private storage: QdrantStorage;
  private baseUrl: string;
  private visitedUrls: Set<string> = new Set();

  constructor() {
    this.storage = new QdrantStorage();
    this.baseUrl = process.env.SOMNIA_DOCS_URL || 'https://docs.somnia.network';
  }

  async crawlSite(startUrl?: string): Promise<void> {
    const url = startUrl || this.baseUrl;
    console.log(`🕷️  Starting crawl of ${url}`);

    // Initialize Qdrant storage
    await this.storage.initialize();

    // Define key pages to crawl
    const keyPages = [
      '/',
      '/getting-started',
      '/tutorials',
      '/network',
      '/wallets',
      '/faucet',
      '/api',
      '/smart-contracts',
      '/developer-guide'
    ];

    for (const page of keyPages) {
      const fullUrl = `${this.baseUrl}${page}`;
      if (!this.visitedUrls.has(fullUrl)) {
        await this.crawlPage(fullUrl);
        // Add delay to be respectful
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    console.log(`✅ Crawling completed. Processed ${this.visitedUrls.size} pages.`);
  }

  async crawlPage(url: string): Promise<void> {
    if (this.visitedUrls.has(url)) {
      return;
    }

    console.log(`📄 Crawling: ${url}`);
    this.visitedUrls.add(url);

    try {
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Somai-RAG-Crawler/1.0'
        }
      });

      const $ = cheerio.load(response.data);
      
      // Extract title
      const title = $('title').text() || $('h1').first().text() || 'Untitled';
      
      // Extract main content (adjust selectors based on actual site structure)
      const contentSelectors = [
        'main',
        '.content',
        '.documentation',
        '.docs-content',
        'article',
        '.post-content'
      ];

      let content = '';
      for (const selector of contentSelectors) {
        const element = $(selector);
        if (element.length > 0) {
          // Remove script and style elements
          element.find('script, style, nav, .nav, .sidebar, .header, .footer').remove();
          content = element.text();
          break;
        }
      }

      // Fallback to body if no specific content area found
      if (!content) {
        $('script, style, nav, .nav, .sidebar, .header, .footer').remove();
        content = $('body').text();
      }

      // Clean up content
      content = content
        .replace(/\s+/g, ' ')
        .replace(/\n\s*\n/g, '\n')
        .trim();

      if (content.length < 100) {
        console.log(`⚠️  Skipping ${url} - content too short`);
        return;
      }

      // Process the document
      await this.processDocument({
        url,
        title: title.trim(),
        content
      });

    } catch (error) {
      console.error(`❌ Error crawling ${url}:`, error instanceof Error ? error.message : error);
    }
  }

  async processDocument(doc: CrawlResult): Promise<void> {
    console.log(`📝 Processing: ${doc.title}`);

    // Chunk the content
    const chunks = this.chunkText(doc.content, 1000);
    
    // Create embeddings for each chunk
    const chunksWithEmbeddings = await Promise.all(
      chunks.map(async (chunk, index) => {
        const embedding = await createEmbedding(chunk);
        return {
          id: `${doc.url}_chunk_${index}`,
          content: chunk,
          embedding,
          metadata: {
            url: doc.url,
            title: doc.title,
            chunkIndex: index,
            totalChunks: chunks.length
          }
        };
      })
    );

    // Store in Qdrant
    await this.storage.storeDocument(doc.url, doc.title, doc.content, chunksWithEmbeddings);
    
    console.log(`✅ Stored ${chunks.length} chunks for ${doc.title}`);
  }

  chunkText(text: string, maxChars: number = 1000): string[] {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length <= maxChars) {
        currentChunk += sentence + '. ';
      } else {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
        }
        currentChunk = sentence + '. ';
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks.filter(chunk => chunk.length > 50); // Filter out very short chunks
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const crawler = new SomniaCrawler();
  crawler.crawlSite().catch(console.error);
}

export { SomniaCrawler };
