// Starlight Surveyor: tuning and the bodies of the AUR-7 system.
// Every number here is a design choice, not a copy: the map is one open
// star chart, six survey targets and one mothership to come home to.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STEP = 1 / 60;

// Ship handling: gentle thrust, soft drag, a top speed that keeps the map
// crossable in about twenty seconds but still lets you overshoot a planet.
export const SHIP = {
  radius: 14,
  thrust: 300,
  drag: 0.55,
  maxSpeed: 340,
  turnRate: 5.2,
  fuelBurn: 1.5,
  hull: 100,
  fuel: 100,
};

// Docking: drift in slow and close, hold still, and the survey runs itself.
export const DOCK = {
  range: 30,
  maxSpeed: 46,
  harvestSeconds: 2.5,
};

// Asteroids: one drifting belt plus a few loners, all placed by seed.
export const ASTEROIDS = { count: 26, minRadius: 10, maxRadius: 26, maxSpeed: 26, damage: 12 };

// The mission: survey all six targets, then come home to the Aurora.
export const MISSION = { targets: 6, timeBonus: 600 };

// One body per survey target, plus the mothership you launch from and
// must return to. `kind` is what the body gives you when surveyed.
export const BODIES = [
  { id: 'aurora', name: 'Aurora', sub: 'Mothership', x: 300, y: 900, radius: 62, kind: 'home', color: '#e8d27a', ring: false },
  { id: 'ember', name: 'Ember', sub: 'Lava world', x: 1500, y: 350, radius: 64, kind: 'fuel', color: '#ff6a3d', ring: false },
  { id: 'verdant', name: 'Verdant', sub: 'Jungle world', x: 2100, y: 800, radius: 72, kind: 'bio', color: '#4ecb5d', ring: false },
  { id: 'azure', name: 'Azure', sub: 'Ocean world', x: 900, y: 300, radius: 58, kind: 'water', color: '#3fa9f5', ring: true },
  { id: 'rust', name: 'Rust', sub: 'Desert world', x: 1900, y: 1450, radius: 66, kind: 'mineral', color: '#d98a4b', ring: false },
  { id: 'frost', name: 'Frost', sub: 'Ice world', x: 600, y: 1450, radius: 54, kind: 'crystal', color: '#bfe8ff', ring: false },
  { id: 'haven', name: 'Haven Station', sub: 'Orbital station', x: 2350, y: 300, radius: 48, kind: 'station', color: '#c9a7ff', ring: true },
];

// What each survey yields: fuel tops the tank, the rest bank resources.
export const YIELDS = {
  fuel: { fuel: 100, minerals: 0, note: 'Fuel tanks full' },
  water: { fuel: 100, minerals: 0, note: 'Ice cracked for fuel' },
  bio: { fuel: 0, minerals: 20, note: 'Bio-samples secured' },
  mineral: { fuel: 0, minerals: 45, note: 'Ore veins mapped' },
  crystal: { fuel: 0, minerals: 30, note: 'Crystal lattice sampled' },
  station: { fuel: 100, minerals: 0, note: 'Refuelled and repaired' },
};

// Discovery log lines, written as the surveyor would write them.
export const DISCOVERIES = {
  ember: 'Ember: rivers of molten rock, fuel-rich vents everywhere.',
  verdant: 'Verdant: canopy hums with life; bio-signatures off the chart.',
  azure: 'Azure: one endless ocean, ice shelves thick enough to mine.',
  rust: 'Rust: dunes hide ore veins the scanners had missed.',
  frost: 'Frost: crystal fields sing in the cold. Samples secured.',
  haven: 'Haven Station: crew restocked the tanks and patched the hull.',
};

// Palette for the HUD and the log, kept in one place so the screens agree.
export const COLORS = {
  ink: '#dfe9ff',
  dim: '#8fa3c8',
  gold: '#ffd76a',
  good: '#7fe08a',
  bad: '#ff7a6e',
  panel: 'rgba(8, 14, 30, 0.78)',
  line: 'rgba(140, 170, 220, 0.35)',
};
