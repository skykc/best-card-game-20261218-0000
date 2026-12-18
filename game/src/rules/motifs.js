// motifs.js — the four batik motifs, their counter wheel, and the 48-card deck.
// Every motif is told apart by colour AND shape, so a card reads at thumbnail
// size: Parang is a rust diagonal slash, Kawung a teal ring of circles,
// Truntum a gold eight-point star, Mega Mendung a blue stacked cloud.

export const MOTIFS = {
  parang: {
    id: 'parang',
    name: 'Parang',
    shape: 'diagonal slash',
    colour: '#c1442e',
    deep: '#7e2415',
    pale: '#f7e3d8',
    beats: 'kawung',
    losesTo: 'mega',
    blurb: 'The slashing diagonal of a keris blade. Cuts through Kawung rings.',
    glyph: 'slash',
  },
  kawung: {
    id: 'kawung',
    name: 'Kawung',
    shape: 'four circles',
    colour: '#0e7c74',
    deep: '#06453f',
    pale: '#d9f0ec',
    beats: 'truntum',
    losesTo: 'parang',
    blurb: 'Four palm-fruit circles in a ring. Swallows the Truntum star.',
    glyph: 'rings',
  },
  truntum: {
    id: 'truntum',
    name: 'Truntum',
    shape: 'eight-point star',
    colour: '#d99a16',
    deep: '#8a5c05',
    pale: '#fbeecd',
    beats: 'mega',
    losesTo: 'kawung',
    blurb: 'A guiding star stitched for returning love. Burns off Mega cloud.',
    glyph: 'star',
  },
  mega: {
    id: 'mega',
    name: 'Mega Mendung',
    shape: 'stacked cloud',
    colour: '#2b5ea7',
    deep: '#173a68',
    pale: '#dde9f8',
    beats: 'parang',
    losesTo: 'truntum',
    blurb: 'The layered rain cloud of Cirebon. Drowns the Parang slash.',
    glyph: 'cloud',
  },
};

export const MOTIF_ORDER = ['parang', 'kawung', 'truntum', 'mega'];

// The wheel, in the order it is drawn on the table:
// Parang > Kawung > Truntum > Mega Mendung > Parang.
export const WHEEL = [
  { from: 'parang', to: 'kawung', verb: 'cuts' },
  { from: 'kawung', to: 'truntum', verb: 'swallows' },
  { from: 'truntum', to: 'mega', verb: 'burns off' },
  { from: 'mega', to: 'parang', verb: 'drowns' },
];

export function motifBeats(a, b) {
  return MOTIFS[a] && MOTIFS[a].beats === b;
}

export function motifLosesTo(a, b) {
  return MOTIFS[a] && MOTIFS[a].losesTo === b;
}

// +2 when your motif counters a neighbour, -1 when it is countered,
// +1 for harmony beside your own motif, 0 across the wheel.
export function neighbourDelta(mine, theirs) {
  if (mine === theirs) return 1;
  if (motifBeats(mine, theirs)) return 2;
  if (motifLosesTo(mine, theirs)) return -1;
  return 0;
}

export function counterVerb(a, b) {
  const edge = WHEEL.find((w) => w.from === a && w.to === b);
  return edge ? edge.verb : 'meets';
}

// Card tiers. Strong cards eat thread (benang); combos stitch it back.
export const TIERS = [
  { id: 'dasar', name: 'Dasar', cost: 0, values: [2, 3, 3, 4, 4] },
  { id: 'sulam', name: 'Sulam', cost: 1, values: [5, 5, 6, 7] },
  { id: 'pusaka', name: 'Pusaka', cost: 2, values: [8, 9, 10] },
];

// Twelve named cloth pieces per motif, so every one of the 48 cards has a
// name a player can say out loud: "Taruh Awan Bertumpuk di tengah."
const CARD_NAMES = {
  parang: [
    'Parang Rusak', 'Parang Barong', 'Parang Klitik', 'Parang Curigo',
    'Parang Tuding', 'Parang Centung', 'Parang Gendreh', 'Parang Kusumo',
    'Parang Pamor', 'Parang Sumping', 'Parang Wedung', 'Parang Agung',
  ],
  kawung: [
    'Kawung Picis', 'Kawung Sen', 'Kawung Beton', 'Kawung Bribil',
    'Kawung Jagung', 'Kawung Jenggot', 'Kawung Prabu', 'Kawung Sekar',
    'Kawung Wuni', 'Kawung Lintang', 'Kawung Ratu', 'Kawung Agung',
  ],
  truntum: [
    'Truntum Kuncoro', 'Truntum Sekar', 'Truntum Lintang', 'Truntum Wulan',
    'Truntum Sari', 'Truntum Kusuma', 'Truntum Puspita', 'Truntum Arum',
    'Truntum Melati', 'Truntum Kenanga', 'Truntum Cempaka', 'Truntum Agung',
  ],
  mega: [
    'Mega Tipis', 'Mega Bertumpuk', 'Mega Senja', 'Mega Pagi',
    'Mega Gerimis', 'Mega Mendung', 'Mega Kelabu', 'Mega Biru',
    'Mega Ombak', 'Mega Langit', 'Mega Ratu', 'Mega Agung',
  ],
};

// A small gift each Pusaka card carries, printed on its face.
const PUSAKA_GIFTS = {
  parang: 'Slash: +2 beside any rival card',
  kawung: 'Ring: neighbours gain +1',
  truntum: 'Star: +1 thread when placed',
  mega: 'Rain: rival intent is redrawn',
};

let cardSerial = 0;

export function makeCard(motifId, tierIndex, valueIndex) {
  const tier = TIERS[tierIndex];
  const names = CARD_NAMES[motifId];
  const nameIndex = TIERS.slice(0, tierIndex).reduce((n, t) => n + t.values.length, 0) + valueIndex;
  cardSerial += 1;
  return {
    uid: `card-${cardSerial}`,
    motif: motifId,
    tier: tier.id,
    tierName: tier.name,
    name: names[nameIndex % names.length],
    value: tier.values[valueIndex],
    cost: tier.cost,
    gift: tier.id === 'pusaka' ? PUSAKA_GIFTS[motifId] : '',
  };
}

// The full 48-card deck: 4 motifs x (5 Dasar + 4 Sulam + 3 Pusaka).
export function buildDeck() {
  const deck = [];
  for (const motifId of MOTIF_ORDER) {
    TIERS.forEach((tier, tierIndex) => {
      tier.values.forEach((_, valueIndex) => {
        deck.push(makeCard(motifId, tierIndex, valueIndex));
      });
    });
  }
  return deck;
}

export function deckSummary() {
  const deck = buildDeck();
  return {
    total: deck.length,
    perMotif: MOTIF_ORDER.map((m) => deck.filter((c) => c.motif === m).length),
    dasar: deck.filter((c) => c.tier === 'dasar').length,
    sulam: deck.filter((c) => c.tier === 'sulam').length,
    pusaka: deck.filter((c) => c.tier === 'pusaka').length,
  };
}

// Deterministic shuffle so a seeded cloth can be replayed exactly.
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffle(deck, random) {
  const cards = deck.slice();
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function motifChip(motifId) {
  const m = MOTIFS[motifId];
  return `${m.name} (${m.shape})`;
}

export function wheelSentence() {
  return 'Parang cuts Kawung · Kawung swallows Truntum · Truntum burns Mega Mendung · Mega Mendung drowns Parang';
}
