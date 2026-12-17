import type { CareClaim, CaretakerRepository, GuildRepository, PetRepository } from '../src/application/ports.ts';
import { Guild, type GuildSnapshot } from '../src/domain/guild.ts';
import { Pet, type PetSnapshot, type PetStats } from '../src/domain/pet.ts';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const vn = (time: string, day = 17) => Date.parse(`2026-12-${day}T${time}:00+07:00`);
export const NOON = vn('12:00');

export function petWith(stats: Partial<PetStats> = {}, ownerId: string | null = null, at = NOON): Pet {
  const fresh = Pet.adopt({ id: ownerId ? `g:${ownerId}` : 'g', guildId: 'g', ownerId, name: '*Mochi*' }, at).toSnapshot();
  return Pet.restore({ ...fresh, stats: { ...fresh.stats, ...stats } });
}

export function guildWith(fields: Partial<GuildSnapshot> = {}): Guild {
  const settings = { channelId: 'c', mode: 'shared', language: 'en', coaxersNeeded: 2, momentsEnabled: true } as const;
  return Guild.restore({ ...Guild.create('g', settings, NOON).toSnapshot(), ...fields });
}

/** Repositories that keep snapshots in memory: the use cases cannot tell them from MongoDB. */
export function memoryRepositories() {
  const petData = new Map<string, PetSnapshot>();
  const guildData = new Map<string, GuildSnapshot>();
  const careData = new Map<string, { guildId: string; userId: string; xp: number; cooldowns: Record<string, number> }>();
  const owned = (guildId: string) => [...petData.values()].filter((p) => p.guildId === guildId && p.ownerId !== null);
  const record = (guildId: string, userId: string) => {
    const key = `${guildId}:${userId}`;
    if (!careData.has(key)) careData.set(key, { guildId, userId, xp: 0, cooldowns: {} });
    return careData.get(key)!;
  };

  const pets: PetRepository = {
    find: async (id) => { const p = petData.get(id); return p ? Pet.restore(p) : null; },
    save: async (pet) => void petData.set(pet.id, pet.toSnapshot()),
    topOwned: async (guildId, limit) => owned(guildId).sort((a, b) => b.stats.xp - a.stats.xp).slice(0, limit).map(Pet.restore),
    sampleOwned: async (guildId, count) => owned(guildId).slice(0, count).map(Pet.restore),
  };
  const guilds: GuildRepository = {
    find: async (id) => { const g = guildData.get(id); return g ? Guild.restore(g) : null; },
    list: async () => [...guildData.values()].map(Guild.restore),
    save: async (guild) => void guildData.set(guild.id, guild.toSnapshot()),
  };
  const caretakers: CaretakerRepository = {
    async claim({ guildId, userId, action, cooldown, xp, now }: CareClaim) {
      const entry = record(guildId, userId);
      const last = entry.cooldowns[action];
      if (last !== undefined && last > now - cooldown) return last + cooldown;
      entry.cooldowns[action] = now;
      entry.xp += xp;
      return null;
    },
    credit: async (guildId, userIds, xp) => { for (const id of userIds) record(guildId, id).xp += xp; },
    top: async (guildId, limit) => [...careData.values()].filter((c) => c.guildId === guildId && c.xp > 0)
      .sort((a, b) => b.xp - a.xp).slice(0, limit).map(({ userId, xp }) => ({ userId, xp })),
  };
  return { pets, guilds, caretakers };
}
export type Repositories = ReturnType<typeof memoryRepositories>;
