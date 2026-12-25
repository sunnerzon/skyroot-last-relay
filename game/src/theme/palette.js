// Colours that are not tied to one region: the sky through the day, water,
// roads, the traveller, the vehicle and the map.

// Hours are 0..24. Values between two keys are blended.
export const dayKeys = [
  { hour: 0, zenith: '#0c1638', horizon: '#2b3f6e', glow: '#4b5f94', sun: '#9db8ff', sunPower: 0.55, sky: '#5470b8', earth: '#27304a', ambient: 1.0, haze: 0.9, stars: 1 },
  { hour: 4.6, zenith: '#16224f', horizon: '#51588c', glow: '#8d709a', sun: '#a9b8f5', sunPower: 0.45, sky: '#5f74b4', earth: '#2d3148', ambient: 1.0, haze: 1.1, stars: 0.8 },
  { hour: 6.2, zenith: '#4668a8', horizon: '#f0b592', glow: '#ff9a62', sun: '#ffb27a', sunPower: 2.1, sky: '#9fb0dc', earth: '#7a6656', ambient: 1.25, haze: 1.35, stars: 0.1 },
  { hour: 8.5, zenith: '#3b80cc', horizon: '#cfe3ea', glow: '#ffe3b0', sun: '#ffe2b4', sunPower: 3.3, sky: '#b4d4f2', earth: '#8f8a66', ambient: 1.35, haze: 1.05, stars: 0 },
  { hour: 13, zenith: '#2f7cd0', horizon: '#c4e3f0', glow: '#fff3d4', sun: '#fff0d6', sunPower: 3.7, sky: '#b8dcfa', earth: '#98946c', ambient: 1.4, haze: 0.9, stars: 0 },
  { hour: 16.8, zenith: '#3d79c0', horizon: '#ecdcc0', glow: '#ffd08a', sun: '#ffd69a', sunPower: 3.4, sky: '#b6cdea', earth: '#94805e', ambient: 1.3, haze: 1.05, stars: 0 },
  { hour: 18.6, zenith: '#465c9e', horizon: '#f7a878', glow: '#ff7d4a', sun: '#ff9c62', sunPower: 2.4, sky: '#a99fcf', earth: '#7a5a54', ambient: 1.2, haze: 1.3, stars: 0.05 },
  { hour: 20.2, zenith: '#1d2a5e', horizon: '#7a5f8f', glow: '#b2688a', sun: '#a9b4f2', sunPower: 0.5, sky: '#6474b6', earth: '#33334e', ambient: 1.0, haze: 1.15, stars: 0.7 },
  { hour: 24, zenith: '#0c1638', horizon: '#2b3f6e', glow: '#4b5f94', sun: '#9db8ff', sunPower: 0.55, sky: '#5470b8', earth: '#27304a', ambient: 1.0, haze: 0.9, stars: 1 },
];

export const waterColors = { shallow: '#5fc9c0', deep: '#1c5f8f', foam: '#f6fbf4' };

export const roadColors = { surface: '#d9bf8c', edge: '#a88f62', bridge: '#8a6547', bridgeRail: '#6b4c37' };

export const travellerColors = {
  coat: '#c8493a', coatDark: '#8f3230', trousers: '#3c4766', boots: '#4a3428',
  skin: '#e9b48c', hair: '#3a2a2a', scarf: '#ffd05c', pack: '#7d5a3c', glider: '#ffd05c', gliderTrim: '#c8493a',
};

export const vehicleColors = { hull: '#f1e6cf', trim: '#c8493a', dark: '#3c4766', glow: '#7fe8ff', sail: '#ffd05c' };

export const mapColors = {
  paper: '#efe3c6', ink: '#463a2e', road: '#fff2cf', roadEdge: '#7a6244',
  shallow: '#8fcfc8', deep: '#3f86a8', unknown: '#d9cba8', player: '#c8493a', waypoint: '#e2482f',
};
