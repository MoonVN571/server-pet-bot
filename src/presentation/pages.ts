import type { Couples } from '../application/couples.ts';
import { CoupleHousehold, Household, type HomeRef, type Households } from '../application/households.ts';
import type { GuildRepository, MemberRepository, PetRepository, UserRepository } from '../application/ports.ts';
import type { EarnDaily } from '../application/use-cases/earn-daily.ts';
import type { BrowseAlbum } from '../application/use-cases/browse-album.ts';
import type { RollDice } from '../application/use-cases/roll-dice.ts';
import type { RememberCouples } from '../application/use-cases/remember-couples.ts';
import type { ManageCouple } from '../application/use-cases/manage-couple.ts';
import type { Context } from './context.ts';
import { activityPanel, choosePanel, couplePanel, profilePanel, soloPanel } from './panels/couple-panels.ts';
import { homePanel } from './panels/home-panel.ts';
import { devPanel, leaderboardPanel } from './panels/info-panels.ts';
import type { PanelKit, View } from './panels/kit.ts';
import { albumPanel } from './panels/album-panels.ts';
import { planPanel, tripPanel } from './panels/trip-panels.ts';
import { dicePanel } from './panels/dice-panel.ts';
import { gardenPanel, rankingPanel } from './panels/memory-panels.ts';
import { questsPanel } from './panels/quests-panel.ts';
import { settingsPanel } from './panels/settings-panel.ts';
import { wardrobePanel } from './panels/wardrobe-panel.ts';

export const PAGE_IDS = ['home', 'wardrobe', 'dice', 'trip', 'album', 'quests', 'activity', 'top', 'couples', 'couple', 'garden', 'profile', 'setup', 'dev'] as const;
export type PageId = (typeof PAGE_IDS)[number];
export const isPage = (value: string | undefined): value is PageId => PAGE_IDS.includes(value as PageId);

const LEADERBOARD_SIZE = 10;

/** What the bot may do, decided once at startup. */
export interface Abilities {
  readsMessages: boolean;
  isDeveloper(userId: string): boolean;
}

/** Builds the pages that only one person sees. */
export class Pages {
  constructor(
    private readonly kit: PanelKit,
    private readonly households: Households,
    private readonly couples: Couples,
    private readonly manage: ManageCouple,
    private readonly daily: EarnDaily,
    private readonly memories: RememberCouples,
    private readonly dice: RollDice,
    private readonly album: BrowseAlbum,
    private readonly store: { guilds: GuildRepository; members: MemberRepository; pets: PetRepository; users: UserRepository },
    private readonly abilities: Abilities,
  ) {}

  /** Returns text instead of a page when there is nothing to show. */
  async render(page: PageId, ref: HomeRef, context: Context, now: number, note?: string): Promise<View | string> {
    const { kit } = this;
    const { t, actor } = context;
    switch (page) {
      case 'home': case 'wardrobe': case 'dice': case 'dev': {
        if (page === 'dev' && !this.abilities.isDeveloper(actor.userId)) return t.setup.forbidden;
        const home = await this.households.load(ref, actor, now);
        if (!(home instanceof Household)) return t.unavailable[home.kind];
        if (page === 'dev') return devPanel(kit, t, home, await context.prefix(), note);
        if (page === 'dice') return dicePanel(kit, t, home, this.dice.allowance(home, now), undefined, undefined, note);
        return page === 'home' ? homePanel(kit, t, home, now, undefined, note) : wardrobePanel(kit, t, home, now, { note });
      }
      case 'trip': {
        const home = await this.households.load(ref, actor, now);
        if (!(home instanceof CoupleHousehold)) return home instanceof Household ? t.unavailable.noCouple : t.unavailable[home.kind];
        return home.couple.journey.trip ? tripPanel(kit, t, home, now) : planPanel(kit, t, home, now, { note });
      }
      case 'album': {
        const album = ref === 'server' ? null : await this.album.page(ref.coupleId, actor.userId);
        return album ? albumPanel(kit, t, album) : ref === 'server' ? t.unavailable.noCouple : t.unavailable.notYours;
      }
      case 'quests': return questsPanel(kit, t, await this.daily.view(actor, now), now, note);
      case 'top': return leaderboardPanel(kit, t, await this.store.members.top(actor.guildId, LEADERBOARD_SIZE));
      case 'couples': return rankingPanel(kit, t, await this.memories.ranking(actor.userId, now));
      case 'garden': return gardenPanel(kit, t, actor.userId, await this.memories.garden(actor.userId, now));
      case 'profile': return profilePanel(kit, t, await this.store.users.find(actor.userId));
      case 'activity': {
        const diary = await this.manage.diaryOf(actor.userId, now);
        if (!diary) return soloPanel(kit, t, note);
        // The button may sit under the pet of two other people; their diary is none of our business.
        if (ref !== 'server' && ref.coupleId !== diary.couple.id) return t.unavailable.notYours;
        const pet = await this.store.pets.find(diary.couple.id);
        return activityPanel(kit, t, diary, pet?.species ?? 'dog', note);
      }
      case 'couple': {
        const couple = await this.couples.of(actor.userId, now);
        if (!couple) return soloPanel(kit, t, note);
        if (couple.phase === 'choosing') return choosePanel(kit, t, couple);
        return couplePanel(kit, t, couple, now, note, (await this.store.pets.find(couple.id))?.species);
      }
      case 'setup': {
        if (!context.canManage) return t.setup.forbidden;
        const guild = await this.store.guilds.find(actor.guildId);
        const hasPet = (await this.store.pets.find(actor.guildId)) !== null;
        return settingsPanel(kit, t, guild, { hasPet, readsMessages: this.abilities.readsMessages }, note);
      }
    }
  }
}
