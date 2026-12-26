// The ring of winds: three pairs of roads through the air, each opened by one
// relay. Both roads of a pair lead to the same place. The steady one goes the
// long way round, high up, and steers for you; the quick one cuts across low,
// winds between the hills and lets go of anyone who does not turn with it.
//
// `from` and `to` name updrafts; `via` are [x, z] the road bends through.
// The Great Vane of Kitewick turns all six round, `to` becoming `from`.
export const windRoads = {
  kinds: {
    steady: { radius: 17, speed: 36, clearance: 50, guide: 1, rings: 5, color: '#8fe2ff' },
    quick: { radius: 13, speed: 43, clearance: 27, guide: 0, rings: 7, color: '#ff6c48' },
  },
  mouth: 58, // metres from the middle of an updraft to where its roads begin
  below: 13, // metres a mouth lies under the top of that updraft
  ring: 9.5, // how near the middle a ring must be passed
  patience: 1.4, // seconds out of the wind before a flight is over
  roads: [
    { id: 'highShore', name: 'The High Shore', kind: 'steady', opensWith: 'relayWest', from: 'west', to: 'north', via: [[-650, -150], [-560, -400], [-360, -580], [-120, -690]] },
    { id: 'pineCut', name: 'The Pine Cut', kind: 'quick', opensWith: 'relayWest', from: 'west', to: 'north', via: [[-408, -26], [-355, -241], [-150, -322], [-87, -530]] },
    { id: 'snowSide', name: 'The Snowside', kind: 'steady', opensWith: 'relayNorth', from: 'north', to: 'east', via: [[300, -750], [560, -630], [750, -400], [770, -170]] },
    { id: 'redStair', name: 'The Red Stair', kind: 'quick', opensWith: 'relayNorth', from: 'north', to: 'east', via: [[250, -576], [292, -400], [412, -270], [492, -126]] },
    { id: 'goldenBow', name: 'The Golden Bow', kind: 'steady', opensWith: 'relayEast', from: 'east', to: 'kite', via: [[710, 190], [660, 420], [460, 570], [270, 540]] },
    { id: 'riverReach', name: 'The River Reach', kind: 'quick', opensWith: 'relayEast', from: 'east', to: 'kite', via: [[512, 122], [368, 196], [272, 318]] },
  ],
};
