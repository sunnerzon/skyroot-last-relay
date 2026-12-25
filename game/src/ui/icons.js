// Every small picture in the display, drawn as strokes and fills so that it
// stays clear at 16 pixels. Shape alone tells lit from unlit.
const drawings = {
  towerDark: '<path d="M8.6 21 10.4 9h3.2l1.8 12z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 2.2 14.8 5 12 7.8 9.2 5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  towerLit: '<path d="M8 21.6 10 9.4h4l2 12.2z" fill="currentColor"/><path d="M12 1.4 15.6 5 12 8.6 8.4 5z" fill="currentColor"/><path d="M5.6 5H2.4M21.6 5h-3.2M7.4 9.4 5.2 11.6M16.6 9.4l2.2 2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  coreDark: '<circle cx="12" cy="12" r="6.4" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3.4 3.3"/>',
  core: '<circle cx="12" cy="12" r="5.4" fill="currentColor"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M19.1 4.9l-1.9 1.9M6.8 17.2l-1.9 1.9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  shard: '<path d="M13.6 2 18 9.4 11 22 6.4 13.4z" fill="currentColor"/><path d="M13.6 2 11.8 12 11 22M11.8 12 18 9.4M11.8 12l-5.4 1.4" fill="none" stroke="#172a32" stroke-opacity=".45" stroke-width="1.1"/>',
  walk: '<circle cx="13" cy="4.2" r="2.3" fill="currentColor"/><path d="M12.6 8 11 13.6l3.4 3L15 22M11 13.6 7.4 21.4M12.6 8l-4 2.4-1 3.4M12.6 8l3 3.2 3 .6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  glide: '<path d="M1.6 10.4C6 4.4 18 4.4 22.4 10.4 18.6 9.4 15.4 10 12 12 8.6 10 5.4 9.4 1.6 10.4z" fill="currentColor"/><path d="M7.4 10.2 12 18.6l4.6-8.4M12 18.4V22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>',
  stream: '<path d="M2 9h11.6a3 3 0 1 0-2.8-4M2 13.4h16.4a3 3 0 1 1-2.8 4M2 17.8h8.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
  swim: '<path d="M2 16.4c2.4-2 4.4-2 6.6 0s4.4 2 6.6 0 4.4-2 6.8 0M2 20.8c2.4-2 4.4-2 6.6 0s4.4 2 6.6 0 4.4-2 6.8 0M6.4 13l5-4.6-2.8-2.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.4" cy="9.4" r="2.3" fill="currentColor"/>',
  ride: '<path d="M1.8 14.6h13l7.4-3.4-3 6.4H5.4z" fill="currentColor"/><path d="M9.4 14V4.4c4 1.2 5.6 4.4 5.2 8.2M5 21h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  sound: '<path d="M3 9.4h3.8L12 5v14l-5.2-4.4H3z" fill="currentColor"/><path d="M15.4 9a4.4 4.4 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  silent: '<path d="M3 9.4h3.8L12 5v14l-5.2-4.4H3z" fill="currentColor"/><path d="m15.6 9.4 5.2 5.2M20.8 9.4l-5.2 5.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  gate: '<path d="M4 22V4M20 22V4M2 5.5h20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M7 7h3.4v7L8.7 12 7 14zM13.6 7H17v7l-1.7-2-1.7 2z" fill="currentColor"/>',
  tide: '<path d="M12 2 21.5 13 12 9.8 2.5 13z" fill="currentColor"/><path d="M12 22v-8.5M8.6 16.6 12 13.2l3.4 3.4M6 22v-4M18 22v-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  wisp: '<circle cx="16.5" cy="7.5" r="4.7" fill="currentColor"/><path d="M12.5 11.5C9 15 8.5 11.5 5.5 15S4 21 2.5 21.5M15 14c-2 3-3.5 2-5 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  wonder: '<path d="M12 1.5c1 6 3.5 8.7 9.5 10.5-6 1.8-8.5 4.5-9.5 10.5-1-6-3.5-8.7-9.5-10.5C8.5 10.2 11 7.5 12 1.5z" fill="currentColor"/>',
};

export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${drawings[name]}</svg>`;
