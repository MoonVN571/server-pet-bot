/** Remembers work that has started, so a shutdown can wait for it. */
export class InFlight {
  private readonly tasks = new Set<Promise<unknown>>();

  track(task: Promise<unknown>): void {
    const done = task.catch(() => {}).finally(() => this.tasks.delete(done));
    this.tasks.add(done);
  }

  /** Resolves when everything is done, or after `limit` milliseconds. */
  async settle(limit: number): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    await Promise.race([Promise.all(this.tasks), new Promise((resolve) => { timer = setTimeout(resolve, limit); })]);
    clearTimeout(timer);
  }
}
