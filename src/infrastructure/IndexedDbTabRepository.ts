/**
 * Infrastructure: IndexedDbTabRepository
 * Persists tabs to IndexedDB (localStorage tops out around 5 million characters).
 * Implements the domain-level TabRepository interface.
 */

import type { Tab } from '../domain/entities/Tab';
import type { TabRepository } from '../domain/services/TabRepository';
import { TabFactory } from '../domain/factories/TabFactory';
import type { TabData } from '../domain/value-objects/Workspace';

const DATABASE = 'web-editor';
const STORE = 'workspace';
const KEY = 'tabs';
/** Where earlier versions kept the tabs; read once, then removed. */
const LEGACY_KEY = 'web-editor-tabs';

type Snapshot = { tabs: TabData[]; activeIndex: number };

export class IndexedDbTabRepository implements TabRepository {
  private readonly factory = new TabFactory();
  private database?: Promise<IDBDatabase>;

  private open(): Promise<IDBDatabase> {
    this.database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return this.database;
  }

  /** Rejects when storage cannot be read, so the caller never overwrites what it could not see. */
  private async read(): Promise<Snapshot | undefined> {
    const db = await this.open();
    const stored = await new Promise<Snapshot | undefined>((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (stored) return stored;
    const legacy = localStorage.getItem(LEGACY_KEY);
    return legacy ? JSON.parse(legacy) : undefined;
  }

  async loadAll(): Promise<Tab[]> {
    return (await this.read())?.tabs.map((d) => this.factory.fromData(d)) ?? [];
  }

  async loadActiveIndex(): Promise<number> {
    return Math.max(0, Number((await this.read())?.activeIndex) || 0);
  }

  async saveAll(tabs: ReadonlyArray<Tab>, activeIndex: number): Promise<void> {
    const snapshot: Snapshot = { tabs: tabs.map((t) => t.toData()), activeIndex };
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).put(snapshot, KEY);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    localStorage.removeItem(LEGACY_KEY);
  }
}
