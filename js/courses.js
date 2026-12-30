// Course data. Distances in metres. Path points are [right, forward, height].
//   fb: fairway bunkers [distance along hole, offset right, radius along, radius across, depth]
//   gb: greenside bunkers [angle round the green (0 = front, 90 = right), radius, radius, depth]
//   gs: green shape. alt: extra fairway [distance, offset, radius along, across, raised by].
//   marks: landmarks [kind, distance, offset, size (length for walls), turn]
//   coasts: sea on one side. cuts: gorges and sea inlets. streams: burns and lava. ponds: lakes.
const COURSES = [
{
  id: 'links', name: 'Gull Head', sub: 'Seaside links',
  blurb: 'Pot bunkers, gorse and a wind that never quite makes up its mind.',
  sea: 0, seaKind: 'water', deep: 13, amp: 5.5, scale: 34, duney: true, rho: 1, roll: .85, title: 5,
  sand: 'Pot bunker', deepName: 'Fescue', bushName: 'Gorse',
  weather: { calm: ['clear', 'breeze', 'overcast'], mixed: ['breeze', 'overcast', 'rain', 'fog', 'gale', 'clear'], wild: ['gale', 'storm', 'fog', 'rain', 'gale', 'storm'] },
  look: {
    top: 0x3f79b8, hor: 0xe6dcc4, sun: 0xffe2b0, sunDir: [-.62, .42, -.5], sunI: 3.4, amb: 0xb9d2ea, gnd: 0x6f7050, ambI: 1.5,
    rough: [0x6f8038, 0x8f9446], deep: [0xb39a52, 0xcdb468], fair: [0x6fa03c, 0x86b548], green: [0x7fc04c, 0x92cf58],
    sandC: 0xe6d3a0, rock: [0x5b5a52, 0x8a8574], beach: 0xd9c793, shallow: 0x2f8f96, abyss: 0x0c3c57, water: 0x1d5f7d, tuft: [0x8d8440, 0xdcc678]
  },
  holes: [
    { name: 'Harbour Road', note: 'The burn guards a false front. Two extra yards beats two short.',
      gs: 'front', marks: [['wall', 120, -34, 120], ['boat', 150, 46, 1, 40], ['boat', 162, 50, .9, -20], ['sheep', 255, -38]],
      par: 4, pts: [[0, 0, 10], [6, 120, 8], [-8, 240, 8], [0, 345, 9]], w: 19, green: [15, 12, 20], coasts: [{ off: 66, side: 1 }], streams: [{ s: 306, w: 5, ang: 8 }], fb: [[196, -19, 5, 4], [228, 18, 6, 4], [240, 12, 4, 4]], gb: [[85, 5, 4], [215, 5, 4]] },
    { name: 'The Kettle', note: 'Five pots around a bowl. Find the green and it gathers the ball in.',
      gs: 'bowl', marks: [['sheep', 92, 36], ['wall', 40, 26, 70]],
      par: 3, pts: [[0, 0, 15], [0, 75, 9], [4, 148, 11]], w: 14, green: [12, 11, 0], coasts: [{ off: 42, side: -1 }], gb: [[-35, 4, 4, 1.7], [25, 4, 3.5, 1.7], [80, 4, 3.5, 1.7], [-95, 4, 4, 1.7], [160, 4, 3, 1.4]] },
    { name: 'Wrecker’s Cape', note: 'Bite off as much bay as you dare. The green runs away to the back right.',
      gs: 'redan', marks: [['castle', 372, -26, 1], ['wall', 210, 42, 90]],
      par: 4, pts: [[0, 0, 13], [30, 110, 9], [12, 225, 9], [-70, 328, 11]], w: 18, fs: 92, green: [14, 11, -35], coasts: [{ side: -1, pts: [[-30, -500], [-22, -20], [-18, 14], [14, 32], [20, 70], [4, 130], [-14, 190], [-62, 262], [-150, 292], [-700, 320]] }], fb: [[190, 20, 6, 5], [235, 21, 5, 5]], gb: [[60, 5, 4], [200, 6, 4]] },
    { name: 'Long Dunes', note: 'A high shelf left of the second landing shortens the way in. Check which tier the flag is on.',
      gs: 'tier', alt: [[318, -40, 26, 9, 3]], marks: [['wall', 150, 34, 100], ['sheep', 430, 30], ['castle', 250, 62, .8]],
      par: 5, pts: [[0, 0, 9], [-15, 130, 8], [25, 280, 11], [10, 400, 9], [-20, 482, 12]], w: 17, green: [15, 11, 30], coasts: [{ off: 92, side: -1 }], fb: [[205, 15, 5, 4], [222, -17, 5, 4], [322, 14, 5, 4], [338, -13, 4, 4], [395, 3, 4, 3.5]], gb: [[-60, 5, 4], [70, 5, 4]] },
    { name: 'The Postbox', note: 'Post it over the inlet. The crowned green sheds anything timid.',
      gs: 'crown', marks: [['postbox', 133, -7, 1.1, 180], ['sheep', 100, -30]],
      par: 3, pts: [[0, 0, 22], [0, 60, 14], [0, 116, 12]], w: 12, green: [10, 9, 0], cuts: [{ s: 57, w: 50, ang: 6, floor: -5, wall: 9 }], coasts: [{ off: 34, side: 1 }], gb: [[-90, 4, 3], [150, 4, 3]] },
    { name: 'Lighthouse', note: 'Sea all the way up the right. The bunkers left are the price of safety.',
      gs: 'saddle', marks: [['wall', 170, -33, 130], ['boat', 300, 60, 1, 70]],
      par: 4, pts: [[0, 0, 12], [10, 130, 8], [-10, 270, 10], [20, 398, 14]], w: 17, green: [16, 12, 15], coasts: [{ off: 43, side: 1 }], fb: [[214, -17, 6, 4], [232, 16, 5, 4], [330, -12, 5, 4]], gb: [[40, 5, 4], [-70, 6, 4]], lighthouse: true }
  ]
},
{
  id: 'canyon', name: 'Copper Gulch', sub: 'High desert canyon',
  blurb: 'Thin air sends it further. The bottom of the gorge is a long way down.',
  sea: -34, seaKind: 'chasm', deep: 9, amp: 4, scale: 46, rho: .93, roll: .8, title: 1,
  sand: 'Waste sand', deepName: 'Desert scrub', bushName: 'Agave',
  weather: { calm: ['clear', 'heat', 'breeze'], mixed: ['clear', 'heat', 'breeze', 'dust', 'storm', 'heat'], wild: ['dust', 'storm', 'gale', 'dust', 'heat', 'gale'] },
  look: {
    top: 0x2f6fae, hor: 0xf3cfa0, sun: 0xffd29a, sunDir: [.66, .4, -.35], sunI: 3.9, amb: 0xc5d3e6, gnd: 0xa5623c, ambI: 1.35,
    rough: [0xa9804c, 0x9c8a4c], deep: [0xc07a48, 0xb0683c], fair: [0x5f9c3a, 0x76b245], green: [0x74bd48, 0x88cd55],
    sandC: 0xeecb94, rock: [0xa8472a, 0xdf8a55], beach: 0x9a5a3a, shallow: 0x3a6f62, abyss: 0x21483f, water: 0x2f6d64, tuft: [0x8b7a3c, 0xd9c07a]
  },
  holes: [
    { name: 'Copper Gate', note: 'Drive through the stone gate. Waste sand pinches in on both sides past it.',
      gs: 'bowl', marks: [['hoodoo', 150, -36, 1.1], ['hoodoo', 156, 38, 1.25], ['hoodoo', 166, 45, .8], ['tower', 300, 40, 1]],
      par: 4, pts: [[0, 0, 12], [-10, 120, 6], [14, 240, 7], [5, 352, 9]], w: 18, green: [15, 12, 10], fb: [[178, 28, 22, 8, 1], [248, -27, 24, 8, 1]], gb: [[70, 8, 5, 1.2], [-110, 7, 5, 1.2]] },
    { name: 'The Leap', note: 'Nothing but air until the far rim, and the front edge falls back towards it.',
      gs: 'front', marks: [['arch', 212, -8, 1.3], ['hoodoo', 150, 34, .9]],
      par: 3, pts: [[0, 0, 9], [0, 80, 5], [0, 162, 6]], w: 15, green: [14, 11, 0], cuts: [{ s: 80, w: 78, ang: 8 }], gb: [[165, 8, 5, 1.2], [90, 6, 4, 1.2]] },
    { name: 'Switchback', note: 'Two gorges, one bend. Lay up short of the first or fly it to the ledge on the left.',
      gs: 'tier', alt: [[338, -38, 24, 10, 2.5]], marks: [['mine', 352, 44, 1, 20], ['windpump', 150, -38, 1], ['hoodoo', 470, 36, 1]],
      par: 5, pts: [[0, 0, 14], [0, 140, 8], [58, 262, 7], [50, 382, 6], [-14, 478, 8]], w: 18, green: [15, 12, -30], cuts: [{ s: 286, w: 40, ang: -14 }, { s: 436, w: 34, ang: 16 }], fb: [[208, -24, 16, 7, 1], [235, 23, 13, 7, 1], [378, 24, 14, 7, 1]], gb: [[-80, 7, 5, 1.2]] },
    { name: 'Mirage', note: 'You can reach this in one. The pond front right is why you might not.',
      gs: 'redan', marks: [['windpump', 278, 62, 1.1, -30], ['tower', 120, 38, .9], ['hoodoo', 250, -46, 1]],
      par: 4, pts: [[0, 0, 18], [-15, 110, 9], [-8, 210, 8], [10, 292, 8]], w: 17, green: [15, 11, 40], ponds: [{ s: 258, off: 28, a: 24, b: 14 }], fb: [[205, -22, 14, 6, 1], [168, 23, 14, 7, 1]], gb: [[-60, 7, 5, 1.2], [180, 7, 5, 1.2]] },
    { name: 'The Pulpit', note: 'A pillar of rock and a long rope bridge. Take less club: it plays well downhill.',
      gs: 'saddle', marks: [['arch', 256, 26, 1.6], ['hoodoo', 22, -24, .9]],
      par: 3, pts: [[0, 0, 36], [0, 70, 20], [0, 142, 14]], w: 10, green: [12, 11, 0], cuts: [{ ring: [59, 74] }], gb: [] },
    { name: 'Long Shadow', note: 'The gorge runs up the left, then cuts across. The upper ledge right gives the best angle.',
      gs: 'crown', alt: [[268, 40, 24, 9, 2]], marks: [['mine', 180, 56, .9, -30], ['arch', 445, -6, 1.4], ['hoodoo', 90, 34, 1]],
      par: 4, pts: [[0, 0, 18], [10, 140, 10], [-14, 280, 8], [-8, 405, 10]], w: 18, green: [16, 12, -10], cuts: [{ along: [-250, 700], off: -46, w: 40 }, { s: 326, w: 34, ang: 10 }], fb: [[215, 24, 18, 7, 1]], gb: [[90, 8, 5, 1.2], [190, 6, 4, 1.2]] }
  ]
},
{
  id: 'volcano', name: 'Cinder Isle', sub: 'Volcanic island at dusk',
  blurb: 'Lava rivers, a lagoon green and a mountain that mutters while you putt.',
  sea: 0, seaKind: 'water', deep: 11, amp: 5, scale: 40, rho: 1, roll: 1.05, title: 4,
  sand: 'Black sand', deepName: 'Jungle rough', bushName: 'Ferns',
  weather: { calm: ['clear', 'breeze', 'overcast'], mixed: ['clear', 'ash', 'rain', 'breeze', 'storm', 'ash'], wild: ['storm', 'ash', 'gale', 'storm', 'rain', 'ash'] },
  look: {
    top: 0x16344f, hor: 0xf08a50, sun: 0xff9f62, sunDir: [-.72, .32, -.6], sunI: 3.9, amb: 0xa9bdd6, gnd: 0x56664a, ambI: 2.3,
    rough: [0x2f6a3a, 0x4a8040], deep: [0x1f4a30, 0x35603a], fair: [0x4fa04a, 0x66b858], green: [0x74c860, 0x8ad86e],
    sandC: 0x4a434c, rock: [0x262329, 0x4b4348], beach: 0x4d4549, shallow: 0x1f9a98, abyss: 0x0a2f4a, water: 0x14566e, tuft: [0x1f5530, 0x6aa850]
  },
  holes: [
    { name: 'Black Sand', note: 'Lava left, surf right. The torches mark where the ground stops being ground.',
      gs: 'redan', marks: [['hut', 300, 36, 1], ['torch', 130, -29], ['torch', 170, -29], ['torch', 210, -29], ['torch', 250, -29], ['basalt', 362, -20, 1]],
      par: 4, pts: [[0, 0, 9], [5, 120, 6], [-12, 230, 7], [0, 338, 8]], w: 18, green: [15, 12, 15], coasts: [{ off: 42, side: 1, beach: true }], streams: [{ along: [70, 420], off: -40, w: 9, lava: true }], fb: [[200, 20, 9, 5, 1.1], [228, -17, 7, 5, 1.1]], gb: [[75, 6, 4], [-120, 6, 4]] },
    { name: 'Lagoon', note: 'An island in a warm lagoon. The bowl forgives you, the water doesn’t.',
      gs: 'bowl', marks: [['hut', 60, 30, 1], ['hut', 52, 38, .85], ['torch', 10, -9], ['torch', 10, 9]],
      par: 3, pts: [[0, 0, 14], [0, 66, 7], [0, 132, 6]], w: 12, green: [13, 11, 0], ponds: [{ g: true, a: 52, b: 46, island: 5 }], gb: [[100, 4, 3, .9]] },
    { name: 'The Flow', note: 'Two rivers to clear. The ledge right leaves a flatter second over the last one.',
      gs: 'tier', alt: [[232, 44, 22, 9, 2]], marks: [['basalt', 160, -36, 1.3], ['basalt', 330, 34, 1.1], ['torch', 98, 20], ['torch', 98, -20]],
      par: 4, pts: [[0, 0, 13], [20, 110, 9], [30, 220, 12], [-10, 350, 17]], w: 18, green: [14, 12, -20], streams: [{ s: 118, w: 13, ang: 20, lava: true }, { s: 284, w: 12, ang: -18, lava: true }], fb: [[205, 20, 8, 5, 1.1], [225, -19, 8, 5, 1.1]], gb: [[60, 6, 4], [-75, 6, 4]] },
    { name: 'Turtle Beach', note: 'The beach curls inside the bend. Cut the corner and it’s reachable in two.',
      gs: 'front', marks: [['hut', 215, -42, 1], ['hut', 226, -49, .9], ['hut', 400, -34, 1], ['basalt', 120, -36, 1]],
      par: 5, pts: [[0, 0, 10], [-10, 140, 7], [30, 290, 7], [110, 420, 9]], w: 17, green: [15, 12, 40], coasts: [{ side: 1, beach: true, pts: [[44, -500], [40, 40], [34, 130], [64, 230], [112, 326], [190, 392], [800, 540]] }], fb: [[212, -20, 9, 5, 1.1], [330, 17, 10, 5, 1.1], [352, -18, 8, 5, 1.1]], gb: [[80, 7, 4], [-60, 6, 4], [180, 6, 4]] },
    { name: 'The Crucible', note: 'A crowned green in a lake of lava. Land it soft or watch it roll off.',
      gs: 'crown', marks: [['torch', 12, -9], ['torch', 12, 9], ['basalt', 46, -36, 1.4], ['basalt', 38, 32, 1.1]],
      par: 3, pts: [[0, 0, 24], [0, 62, 12], [0, 140, 9]], w: 12, green: [13, 12, 0], ponds: [{ g: true, a: 60, b: 54, island: 6, lava: true }], gb: [[-100, 4, 3, .9]] },
    { name: 'Caldera', note: 'Uphill into the mountain with lava closing on both sides. Take an extra club.',
      gs: 'saddle', marks: [['basalt', 250, -60, 1.4], ['torch', 300, -19], ['torch', 300, 19], ['torch', 345, -19], ['torch', 345, 19], ['basalt', 412, -24, 1.2]],
      par: 4, pts: [[0, 0, 11], [-20, 130, 11], [0, 260, 15], [40, 385, 21]], w: 18, green: [16, 13, 20], streams: [{ along: [60, 350], off: 38, w: 9, lava: true }, { along: [150, 470], off: -40, w: 10, lava: true }, { s: 322, w: 8, ang: -12, lava: true }], fb: [[218, 19, 8, 5, 1.1]], gb: [[60, 6, 4], [-80, 6, 4]] }
  ]
}];

// rho: air density. fric: roll friction. bounce: landing liveliness. grip: sweet-spot size.
const WEATHER = {
  clear:    { name: 'Clear', wind: [1, 6], gust: .1, rho: 1, fric: 1, bounce: 1, grip: 1, grey: 0, cloud: .3, fog: .0007, note: 'No excuses.' },
  breeze:   { name: 'Breezy', wind: [8, 15], gust: .2, rho: 1, fric: 1, bounce: 1, grip: 1, grey: .05, cloud: .5, fog: .0008, note: 'Allow for the wind.' },
  overcast: { name: 'Overcast', wind: [4, 11], gust: .15, rho: 1.01, fric: 1.05, bounce: .95, grip: 1, grey: .5, cloud: .85, fog: .0013, note: 'Flat light, steady air.' },
  rain:     { name: 'Rain', wind: [6, 14], gust: .2, rho: 1.03, fric: 1.35, bounce: .65, grip: .82, grey: .75, cloud: .95, fog: .0028, rain: .6, note: 'Wet grip: smaller sweet spot. Soft ground: less roll.' },
  storm:    { name: 'Thunderstorm', wind: [17, 28], gust: .4, rho: 1.04, fric: 1.5, bounce: .55, grip: .68, grey: .95, cloud: 1, fog: .0036, rain: 1, bolt: true, note: 'Slippery grip, heavy gusts, no roll.' },
  fog:      { name: 'Sea fog', wind: [0, 5], gust: .05, rho: 1.02, fric: 1.15, bounce: .85, grip: .94, grey: .8, cloud: .9, fog: .011, note: 'You may not see it land. Trust the yardage.' },
  gale:     { name: 'Gale', wind: [22, 33], gust: .35, rho: 1, fric: .95, bounce: 1, grip: .85, grey: .3, cloud: .75, fog: .001, note: 'Keep it low. Punch shots cut through.' },
  heat:     { name: 'Heatwave', wind: [2, 8], gust: .1, rho: .9, fric: .72, bounce: 1.2, grip: .97, grey: 0, cloud: .1, fog: .0014, note: 'Ball flies further and runs forever.' },
  dust:     { name: 'Dust storm', wind: [18, 28], gust: .35, rho: 1, fric: 1, bounce: 1, grip: .84, grey: .25, cloud: .5, fog: .0062, part: [0xf0c48c, .7, 5, -.25], dust: true, note: 'Grit in the grip and half the view gone.' },
  ash:      { name: 'Ashfall', wind: [5, 13], gust: .2, rho: 1.02, fric: 1.25, bounce: .8, grip: .86, grey: .5, cloud: .9, fog: .0042, part: [0x2a2628, .9, 5, -1.1], ash: true, note: 'Ash slows the greens and dulls the strike.' }
};
