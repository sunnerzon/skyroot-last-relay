// Remembers how loud the player likes it, apart from the journey itself, so
// erasing a save leaves the volume alone. Blocked storage is no trouble.
const KEY = 'skyroot.sound.v1', USUAL = { volume: 0.7, muted: false };

export function readSoundSettings() {
  try {
    const { volume, muted } = JSON.parse(localStorage.getItem(KEY)) ?? USUAL;
    return { volume: volume >= 0 && volume <= 1 ? volume : USUAL.volume, muted: muted === true };
  } catch {
    return { ...USUAL };
  }
}

export function writeSoundSettings({ volume, muted }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ volume, muted }));
  } catch { /* it lasts until the page closes */ }
}
