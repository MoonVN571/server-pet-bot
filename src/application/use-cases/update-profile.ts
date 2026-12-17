import type { Preferences, User } from '../../domain/user.ts';
import { userKeys, type KeyedMutex } from '../keyed-mutex.ts';
import type { UserRepository } from '../ports.ts';

export class UpdateProfile {
  constructor(private readonly users: UserRepository, private readonly mutex: KeyedMutex) {}

  execute(userId: string, changes: Partial<Preferences>): Promise<User> {
    return this.mutex.run(userKeys(userId), async () => {
      const user = await this.users.find(userId);
      user.prefer(changes);
      await this.users.save(user);
      return user;
    });
  }
}
