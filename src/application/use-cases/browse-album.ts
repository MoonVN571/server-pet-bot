import type { Couple } from '../../domain/couple.ts';
import type { Photo } from '../../domain/photo.ts';
import type { CoupleRepository, PhotoRepository } from '../ports.ts';

export const PHOTOS_PER_PAGE = 6;

export interface AlbumPage {
  couple: Couple;
  /** Newest first. */
  photos: Photo[];
  /** Counts from 0. */
  page: number;
  pages: number;
  total: number;
}

/** The photos of a couple, for its two people only. They stay after the couple has ended. */
export class BrowseAlbum {
  constructor(private readonly couples: CoupleRepository, private readonly photos: PhotoRepository) {}

  /** Null for everyone else. A page that does not exist becomes the nearest one. */
  async page(coupleId: string, userId: string, wanted = 0): Promise<AlbumPage | null> {
    const couple = await this.coupleOf(coupleId, userId);
    if (!couple) return null;
    const total = await this.photos.count(coupleId);
    const pages = Math.max(1, Math.ceil(total / PHOTOS_PER_PAGE));
    const page = Math.min(pages - 1, Math.max(0, Math.trunc(wanted) || 0));
    return { couple, total, pages, page, photos: total ? await this.photos.list(coupleId, page * PHOTOS_PER_PAGE, PHOTOS_PER_PAGE) : [] };
  }

  async photo(coupleId: string, userId: string, number: number): Promise<Photo | null> {
    return (await this.coupleOf(coupleId, userId)) && Number.isInteger(number) ? this.photos.find(coupleId, number) : null;
  }

  async coupleOf(coupleId: string, userId: string): Promise<Couple | null> {
    const couple = await this.couples.find(coupleId);
    return couple?.has(userId) ? couple : null;
  }
}
