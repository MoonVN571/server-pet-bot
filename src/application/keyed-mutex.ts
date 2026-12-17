/**
 * Runs tasks that share a key one at a time, so simultaneous clicks cannot overwrite each other.
 * To avoid deadlocks, every caller lists its keys in the same order: users (sorted), then a couple or a server.
 */
export class KeyedMutex {
  private readonly tails = new Map<string, Promise<void>>();

  run<T>(keys: readonly string[], task: () => Promise<T>): Promise<T> {
    const [key, ...rest] = keys;
    return key === undefined ? task() : this.lock(key, () => this.run(rest, task));
  }

  private lock<T>(key: string, task: () => Promise<T>): Promise<T> {
    const result = (this.tails.get(key) ?? Promise.resolve()).then(task);
    const tail: Promise<void> = result.then(() => {}, () => {}).then(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    this.tails.set(key, tail);
    return result;
  }
}

export const userKeys = (...userIds: string[]) => userIds.map((id) => `user:${id}`).sort();
export const coupleKey = (coupleId: string) => `couple:${coupleId}`;
export const guildKey = (guildId: string) => `guild:${guildId}`;
