import type { HomeRef } from '../application/households.ts';

/** How a home is written inside button ids: "server", or the id of a couple. */
export const encodeRef = (ref: HomeRef): string => (ref === 'server' ? ref : ref.coupleId);
export const decodeRef = (value: string | undefined): HomeRef => (!value || value === 'server' ? 'server' : { coupleId: value });
