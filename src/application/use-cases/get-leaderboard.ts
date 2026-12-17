import type { Guild } from '../../domain/guild.ts';
import type { Pet } from '../../domain/pet.ts';
import type { CaretakerRepository, CaretakerScore, GuildRepository, PetRepository } from '../ports.ts';

const SIZE = 10;

export type Leaderboard =
  | { kind: 'notSetUp' }
  | { kind: 'caretakers'; guild: Guild; scores: CaretakerScore[] }
  | { kind: 'pets'; guild: Guild; pets: Pet[] };

export class GetLeaderboard {
  constructor(
    private readonly guilds: GuildRepository,
    private readonly pets: PetRepository,
    private readonly caretakers: CaretakerRepository,
  ) {}

  async execute(guildId: string): Promise<Leaderboard> {
    const guild = await this.guilds.find(guildId);
    if (!guild) return { kind: 'notSetUp' };
    return guild.mode === 'shared'
      ? { kind: 'caretakers', guild, scores: await this.caretakers.top(guildId, SIZE) }
      : { kind: 'pets', guild, pets: await this.pets.topOwned(guildId, SIZE) };
  }
}
