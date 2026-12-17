import type { Member } from '../../domain/member.ts';
import type { Found, NotFound, PetFinder } from '../pet-finder.ts';
import type { MemberRepository } from '../ports.ts';

export type Overview = Found & { member: Member };

/** Everything the personal panels show: the member, and the pet they raise. */
export class GetOverview {
  constructor(private readonly finder: PetFinder, private readonly members: MemberRepository) {}

  async execute(guildId: string, userId: string, now: number): Promise<Overview | NotFound> {
    const found = await this.finder.find(guildId, { kind: 'mine', userId }, now);
    return found.kind === 'found' ? { ...found, member: await this.members.find(guildId, userId) } : found;
  }
}
