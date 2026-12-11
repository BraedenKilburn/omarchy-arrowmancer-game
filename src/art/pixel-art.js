'use strict';
// Every sprite, drawn as rows of characters. '.' is clear; the other characters are the colours in
// art/colors.js: k outline, a/A robe, s skin, w bone/beard, g/G green, r/R red, y yellow, o orange,
// m/M magenta, c cyan, n brown, d/D steel, e eyes, W white. X stands for a colour chosen later.

// Sprite name → its animation frames.
const ART = (() => {
  const goblinBody = [
    '..k.......k...',
    '.kgk.....kgk..',
    '.kggkkkkkggk..',
    '..kgggggggk...',
    '..kgegggegk...',
    '..kgggggggk...',
    '..kgkwkwkgk...',
    '...kgggggk....',
    '..knnnnnnnk...',
    '.kgknnnnnkgk..',
    '..knnnnnnnk...',
  ];
  const skeletonBody = [
    '...kkkkk....',
    '..kwwwwwk...',
    '..kwkwkwk...',
    '..kwwwwwk...',
    '...kwkwk....',
    '....kkk.....',
    '..kkkwkkk...',
    '.kwkwwwkwk..',
    '.kwkkwkkwk..',
    '.kwkwwwkwk..',
    '.kk.kwk.kk..',
    '...kwwwk....',
  ];
  const orcBody = [
    '......kkkkkk......',
    '.....kGGGGGGk.....',
    '....kGggggggGk....',
    '....kgrggggrgk....',
    '....kggggggggk....',
    '....kgwggggwgk....',
    '.....kkggggkk.....',
    '.kkk..kkkkkk..kk..',
    'knnnk.kddddk.kggk.',
    'knnnnkddddddkggggk',
    '.knnkddddddddkggk.',
    '..kgkddddddddkgk..',
    '..kggkddddddkggk..',
    '...kkkddddddkkk...',
    '....knnnnnnnnk....',
    '....kddddddddk....',
  ];
  const shamanBody = [
    '.kk...........',
    'kyyk...kkk....',
    'kyyk..kMMMk...',
    '.kk..kMMMMMk..',
    '.kn.kMMMMMMMk.',
    '.kn.kwwwwwwwk.',
    '.kn.kwkwwwkwk.',
    '.kn.kwwwwwwwk.',
    '.kn..kwkwkwk..',
    '.knk.kgggggk..',
    '.kngkmmmmmmmk.',
    '.kn.kmmmmmmmk.',
    '.kn.kmmyyymmk.',
    '.kn.kmmmmmmmk.',
    '.kn.kmmmmmmmk.',
    '.kn.kMMMMMMMk.',
  ];
  const dragonA = [
    '........................kk..............',
    '......................kkrrk.............',
    '....................kkrrrrk.............',
    '..................kkrrRrrrk.............',
    '................kkrrRRrrrrk.............',
    '..............kkrrRRRrrrrk..............',
    '....kk.kk....krrRRRRrrrrrk..............',
    '...krrkrrk..krRRRRRrrrrrk...............',
    '...krrrrrrk.kRRkkkRRrrrk................',
    '..krrrrrrrrkkk....kRrrk.................',
    '..krrkerrrrrk......kkk..................',
    '.krrrrrrrrrrrk..........................',
    'kwkrrrrrrrrrrrkkkkkkkkkk................',
    'kkwkwrrrrrrrrrrrrrrrrrrrkk..............',
    '.kk.kkrrrrrrrrrrrrrrrrrrrrk.............',
    '......kryyyyyrrrrrrrrrrrrrrk............',
    '......kyyyyyyyrrrrrrrrrrrrrrk...........',
    '.......kyyyyyyyrrrrrrrrrrrrrrkk.........',
    '........kyyyyyyyrrrrrrrrrrrrrrrkkk......',
    '.........kkyyyykkkkkkrrrrrkkkrrrrrkk....',
    '..........krrrk....krrrrk...kkkrrrrkk...',
    '..........krrk.....krrrk.......kkrrrrk..',
    '.........kwkwk.....kwkwk.........krrrrk.',
    '..................................krrrk.',
    '................................kkrrk...',
    '...............................kRRkk....',
  ];
  // Wings down: the wing (rows 0-10, right of the head) drops four rows.
  const dragonB = (() => {
    const g = dragonA.map(r => [...r]);
    const wing = [];
    for (let y = 0; y <= 10; y++) for (let x = 12; x < 40; x++) if (g[y][x] !== '.') { wing.push([x, y, g[y][x]]); g[y][x] = '.'; }
    for (const [x, y, c] of wing) g[y + 4][x] = c;
    return g.map(r => r.join(''));
  })();
  const fireballA = [
    '...kkkk...',
    '..kooook..',
    '.koyyyyok.',
    'koyyWWyyok',
    'koyWWWWyok',
    'koyyWWyyok',
    '.koyyyyok.',
    '..kooook..',
    '...kkkk...',
  ];
  const wizardLeft = [
    '........kk......', '.......kaak.....', '......kaaak.....', '......kaayak....', '.....kaaaaak....',
    '.....kaaaaaak...', '....kaaaaaaaak..', '..kkkkkkkkkkkkk.', '....ksssssssk...', '....ksksssksk...',
    '....kwssssswk...', '....kwwwwwwwk...', '...kAwwwwwwwAk..', '..kaAkwwwwwkAaak', '..kaaAkwwwkAaak.',
    '..kaaaAkwkAaaak.', '..kaaaaAkAaaaak.', '..kaaaaayaaaaak.', '..kaaaaaaaaaaak.', '..kAaaaaaaaaaAk.',
    '.kAAaaaaaaaaaAAk', '.kkkkkkkkkkkkkkk', '...knnk...knnk..', '...kkkk...kkkk..',
  ];
  const wizardStaff = [
    '.....', '.....', '.....', '.kkk.', 'kcWck', 'kccck', '.kkk.', '.knk.', '.knk.', '.knk.', '.knk.', '.knk.',
    '.knk.', 'sknk.', '.knk.', '.knk.', '.knk.', '.knk.', '.knk.', '.knk.', '.knk.', '.knk.', '.knk.', '.kkk.',
  ];
  const wizardA = wizardLeft.map((r, i) => r + wizardStaff[i] + '.');
  const heartFull = ['.kk...kk.', 'krrk.krrk', 'krWrkrrrk', 'krrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....'];

  // Orc armour: each piece is one extra hit, and it flies off when a spell lands, so you can see what's left.
  const SHIELD = ['.kkkkk.', 'kdWdddk', 'kdnnnDk', 'kdnynDk', 'kdyyyDk', 'kdnynDk', 'kdnnnDk', '.kDDDk.', '..kkk..'];
  const HELM = ['....kkkkkkkkkk....', '...kdWddddddddk...', '...kDDDDDDDDDDk...'];
  const overlay = (rows, patch, x, y) => rows.map((row, i) => {
    const p = patch[i - y];
    return p === undefined ? row : [...row].map((ch, j) => (j >= x && p[j - x] && p[j - x] !== '.') ? p[j - x] : ch).join('');
  });

  const art = {
    wizard: [wizardA, wizardA.map(r => r.replace(/c/g, 'y'))],
    goblin: [
      [...goblinBody, '...kgk.kgk....', '...kGk.kGk....', '..kkk..kkk....'],
      [...goblinBody, '..kgk...kgk...', '..kGk...kGk...', '.kkk.....kkk..'],
    ],
    bat: [
      ['kk..........kk', 'kmk..k..k..kmk', 'kmmk.kmmk.kmmk', 'kmmmkmmmmkmmmk', '.kmmmmeemmmmk.', '..kkkmmmmkkk..', '.....kmmk.....', '......kk......'],
      ['..............', '.....k..k.....', '.....kmmk.....', '..kkkmmmmkkk..', '.kmmmmeemmmmk.', 'kmmmkmmmmkmmmk', 'kmmk.kmmk.kmmk', 'kk....kk....kk'],
    ],
    skeleton: [
      [...skeletonBody, '...kwkwk....', '...kwkwk....', '..kwk.kwk...', '..kkk.kkk...'],
      [...skeletonBody, '...kwkwk....', '..kwk..kwk..', '..kwk..kwk..', '.kkk....kkk.'],
    ],
    orc: [
      [...orcBody, '....kGGk..kGGk....', '....kGGk..kGGk....', '...kkkkk..kkkkk...'],
      [...orcBody, '...kGGk....kGGk...', '...kGGk....kGGk...', '..kkkkk....kkkkk..'],
    ],
    shaman: [
      [...shamanBody, '.kn..kgk.kgk..', '.kk..kkk.kkk..'],
      [...shamanBody, '.kn.kgk...kgk.', '.kk.kkk...kkk.'],
    ],
    dragon: [dragonA, dragonB],
    fireball: [fireballA, fireballA.map(r => r.replace(/o/g, 'r'))],
    shieldPiece: [SHIELD],
    helmPiece: [HELM.map(row => row.slice(3, 15))],
    heart: [heartFull, heartFull.map(r => r.replace(/[rW]/g, 'D'))],
  };
  art.orcShield = art.orc.map(f => overlay(f, SHIELD, 0, 7));
  art.orcArmored = art.orcShield.map(f => overlay(f, HELM, 0, 0));
  return art;
})();

// Small shapes that aren't creatures.
const SHAPES = {
  upArrow: ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'],
  caret: ['kkkkkkkkkkk', 'kWWWWWWWWWk', '.kWWWWWWWk.', '..kWWWWWk..', '...kWWWk...', '....kWk....'],
  // A four-pointed star with a white core; bolts twinkle between the two.
  star: [
    ['....X.....', '....X.....', '...XWX....', '..XWWWX...', 'XXWWWWWXX.', '..XWWWX...', '...XWX....', '....X.....', '....X.....', '..........'],
    ['..........', '.X.....X..', '..X.X.X...', '...XWX....', '..XWWWX...', '...XWX....', '..X.X.X...', '.X.....X..', '..........', '..........'],
  ],
};

// Relic icons, by the relic's id in game/config.js. All 16 × 16.
const RELIC_ART = {
  ember: [
    '......kk........',
    '.....kokk.......',
    '.....kook.k.....',
    '....krooorkk....',
    '....kroyyork....',
    '....kryWWyrk....',
    '.....kryyrk.....',
    '...kkknyynkkk...',
    '..kyyynnnnyyyk..',
    '.kyyWkkkkkkyyYk.',
    '.kyWk......kyYk.',
    '.kyyk......kyYk.',
    '.kyyyk....kyyYk.',
    '..kyyyykkyyyYk..',
    '...kYYyyyyYYk...',
    '....kkkkkkkk....',
  ],
  frost: [
    '.......kk.......',
    '....k.kWWk.k....',
    '...kckkcckkck...',
    '....kckcckck....',
    '.kk..kcccck..kk.',
    'kWckk.kcck.kkcWk',
    '.kcccckWWkcccck.',
    '..kkcckWWkcckk..',
    '..kkcckWWkcckk..',
    '.kcccckWWkcccck.',
    'kWckk.kcck.kkcWk',
    '.kk..kcccck..kk.',
    '....kckcckck....',
    '...kckkcckkck...',
    '....k.kWWk.k....',
    '.......kk.......',
  ],
  rod: [
    '......kkkkkkk...',
    '.....kWyyyyk....',
    '.....kWyyyk.....',
    '....kWyyyk......',
    '....kWyyk.......',
    '...kWyyyk.......',
    '...kWyyyykkk....',
    '..kWyyyyyyYk....',
    '..kkkkyyyYk.....',
    '.....kyyYk......',
    '....kyyYk.......',
    '....kyYk........',
    '...kyYk.........',
    '...kYk..........',
    '..kYk...........',
    '..kk............',
  ],
  sigil: [
    '..kkkkkkkkkkkk..',
    '..kyWyyyyyyyYk..',
    '..kkkkkkkkkkkk..',
    '...kdW....adk...',
    '...kdWaaaaadk...',
    '...kkWaaaadkk...',
    '....kkWaadkk....',
    '.....kkaakk.....',
    '.....kkaakk.....',
    '....kkW.adkk....',
    '...kkW.a..dkk...',
    '...kdW.aa.adk...',
    '...kdaaaaaadk...',
    '..kkkkkkkkkkkk..',
    '..kyWyyyyyyyYk..',
    '..kkkkkkkkkkkk..',
  ],
  well: [
    '......kkkk......',
    '....kkrrrrkk....',
    '..kkrrrrrrRRkk..',
    '.krrrrrrrrRRRRk.',
    '.kkkkkkkkkkkkkk.',
    '...knk....knk...',
    '...knk.mm.knk...',
    '...knkmWWmknk...',
    '..kkkkkkkkkkkk..',
    '.kmmWWmmmmmmMMk.',
    '.kkkkkkkkkkkkkk.',
    '.kddkdddkdddkDk.',
    '.kkkkkkkkkkkkkk.',
    '.kdkdddkdddkDDk.',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],
  nova: [
    '...kkk....kkk...',
    '..kmmmk..kmmmk..',
    '.kmWWmmkkmmmmMk.',
    'kmWmmmmmmmmmmMMk',
    'kmWmmWmmmmWmmMMk',
    'kmmmmmWmmWmmmMMk',
    'kmmmmmmWWmmmmMMk',
    'kmmmWWWWWWWWmMMk',
    '.kmmmmmWWmmmMMk.',
    '.kmmmmWmmWmmMMk.',
    '..kmmWmmmmWMMk..',
    '...kmmmmmmMMk...',
    '....kmmmmMMk....',
    '.....kmmMMk.....',
    '......kmMk......',
    '.......kk.......',
  ],
  ward: [
    '.....kkkkkk.....',
    '...kkddddDDkk...',
    '..kdddddddDDDk..',
    '..kdddkcckdDDk..',
    '.kddkkcWWckkDDk.',
    '.kdkcckkkkcckDk.',
    '.kdkck.cc.kckDk.',
    '.kdkWkcWWckWkDk.',
    '.kdkck.cc.kckDk.',
    '.kdkcckkkkcckDk.',
    '.kddkkcWWckkDDk.',
    '.kdddkkcckkDDDk.',
    '.kddddkkkkDDDDk.',
    '.kdddddddDDDDDk.',
    'kkkgkkkkkkkkgkkk',
    'kgGgGgkgGgGkGgGk',
  ],
  heart: [
    '....kyk..kyk....',
    '.....kyk.kyk....',
    '......kykyk.....',
    '.......kyk......',
    '..kkkkkyWykkkk..',
    '.kyyyyykyyyyyYk.',
    'kyyrrrykyrrrYYYk',
    'kyrWWrryyrrrrRYk',
    'kyrWrrrrrrrrRRYk',
    'kyrrrrrrrrrrRRYk',
    '.kyrrrrrrrrRRYk.',
    '..kyrrrrrrRRYk..',
    '...kyrrrrRRYk...',
    '....kyrrRRYk....',
    '.....kyyYYk.....',
    '......kkkk......',
  ],
};

// Relics keep these colours in every theme, so that ice looks like ice and a heart is red. The characters
// mean the same as above, and Y is shaded gold.
const RELIC_COLORS = {
  k: '#020202', W: '#f8f9fc', a: '#7aa2f7', g: '#9ece6a', G: '#57713a', r: '#f7768e', R: '#88414e',
  y: '#e0af68', Y: '#9d7b49', o: '#eb927b', n: '#6a4237', m: '#ad8ee6', M: '#5f4e7f', c: '#449dab', d: '#676d86', D: '#2e3249',
};
