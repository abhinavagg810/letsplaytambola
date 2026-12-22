// Google AdSense settings. Ads are OFF until NEXT_PUBLIC_ADSENSE_CLIENT is set (see docs/ADS.md).
// The owner's rule: NO ads during the game. There is no slot on the live game screen, and none may be added.
// Ads appear only before the game starts (lobby) and after it ends (results).

/** AdSense publisher id, e.g. "ca-pub-1234567890123456". Empty = ads off everywhere. */
// Forgiving: accepts "ca-pub-123…", "pub-123…" or just the digits, with stray spaces or quotes.
const digits = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '').replace(/["'\s]/g, '').replace(/^(ca-)?pub-/i, '');
export const ADSENSE_CLIENT = /^\d{10,20}$/.test(digits) ? `ca-pub-${digits}` : '';
export const ADS_ON = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT);

/** Ad unit ids created in AdSense (Ads → By ad unit → Display ads). A placement with no id shows nothing. */
// Forgiving: accepts the bare number, or a pasted piece of the AdSense code containing data-ad-slot="1234567890".
const slotId = (raw: string | undefined): string => {
  const v = raw || '';
  const m = /data-ad-slot\s*=\s*["']?(\d{6,20})/i.exec(v) ?? /(\d{6,20})/.exec(v);
  return m ? m[1] : '';
};
export const AD_SLOTS = {
  /** Waiting room: under the player's ticket, and at the very bottom for the host. */
  lobby: slotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_LOBBY),
  /** Results screen, after the game is over. */
  results: slotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS),
} as const;
export type AdPlacement = keyof typeof AD_SLOTS;
