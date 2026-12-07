// Email sign-in links for The Crew: one use, 15 minutes, at most three a hour per address.
// Shared by the Worker and the tests; the Worker stores only the SHA-256 of each link's token.

export const LINK_MINUTES = 15;
export const MAX_PER_HOUR = 3;

/** when a link sent at sentAt stops working (ISO) */
export const linkExpiry = (sentAt: Date) => new Date(sentAt.getTime() + LINK_MINUTES * 60_000).toISOString();

/** a link works once, before it expires */
export function linkUsable(row: { expires_at: string; used_at: string | null } | null, now: Date): boolean {
  return !!row && !row.used_at && Date.parse(row.expires_at) > now.getTime();
}

export const canSendMore = (sentInLastHour: number) => sentInLastHour < MAX_PER_HOUR;
