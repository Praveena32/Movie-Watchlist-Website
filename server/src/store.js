import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * File-backed movie store.
 *
 * - All reads/writes go through one promise queue, so operations never interleave.
 * - Writes go to a temp file first, are flushed to disk, then renamed over the
 *   real file. A crash mid-write therefore never leaves a half-written JSON file.
 */
export class JsonStore {
  #queue = Promise.resolve();

  constructor(filePath, seedPath = null) {
    this.filePath = filePath;
    this.seedPath = seedPath;
  }

  async init() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      let initial = '[]\n';
      if (this.seedPath) {
        try {
          initial = await fs.readFile(this.seedPath, 'utf8');
        } catch {
          /* no seed file: start empty */
        }
      }
      await this.#writeAtomic(initial);
    }
  }

  async #readFile() {
    const raw = await fs.readFile(this.filePath, 'utf8');
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(`Data file ${this.filePath} is not valid JSON.`);
    }
    if (!Array.isArray(data)) throw new Error(`Data file ${this.filePath} must contain a JSON array.`);
    return data;
  }

  async #writeAtomic(text) {
    const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    const handle = await fs.open(tmp, 'w');
    try {
      await handle.writeFile(text, 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(tmp, this.filePath);
  }

  #enqueue(task) {
    const run = this.#queue.then(task);
    this.#queue = run.catch(() => {});
    return run;
  }

  /** Read all movies. */
  all() {
    return this.#enqueue(() => this.#readFile());
  }

  /**
   * Run a read-modify-write transaction.
   * `fn(movies)` may mutate the array and returns `{ result, changed }`.
   * The file is rewritten only when `changed` is true.
   */
  transaction(fn) {
    return this.#enqueue(async () => {
      const movies = await this.#readFile();
      const { result, changed } = await fn(movies);
      if (changed) await this.#writeAtomic(JSON.stringify(movies, null, 2) + '\n');
      return result;
    });
  }
}
