// =====================================================
// OCCASION MUSIC — one original instrumental per occasion page, keyed like OCCASION_PAGES.
// Switched on and off per page in websiteConfig.occasionMusic. Files: public/audio (see its README).
// =====================================================

export const OCCASION_MUSIC = {
  birthday: { src: '/audio/birthday-bgm.mp3', title: 'Ribbons & Candlelight' },
  newBaby: { src: '/audio/newbaby-bgm.mp3', title: 'First Little Star' },
  sympathy: { src: '/audio/sympathy-bgm.mp3', title: 'Still Near' },
  romance: { src: '/audio/romance-bgm.mp3', title: 'Two Chairs in the Garden' },
  anniversary: { src: '/audio/anniversary-bgm.mp3', title: 'One Song, All Our Years' },
  corporate: { src: '/audio/corporate-bgm.mp3', title: 'First Light on Bay Street' },
};

const STORE_KEY = 'ltf-music';
export const DEFAULT_PREFS = { volume: 0.3, muted: false };

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const browserStorage = () => globalThis.localStorage; // throws where storage is blocked: call inside try

/** The visitor's volume and mute choice, kept between pages and visits. */
export function readPrefs(getStorage = browserStorage) {
  try {
    const saved = JSON.parse(getStorage().getItem(STORE_KEY)) ?? {};
    return {
      volume: Number.isFinite(saved.volume) ? clamp01(saved.volume) : DEFAULT_PREFS.volume,
      muted: saved.muted === true,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function writePrefs({ volume, muted }, getStorage = browserStorage) {
  try {
    getStorage().setItem(STORE_KEY, JSON.stringify({ volume: clamp01(volume), muted: Boolean(muted) }));
  } catch {
    // storage blocked: the choice still applies to this page
  }
}
