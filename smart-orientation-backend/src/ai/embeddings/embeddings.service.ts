import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private readonly ollamaUrl =
    (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '') +
    '/api/embed';
  private readonly model =
    process.env.EMBEDDING_MODEL || 'all-minilm:latest';
  private cache = new Map<string, number[]>();

  async embed(text: string): Promise<number[]> {
    const key = text.toLowerCase().trim();
    const cached = this.cache.get(key);
    if (cached) return cached;

    try {
      const res = await axios.post(
        this.ollamaUrl,
        { model: this.model, input: key },
        { timeout: 5000 },
      );
      const embedding = res.data?.embeddings?.[0];
      if (!embedding) throw new Error('No embedding returned');
      if (this.cache.size > 500) this.cache.clear();
      this.cache.set(key, embedding);
      return embedding;
    } catch (err) {
      this.logger.warn(`Embedding failed: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const uncached: { idx: number; text: string }[] = [];
    const results: (number[] | undefined)[] = new Array(texts.length);

    for (let i = 0; i < texts.length; i++) {
      const key = texts[i].toLowerCase().trim();
      const cached = this.cache.get(key);
      if (cached) {
        results[i] = cached;
      } else {
        uncached.push({ idx: i, text: texts[i] });
      }
    }

    if (uncached.length > 0) {
      try {
        const res = await axios.post(
          this.ollamaUrl,
          { model: this.model, input: uncached.map((u) => u.text.toLowerCase().trim()) },
          { timeout: 10000 },
        );
        const embeddings = res.data?.embeddings || [];
        for (let j = 0; j < uncached.length; j++) {
          const emb = embeddings[j];
          if (emb) {
            results[uncached[j].idx] = emb;
            if (this.cache.size < 500) this.cache.set(uncached[j].text.toLowerCase().trim(), emb);
          }
        }
      } catch (err) {
        this.logger.warn(`Batch embedding failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return results.filter((r): r is number[] => !!r);
  }

  cosineSimilarity(a: number[], b: number[]): number {
    if (!a?.length || !b?.length || a.length !== b.length) return 0;
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    const denom = Math.sqrt(na) * Math.sqrt(nb);
    return denom === 0 ? 0 : dot / denom;
  }
}
