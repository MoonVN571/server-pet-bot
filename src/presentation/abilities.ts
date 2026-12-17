import { ApplicationFlags, REST, Routes, type RESTGetCurrentApplicationResult } from 'discord.js';
import type { Abilities } from './pages.ts';

const CONTENT_FLAGS = ApplicationFlags.GatewayMessageContent | ApplicationFlags.GatewayMessageContentLimited;

/**
 * Asks Discord what this bot may do before connecting. Requesting the Message Content Intent without having it
 * enabled would make Discord refuse the connection, so the bot only asks for it when it is there.
 */
export async function discoverAbilities(token: string, extraDevelopers: readonly string[]): Promise<Abilities> {
  const application = (await new REST().setToken(token).get(Routes.currentApplication())) as RESTGetCurrentApplicationResult;
  const team = application.team?.members.map((member) => member.user.id) ?? [];
  const developers = new Set([...extraDevelopers, ...team, ...(application.team || !application.owner ? [] : [application.owner.id])]);
  return {
    readsMessages: ((application.flags ?? 0) & CONTENT_FLAGS) !== 0,
    isDeveloper: (userId) => developers.has(userId),
  };
}
