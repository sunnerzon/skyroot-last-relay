/** Metres as every part of the display tells them: in tens beyond 100, so that no two of them disagree. */
export const readable = (metres) => (metres > 100 ? Math.round(metres / 10) * 10 : Math.round(metres));
