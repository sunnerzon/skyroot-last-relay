/** Metres as every part of the display tells them: in tens beyond 100, so that no two of them disagree. */
export const readable = (metres) => (metres > 100 ? Math.round(metres / 10) * 10 : Math.round(metres));

/** Words for how far a place is and which way, like "640 m northwest"; nothing once you are there. */
export const createWhereabouts = ({ whereabouts, headings }) => (target, position) => {
  if (!target) return '';
  const away = Math.hypot(target.x - position.x, target.z - position.z);
  const turn = Math.atan2(target.x - position.x, position.z - target.z) / (Math.PI / 4);
  return away < 12 ? '' : whereabouts(readable(away), headings[(Math.round(turn) + 8) % 8]);
};
