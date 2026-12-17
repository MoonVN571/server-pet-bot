import { DEFAULT_PREFIX } from './prefix.ts';

export const LANGUAGES = ['en', 'vi'] as const;
export type Language = (typeof LANGUAGES)[number];

export interface GuildSettings {
  /** Null until chosen. */
  language: Language | null;
  prefix: string;
  /** How many different members coax the server pet back. */
  coaxersNeeded: number;
  /** Whether events and chatter may appear when someone uses a pet here. */
  momentsEnabled: boolean;
}

export interface GuildSnapshot extends GuildSettings {
  id: string;
}

/** The settings of a server. */
export class Guild {
  private constructor(private readonly data: GuildSnapshot) {}

  static create(id: string): Guild {
    return new Guild({ id, language: null, prefix: DEFAULT_PREFIX, coaxersNeeded: 3, momentsEnabled: true });
  }

  static restore(snapshot: GuildSnapshot): Guild {
    return new Guild(structuredClone(snapshot));
  }

  get id() { return this.data.id; }
  get language() { return this.data.language; }
  get prefix() { return this.data.prefix; }
  get coaxersNeeded() { return this.data.coaxersNeeded; }
  get momentsEnabled() { return this.data.momentsEnabled; }

  toSnapshot(): GuildSnapshot {
    return structuredClone(this.data);
  }

  configure(changes: Partial<GuildSettings>): void {
    Object.assign(this.data, changes);
  }
}
