import type { Client } from 'discord.js';
import { Couples } from './application/couples.ts';
import { Households } from './application/households.ts';
import { KeyedMutex } from './application/keyed-mutex.ts';
import { CareForPet } from './application/use-cases/care-for-pet.ts';
import { ChoosePet } from './application/use-cases/choose-pet.ts';
import { CoaxPet } from './application/use-cases/coax-pet.ts';
import { ConfigureGuild } from './application/use-cases/configure-guild.ts';
import { DressPet } from './application/use-cases/dress-pet.ts';
import { EarnDaily } from './application/use-cases/earn-daily.ts';
import { Happen } from './application/use-cases/happen.ts';
import { Grant } from './application/use-cases/grant.ts';
import { ImproveHome } from './application/use-cases/improve-home.ts';
import { InvitePartner } from './application/use-cases/invite-partner.ts';
import { ManageCouple } from './application/use-cases/manage-couple.ts';
import { PlayTogether } from './application/use-cases/play-together.ts';
import { ChangeSpecies } from './application/use-cases/change-species.ts';
import { RememberCouples } from './application/use-cases/remember-couples.ts';
import { CelebrateTet } from './application/use-cases/celebrate-tet.ts';
import { RollDice } from './application/use-cases/roll-dice.ts';
import { BrowseAlbum } from './application/use-cases/browse-album.ts';
import { Travel } from './application/use-cases/travel.ts';
import { PlayEvent } from './application/use-cases/play-event.ts';
import { RenamePet } from './application/use-cases/rename-pet.ts';
import { UpdateProfile } from './application/use-cases/update-profile.ts';
import { ChatListener } from './presentation/chat-listener.ts';
import { createCommands } from './presentation/commands/index.ts';
import { ChooseHandler, CoupleHandler, InviteHandler, Inviter, ProfileHandler } from './presentation/components/couple.ts';
import { PlayHandler } from './presentation/components/play.ts';
import { DiceHandler, TetHandler } from './presentation/components/seasonal.ts';
import { AlbumHandler, TripHandler } from './presentation/components/trip.ts';
import { DevHandler } from './presentation/components/dev.ts';
import { HomeHandler, OpenHandler, QuestsHandler, WardrobeHandler } from './presentation/components/pages.ts';
import { CareHandler, CoaxHandler, RenameHandler } from './presentation/components/pet.ts';
import { EventHandler, PrefixHandler, SettingsHandler } from './presentation/components/server.ts';
import { Studio } from './presentation/art/studio.ts';
import { EmojiBook } from './presentation/emoji-book.ts';
import { MessageRouter } from './presentation/message-router.ts';
import { News } from './presentation/news.ts';
import { Pages } from './presentation/pages.ts';
import { PanelKit } from './presentation/panels/kit.ts';
import { ServerSettings } from './presentation/server-settings.ts';
import type {
  ActivityRepository, CoupleRepository, GuildRepository, InviteRepository, MemberRepository, NewId, PetRepository, PhotoRepository, Random, UserRepository,
} from './application/ports.ts';
import type { ComponentHandler, ModalHandler } from './presentation/contracts.ts';
import type { Abilities } from './presentation/pages.ts';

export interface Store {
  pets: PetRepository;
  guilds: GuildRepository;
  members: MemberRepository;
  users: UserRepository;
  couples: CoupleRepository;
  invites: InviteRepository;
  activities: ActivityRepository;
  photos: PhotoRepository;
}

export interface Surroundings {
  client: Client;
  abilities: Abilities;
  random: Random;
  newId: NewId;
}

/** Wires every use case and handler together. The tests call it too, with a store in memory. */
export function createApp(store: Store, { client, abilities, random, newId }: Surroundings) {
  const { pets, guilds, members, users, invites, activities } = store;

  // Application
  const mutex = new KeyedMutex();
  const households = new Households(store, mutex);
  const couples = new Couples(store.couples, pets, mutex);
  const care = new CareForPet(households);
  const configure = new ConfigureGuild(guilds, pets, mutex);
  const invite = new InvitePartner(invites, users, store.couples, couples, mutex, newId);
  const manage = new ManageCouple(couples, activities, users);
  const daily = new EarnDaily(users, members, store.couples, couples, activities, mutex);

  const emojis = new EmojiBook();
  const kit = new PanelKit(emojis, new Studio());
  const settings = new ServerSettings(guilds);
  const chat = new ChatListener(care, couples);
  const news = new News(new Happen(households, guilds, random), kit, random);
  const dice = new RollDice(households, random);
  const album = new BrowseAlbum(store.couples, store.photos);
  const pages = new Pages(kit, households, couples, manage, daily, new RememberCouples(couples, store), dice, album, store, abilities);
  const inviter = new Inviter(invite, kit);
  const dev = new DevHandler(new Grant(households), news, abilities, kit);
  const prefix = new PrefixHandler(configure, settings);
  const rename = new RenameHandler(households, new RenamePet(households), kit);
  const choose = new ChooseHandler(new ChoosePet(couples, pets, activities, random), couples, kit);
  const setup = new SettingsHandler(configure, settings, pages, kit);

  const commands = createCommands({
    kit, couples, households, care, news, inviter, dev, prefix, abilities, botId: () => client.user?.id ?? '',
  });
  const components: ComponentHandler[] = [
    new CareHandler(care, news, kit), new CoaxHandler(new CoaxPet(households), kit), rename,
    new OpenHandler(), new HomeHandler(households, new ImproveHome(households), kit),
    new WardrobeHandler(households, new DressPet(households), kit), new QuestsHandler(daily, kit),
    new InviteHandler(invite, inviter, kit), choose, new CoupleHandler(manage, new ChangeSpecies(households), couples, pages, pets, client, kit, random),
    new PlayHandler(new PlayTogether(households), kit),
    new TripHandler(households, new Travel(households, store.photos, users, random), kit),
    new AlbumHandler(album, kit),
    new DiceHandler(households, dice, kit),
    new TetHandler(new CelebrateTet(households, random), kit),
    new ProfileHandler(new UpdateProfile(users, mutex), kit),
    setup, prefix, new EventHandler(new PlayEvent(households, random), kit), dev,
  ];
  const modals: ModalHandler[] = [rename, choose, setup, prefix];
  return { commands, components, modals, emojis, chat, pages, settings, router: new MessageRouter(commands, settings, kit) };
}
