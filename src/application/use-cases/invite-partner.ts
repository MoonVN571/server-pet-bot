import { Couple } from '../../domain/couple.ts';
import { isExpired, type Invite, type Relation } from '../../domain/invite.ts';
import type { Couples } from '../couples.ts';
import { userKeys, type KeyedMutex } from '../keyed-mutex.ts';
import type { CoupleRepository, InviteRepository, NewId, UserRepository } from '../ports.ts';

export type InviteResult =
  | { kind: 'sent'; invite: Invite }
  | { kind: 'self' | 'youHaveOne' | 'theyHaveOne' | 'alreadyInvited' | 'notAccepting' }
  | { kind: 'declinedBefore'; readyAt: number };

export type AnswerResult =
  | { kind: 'gone' | 'notForYou' | 'youHaveOne' | 'theyHaveOne' }
  | { kind: 'declined' | 'cancelled'; invite: Invite }
  | { kind: 'accepted'; couple: Couple };

export class InvitePartner {
  constructor(
    private readonly invites: InviteRepository,
    private readonly users: UserRepository,
    private readonly couples: CoupleRepository,
    private readonly finder: Couples,
    private readonly mutex: KeyedMutex,
    private readonly newId: NewId,
  ) {}

  async send(from: string, to: string, relation: Relation, now: number): Promise<InviteResult> {
    if (from === to) return { kind: 'self' };
    return this.mutex.run(userKeys(from, to), async (): Promise<InviteResult> => {
      if (await this.finder.of(from, now)) return { kind: 'youHaveOne' };
      if (await this.finder.of(to, now)) return { kind: 'theyHaveOne' };
      const pending = await this.invites.findFrom(from);
      if (pending && !isExpired(pending, now)) return { kind: 'alreadyInvited' };
      const invited = await this.users.find(to);
      if (!invited.acceptsInvites) return { kind: 'notAccepting' };
      const readyAt = invited.invitableAt(from, now);
      if (readyAt !== null) return { kind: 'declinedBefore', readyAt };

      const invite: Invite = { from, to, relation, createdAt: now };
      await this.invites.save(invite);
      return { kind: 'sent', invite };
    });
  }

  /** `createdAt` tells an old message apart from a newer invitation by the same person. */
  answer(from: string, createdAt: number, userId: string, answer: 'accept' | 'decline' | 'cancel', now: number): Promise<AnswerResult> {
    return this.mutex.run(userKeys(from, ...(userId === from ? [] : [userId])), async (): Promise<AnswerResult> => {
      const invite = await this.invites.findFrom(from);
      if (!invite || invite.createdAt !== createdAt || isExpired(invite, now)) return { kind: 'gone' };
      if (userId !== (answer === 'cancel' ? invite.from : invite.to)) return { kind: 'notForYou' };

      if (answer === 'cancel') {
        await this.invites.delete(from);
        return { kind: 'cancelled', invite };
      }
      if (answer === 'decline') {
        const user = await this.users.find(userId);
        user.decline(from, now);
        await this.users.save(user);
        await this.invites.delete(from);
        return { kind: 'declined', invite };
      }

      if (await this.finder.of(userId, now)) return { kind: 'youHaveOne' };
      if (await this.finder.of(from, now)) return { kind: 'theyHaveOne' };
      const couple = Couple.from(invite, this.newId(), now);
      if (!(await this.couples.create(couple))) return { kind: 'theyHaveOne' };
      await this.invites.delete(from);
      await this.invites.delete(userId); // their own invitation to someone else no longer makes sense
      return { kind: 'accepted', couple };
    });
  }
}
