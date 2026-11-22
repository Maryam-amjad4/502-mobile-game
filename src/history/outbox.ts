export interface MatchRecord {
  schemaVersion: 1;
  matchId: string;
  completedAt: number;
  winner: "human" | "bot";
  humanScore: number;
  botScore: number;
  roundCount: number;
  ownerUid?: string;
}
export interface Storage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
export interface Cloud {
  uid(): Promise<string>;
  write(record: MatchRecord & { ownerUid: string }): Promise<void>;
  list(): Promise<MatchRecord[]>;
}
export class HistoryRepository {
  private queue = Promise.resolve();
  private writes = new Map<string, Promise<void>>();
  private storage: Storage;
  private cloud: Cloud;
  constructor(storage: Storage, cloud: Cloud) {
    this.storage = storage;
    this.cloud = cloud;
  }
  private edit<T>(fn: () => Promise<T>): Promise<T> {
    const work = this.queue.then(fn);
    this.queue = work.then(
      () => {},
      () => {},
    );
    return work;
  }
  async pending(): Promise<MatchRecord[]> {
    return JSON.parse(
      (await this.storage.getItem("502-outbox-v1")) ?? "[]",
    ) as MatchRecord[];
  }
  private async store(rows: MatchRecord[]) {
    await this.storage.setItem("502-outbox-v1", JSON.stringify(rows));
  }
  async enqueue(record: MatchRecord) {
    await this.edit(async () => {
      const rows = await this.pending();
      if (!rows.some((r) => r.matchId === record.matchId))
        await this.store([...rows, record]);
    });
  }
  async saveCompletedMatch(record: MatchRecord) {
    await this.enqueue(record);
    await this.retry(record.matchId);
  }
  retry(id: string): Promise<void> {
    const existing = this.writes.get(id);
    if (existing) return existing;
    const work = this.upload(id).finally(() => this.writes.delete(id));
    this.writes.set(id, work);
    return work;
  }
  private async upload(id: string) {
    const uid = await this.cloud.uid();
    const record = await this.edit(async () => {
      const rows = await this.pending();
      const row = rows.find((r) => r.matchId === id);
      if (!row) return;
      if (row.ownerUid && row.ownerUid !== uid)
        throw new Error("Pending result belongs to another anonymous account.");
      row.ownerUid = uid;
      await this.store(rows);
      return { ...row, ownerUid: uid };
    });
    if (!record) return;
    await this.cloud.write(record); // Only a confirmed remote commit removes local pending data.
    await this.edit(async () =>
      this.store((await this.pending()).filter((r) => r.matchId !== id)),
    );
  }
  async retryAll() {
    for (const row of await this.pending()) await this.retry(row.matchId);
  }
  listMatches() {
    return this.cloud.list();
  }
}
