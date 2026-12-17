import { HOUR, isSocialHour, MINUTE } from './calendar.ts';
import type { Pause } from './pet.ts';
import { EVENT_DURATION, PET_EVENTS, type ActiveEvent, type PetEventId } from './pet-event.ts';

export type Mode = 'shared' | 'personal';
export const LANGUAGES = ['en', 'vi'] as const;
export type Language = (typeof LANGUAGES)[number];

export interface GuildSettings {
  channelId: string;
  mode: Mode;
  language: Language;
  coaxersNeeded: number;
  momentsEnabled: boolean;
}

export interface GuildSnapshot extends GuildSettings {
  id: string;
  pauses: (Pause & { mode: Mode })[];
  channelName: string | null;
  renamedAt: number;
  lastMomentAt: number;
  nextMomentAt: number;
  lastEventAt: number;
  event: ActiveEvent | null;
}

const RENAME_INTERVAL = 10 * MINUTE;
const FIRST_MOMENT_DELAY = 10 * MINUTE;
const MANUAL_EVENT_INTERVAL = 30 * MINUTE;
export const DEFAULT_COAXERS = 3;

/** A server: its settings, what the bot is currently doing there, and how pets are identified. */
export class Guild {
  private constructor(private data: GuildSnapshot) {}

  static create(id: string, settings: GuildSettings, now: number): Guild {
    return new Guild({
      ...settings, id, pauses: [], channelName: null, renamedAt: 0,
      lastMomentAt: 0, nextMomentAt: now + FIRST_MOMENT_DELAY, lastEventAt: 0, event: null,
    });
  }

  static restore(snapshot: GuildSnapshot): Guild {
    return new Guild(structuredClone(snapshot));
  }

  get id() { return this.data.id; }
  get channelId() { return this.data.channelId; }
  get mode() { return this.data.mode; }
  get language() { return this.data.language; }
  get momentsEnabled() { return this.data.momentsEnabled; }
  get event(): Readonly<ActiveEvent> | null { return this.data.event; }
  /** Shared pets need a crowd; a personal pet listens to a single person. */
  get coaxersNeeded() { return this.mode === 'shared' ? this.data.coaxersNeeded : 1; }
  /** Periods during which pets of the current mode were on hold. */
  get pauses(): Pause[] { return this.data.pauses.filter((pause) => pause.mode === this.mode); }

  toSnapshot(): GuildSnapshot {
    return structuredClone(this.data);
  }

  petIdFor(ownerId: string | null): string {
    return ownerId === null ? this.id : `${this.id}:${ownerId}`;
  }

  configure(changes: Partial<GuildSettings>, now: number): void {
    const { mode, ...rest } = changes;
    if (rest.channelId && rest.channelId !== this.channelId) Object.assign(this.data, { channelName: null, renamedAt: 0 });
    Object.assign(this.data, rest);
    if (mode && mode !== this.mode) this.switchMode(mode, now);
    if (rest.momentsEnabled === false) this.data.event = null;
  }

  /** Pets of the old mode freeze until the server switches back. */
  private switchMode(mode: Mode, now: number): void {
    const resumed = this.data.pauses.find((pause) => pause.mode === mode && pause.to === null);
    if (resumed) resumed.to = now;
    this.data.pauses.push({ mode: this.mode, from: now, to: null });
    this.data.mode = mode;
    this.data.event = null;
  }

  /** Discord allows very few channel renames, so they are spaced out. */
  needsRename(channelName: string, now: number): boolean {
    return channelName !== this.data.channelName && now - this.data.renamedAt >= RENAME_INTERVAL;
  }

  renameRequested(now: number): void {
    this.data.renamedAt = now;
  }

  renamed(channelName: string): void {
    this.data.channelName = channelName;
  }

  /** The bot only speaks up by day, and only when someone chatted since last time. */
  isMomentDue(now: number, lastChatAt: number): boolean {
    const { momentsEnabled, event, nextMomentAt, lastMomentAt } = this.data;
    return momentsEnabled && !event && now >= nextMomentAt && lastChatAt > lastMomentAt && isSocialHour(now);
  }

  /** Waits 2 to 4 hours; `random` is in [0, 1). */
  momentHappened(now: number, random: number): void {
    this.data.lastMomentAt = now;
    this.data.nextMomentAt = now + (2 + 2 * random) * HOUR;
  }

  /** When an admin may start an event by hand. */
  get manualEventAt(): number {
    return this.data.lastEventAt + MANUAL_EVENT_INTERVAL;
  }

  startEvent(id: PetEventId, starName: string, now: number): ActiveEvent {
    const goal = this.mode === 'shared' ? Math.min(PET_EVENTS[id].helpers, this.data.coaxersNeeded) : null;
    this.data.event = { id, startedAt: now, starName, goal, helpers: [], messageId: null };
    this.data.lastEventAt = now;
    return this.data.event;
  }

  eventPosted(startedAt: number, messageId: string): void {
    if (this.data.event?.startedAt === startedAt) this.data.event.messageId = messageId;
  }

  isEventOver(now: number): boolean {
    return this.data.event !== null && now >= this.data.event.startedAt + EVENT_DURATION;
  }

  /** Returns false when this member already helped. */
  joinEvent(userId: string): boolean {
    const { event } = this.data;
    if (!event || event.helpers.includes(userId)) return false;
    event.helpers.push(userId);
    return true;
  }

  endEvent(): void {
    this.data.event = null;
  }
}
