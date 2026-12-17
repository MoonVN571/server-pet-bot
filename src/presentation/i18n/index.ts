import type { Language } from '../../domain/guild.ts';
import { en, type Messages } from './en.ts';
import { vi } from './vi.ts';

export type { Messages };

export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', vi: 'Tiếng Việt' };
const CATALOGS: Record<Language, Messages> = { en, vi };

/** Public messages use the server's language; private replies use the member's own. */
export const messagesIn = (language: Language): Messages => CATALOGS[language];

/** Maps a Discord client locale to a supported language. */
export const languageOf = (locale: string): Language => (locale === 'vi' ? 'vi' : 'en');
