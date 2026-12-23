import { CoupleHousehold, type Households } from '../../application/households.ts';
import type { BrowseAlbum } from '../../application/use-cases/browse-album.ts';
import type { Travel } from '../../application/use-cases/travel.ts';
import { isTripHours } from '../../domain/journey.ts';
import { isPlace } from '../../domain/places.ts';
import type { Context } from '../context.ts';
import type { ComponentHandler, ComponentInteraction } from '../contracts.ts';
import { albumPanel, collectionPanel, photoPanel } from '../panels/album-panels.ts';
import { relative, type PanelKit } from '../panels/kit.ts';
import { evolutionText, onShow, petPanel } from '../panels/pet-panel.ts';
import { homecomingPanel, planPanel, reasonText, tripPanel } from '../panels/trip-panels.ts';
import { redraw } from '../redraw.ts';

/** `trip:<action>:<couple>:…`: planning is private, everything after that happens in the channel. */
export class TripHandler implements ComponentHandler {
  readonly prefix = 'trip';

  constructor(private readonly households: Households, private readonly travel: Travel, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, coupleId = '', first, second]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    switch (action) {
      case 'place': return this.plan(interaction, coupleId, interaction.isStringSelectMenu() ? interaction.values[0] : undefined, first, context);
      case 'plan': return this.plan(interaction, coupleId, first, second, context);
      case 'go': return this.go(interaction, coupleId, first, second, context);
      case 'pack': return this.pack(interaction, coupleId, context);
      case 'open': return this.welcome(interaction, coupleId, context);
    }
  }

  private async plan(interaction: ComponentInteraction, coupleId: string, place: string | undefined, length: string | undefined, context: Context): Promise<void> {
    const hours = Number(length);
    if (!isPlace(place) || !isTripHours(hours)) return;
    const now = Date.now();
    const home = await this.households.load({ coupleId }, context.actor, now);
    if (!(home instanceof CoupleHousehold)) return context.whisper('kind' in home ? context.t.unavailable[home.kind] : context.t.unavailable.notYours);
    await redraw(interaction, planPanel(this.kit, context.t, home, now, { place, hours }));
  }

  private async go(interaction: ComponentInteraction, coupleId: string, place: string | undefined, length: string | undefined, context: Context): Promise<void> {
    const hours = Number(length);
    if (!isPlace(place) || !isTripHours(hours)) return;
    const { t } = context;
    const now = Date.now();
    const result = await this.travel.depart(coupleId, context.actor, place, hours, now);
    if (!('home' in result)) return context.whisper(t.unavailable[result.kind]);
    if (result.kind === 'refused') return redraw(interaction, planPanel(this.kit, t, result.home, now, { place, hours, note: reasonText(t, result.reason, place) }));
    await redraw(interaction, tripPanel(this.kit, t, result.home, now));
    await context.show(tripPanel(this.kit, await context.publicMessages(), result.home, now), result.call ? [result.call] : []);
  }

  private async pack(interaction: ComponentInteraction, coupleId: string, context: Context): Promise<void> {
    const { t } = context;
    const now = Date.now();
    const result = await this.travel.pack(coupleId, context.actor, now);
    if (!('home' in result)) return context.whisper(t.unavailable[result.kind]);
    if (result.home.couple.journey.trip) await redraw(interaction, tripPanel(this.kit, await context.publicMessages(), result.home, now));
    if (result.kind !== 'packed') await context.whisper(result.kind === 'already' ? t.trip.alreadyPacked : t.trip.noTrip);
  }

  private async welcome(interaction: ComponentInteraction, coupleId: string, context: Context): Promise<void> {
    const { t } = context;
    const now = Date.now();
    const result = await this.travel.welcome(coupleId, context.actor, now);
    if (!('home' in result)) return context.whisper(t.unavailable[result.kind]);
    if (result.kind === 'away') return context.whisper(t.trip.notYet(relative(result.returnsAt)));
    const all = await context.publicMessages();
    // The message that held the button becomes the pet's own panel again.
    await redraw(interaction, petPanel(this.kit, all, onShow(result.home), now));
    if (result.kind === 'noTrip') return context.whisper(t.trip.noTrip);
    await context.show(homecomingPanel(this.kit, all, result.home, result.news));
    if (result.evolvedTo) await context.say(evolutionText(this.kit, all, result.home.pet));
  }
}

/** `album:<action>:<couple>:…`: private pages. Only sharing puts a photo in the channel. */
export class AlbumHandler implements ComponentHandler {
  readonly prefix = 'album';

  constructor(private readonly album: BrowseAlbum, private readonly kit: PanelKit) {}

  async execute(interaction: ComponentInteraction, [action, id = '', value]: string[], context: Context): Promise<void> {
    await interaction.deferUpdate();
    const { t, user } = context;
    const chosen = interaction.isStringSelectMenu() ? interaction.values[0] : undefined;
    const coupleId = action === 'of' ? chosen ?? '' : id;
    if (action === 'page' || action === 'of') {
      const page = await this.album.page(coupleId, user.id, action === 'of' ? 0 : Number(value));
      return page ? redraw(interaction, albumPanel(this.kit, t, page)) : context.whisper(t.unavailable.notYours);
    }
    if (action === 'set') {
      const couple = await this.album.coupleOf(coupleId, user.id);
      return couple ? redraw(interaction, collectionPanel(this.kit, t, couple)) : context.whisper(t.unavailable.notYours);
    }
    if (action !== 'look' && action !== 'share') return;
    const photo = await this.album.photo(coupleId, user.id, Number(action === 'look' ? chosen : value));
    if (!photo) return context.whisper(t.unavailable.notYours);
    if (action === 'look') return redraw(interaction, photoPanel(this.kit, t, photo, { page: Number(value) || 0 }));
    const all = await context.publicMessages();
    await context.show(photoPanel(this.kit, all, photo, { shared: all.album.sharedBy(String(user)) }));
  }
}
