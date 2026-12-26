// The small pictures of the pages, drawn as strokes and fills so that they
// stay clear at 16 pixels.
const drawings = {
  way: '<path d="M12 2 20 21 12 16.4 4 21z" fill="currentColor"/>',
  goal: '<path d="M12 1.5 20.6 12 12 22.5 3.4 12z" fill="currentColor"/>',
  sound: '<path d="M3 9.4h3.8L12 5v14l-5.2-4.4H3z" fill="currentColor"/><path d="M15.4 9a4.4 4.4 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  silent: '<path d="M3 9.4h3.8L12 5v14l-5.2-4.4H3z" fill="currentColor"/><path d="m15.6 9.4 5.2 5.2M20.8 9.4l-5.2 5.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${drawings[name]}</svg>`;
