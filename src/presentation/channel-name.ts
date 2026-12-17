import type { ChannelNamer } from '../application/ports.ts';
import { messagesIn } from './i18n/index.ts';

export const nameChannel: ChannelNamer = (guild, pet) => {
  const t = messagesIn(guild.language);
  if (!pet) return t.personalChannel;
  const slug = pet.name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return `${slug || 'pet'}-${t.states[pet.state].channel}`;
};
