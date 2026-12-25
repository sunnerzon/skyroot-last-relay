// Colours that are not tied to one region: the sky through the day, water,
// roads, the traveller, the vehicle and the map.

// Hours are 0..24. Values between two keys are blended.
export const dayKeys = [
  { hour: 0, zenith: '#101d46', horizon: '#3a4f86', glow: '#5a6ba8', sun: '#9fbcff', sunPower: 0.95, sky: '#6280c8', earth: '#2f3a5c', ambient: 1.35, haze: 0.8, stars: 1 },
  { hour: 4.6, zenith: '#1b2a60', horizon: '#6a6aa6', glow: '#a67eb0', sun: '#b3c0f8', sunPower: 0.8, sky: '#6d80c4', earth: '#363c5a', ambient: 1.3, haze: 1, stars: 0.75 },
  { hour: 6.2, zenith: '#4a63ae', horizon: '#f6b7a0', glow: '#ff9a72', sun: '#ffb88a', sunPower: 2.2, sky: '#a9b0e0', earth: '#7d665e', ambient: 1.3, haze: 1.3, stars: 0.1 },
  { hour: 8.5, zenith: '#3f78c4', horizon: '#d9dcec', glow: '#ffe0b8', sun: '#ffe2b4', sunPower: 3.1, sky: '#a3c2f4', earth: '#948a6c', ambient: 1.08, haze: 1, stars: 0 },
  { hour: 13, zenith: '#3a78c8', horizon: '#cfe0f0', glow: '#fff0d4', sun: '#fff0d6', sunPower: 3.8, sky: '#a4c8fa', earth: '#9a9070', ambient: 1.08, haze: 0.9, stars: 0 },
  { hour: 16, zenith: '#3673cc', horizon: '#e8dcdc', glow: '#ffe0b4', sun: '#ffe6bc', sunPower: 4.3, sky: '#a9c0f2', earth: '#a8926e', ambient: 1.08, haze: 1, stars: 0 },
  { hour: 17.2, zenith: '#3a66c0', horizon: '#f4cdb8', glow: '#ffc890', sun: '#ffdeb0', sunPower: 4.5, sky: '#a8b8ee', earth: '#a88a6a', ambient: 1.1, haze: 1.1, stars: 0.02 },
  { hour: 18.4, zenith: '#4158a4', horizon: '#f5a68c', glow: '#ff8450', sun: '#ff9f66', sunPower: 2.5, sky: '#9c94d2', earth: '#785a5c', ambient: 1.2, haze: 1.25, stars: 0.12 },
  { hour: 20, zenith: '#202f70', horizon: '#8a6ba2', glow: '#c0749a', sun: '#aebcf8', sunPower: 0.9, sky: '#7084cc', earth: '#3c3f62', ambient: 1.3, haze: 1, stars: 0.7 },
  { hour: 24, zenith: '#101d46', horizon: '#3a4f86', glow: '#5a6ba8', sun: '#9fbcff', sunPower: 0.95, sky: '#6280c8', earth: '#2f3a5c', ambient: 1.35, haze: 0.8, stars: 1 },
];

export const waterColors = { shallow: '#5fd0bf', deep: '#1a6a90', foam: '#fbf3e6' };

export const roadColors = { surface: '#ffe9bf', edge: '#c89c68', bridge: '#dcc3a0', bridgeRail: '#cbab84' };

export const travellerColors = {
  helmet: '#f1e6d2', visor: '#16333f', signal: '#49e4d6', cape: '#d9481f', capeDark: '#a23f26', capeMark: '#f1dcb8',
  coat: '#e2cfae', trousers: '#96795e', boots: '#85532f', leather: '#8a5a3a', bedroll: '#4e8a8c',
  glider: '#fff3d8', gliderTrim: '#e2502a', gliderEdge: '#1b3350',
};

export const vehicleColors = { hull: '#2f9aa0', deck: '#c79a6a', trim: '#e9d7b4', dark: '#1d3e64', copper: '#b96649', glow: '#49e4d6', sail: '#f3e6cb' };

export const mapColors = {
  paper: '#f0e2c4', ink: '#3b3a4a', road: '#fff4d8', roadEdge: '#8a6a4a',
  shallow: '#74b4d0', deep: '#427d9f', unknown: '#d9c9a8', player: '#49e4d6', waypoint: '#e2482f',
  goal: '#ffc867', plate: '#12262e',
};
