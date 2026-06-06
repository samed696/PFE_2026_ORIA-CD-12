import { Injectable, Logger } from '@nestjs/common';
import { EmbeddingsService } from '../embeddings/embeddings.service';

type IndexedItem<T> = {
  id: string;
  item: T;
  text: string;
  embedding?: number[];
};

@Injectable()
export class VectorStoreService {
  private readonly logger = new Logger(VectorStoreService.name);
  private index = new Map<string, IndexedItem<any>>();

  constructor(private readonly embeddings: EmbeddingsService) {}

  async indexItems<T>(items: T[], textExtractor: (item: T) => string, idExtractor: (item: T) => string): Promise<void> {
    const newItems = items.filter((item) => !this.index.has(idExtractor(item)));
    if (newItems.length === 0) return;

    const texts = newItems.map((item) => textExtractor(item));
    const embeddings = await this.embeddings.embedBatch(texts);

    for (let i = 0; i < newItems.length; i++) {
      const id = idExtractor(newItems[i]);
      this.index.set(id, {
        id,
        item: newItems[i],
        text: texts[i],
        embedding: embeddings[i],
      });
    }

    this.logger.log(`Indexed ${newItems.length} items (total: ${this.index.size})`);
  }

  async search<T>(query: string, topK = 5, threshold = 0.15): Promise<{ item: T; score: number }[]> {
    const queryEmb = await this.embeddings.embed(query);
    if (!queryEmb.length || this.index.size === 0) return [];

    const scored: { item: T; score: number }[] = [];

    for (const entry of this.index.values()) {
      if (!entry.embedding) continue;
      const score = this.embeddings.cosineSimilarity(queryEmb, entry.embedding);
      if (score >= threshold) {
        scored.push({ item: entry.item as T, score });
      }
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  async searchWithText<T>(query: string, topK = 5, threshold = 0.15): Promise<{ item: T; text: string; score: number }[]> {
    const results = await this.search<T>(query, topK, threshold);
    return results.map((r) => {
      const entry = [...this.index.values()].find((e) => e.item === r.item);
      return { ...r, text: entry?.text || '' };
    });
  }

  clear(): void {
    this.index.clear();
    this.logger.log('Vector store cleared');
  }

  get size(): number {
    return this.index.size;
  }
}
