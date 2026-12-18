// campaign.js — five cloths, three rival weavers, and the draft between
// cloths. Each rival has a habit the player can learn and counter; the
// campaign map shows all five cloths so progress is visible at a glance.

export const RIVALS = [
  {
    id: 'sari',
    name: 'Sari Penenun',
    title: 'the Pattern Finisher',
    habit: 'finisher',
    habitLine: 'Sari always completes her own pattern first. Block the cell she telegraphs.',
    colour: '#c1442e',
    glyph: 'parang', // motif id, drawn by card-view
    skill: 0.85,
    taunt: 'One more stitch and this row is mine.',
    beatenLine: 'My pattern… unravelled. Well woven.',
  },
  {
    id: 'bimo',
    name: 'Bimo Penjaga',
    title: 'the Blocker',
    habit: 'blocker',
    habitLine: 'Bimo watches YOUR patterns and sits on the cell you need. Bait him, then pivot.',
    colour: '#0e7c74',
    glyph: 'kawung', // motif id, drawn by card-view
    skill: 0.92,
    taunt: 'I see the row you are building. It ends here.',
    beatenLine: 'You wove around me. I did not see it.',
  },
  {
    id: 'ratna',
    name: 'Ratna Agung',
    title: 'the Combo Hunter',
    habit: 'hunter',
    habitLine: 'Ratna hunts named combos and counters along the wheel. Never leave her two neighbours.',
    colour: '#2b5ea7',
    glyph: 'mega', // motif id, drawn by card-view
    skill: 0.98,
    taunt: 'Every motif has a predator. I am yours.',
    beatenLine: 'The cloud bows to the star. Take the cloth.',
  },
];

export const CLOTHS = [
  {
    index: 0,
    name: 'Kain Pertama — Pasar Pagi',
    place: 'the morning market loom',
    rivalId: 'sari',
    target: 44,
    starter: 'you',
    threadStart: 3,
    note: 'Learn the wheel. Sari telegraphs every move.',
  },
  {
    index: 1,
    name: 'Kain Kedua — Tepi Sungai',
    place: 'the riverside dye yard',
    rivalId: 'bimo',
    target: 48,
    starter: 'rival',
    threadStart: 3,
    note: 'Bimo blocks your rows. Draft a gift first.',
  },
  {
    index: 2,
    name: 'Kain Ketiga — Balai Batik',
    place: 'the batik hall of Cirebon',
    rivalId: 'ratna',
    target: 52,
    starter: 'you',
    threadStart: 4,
    note: 'Ratna hunts combos. Guard the centre.',
  },
  {
    index: 3,
    name: 'Kain Keempat — Malam Sekaten',
    place: 'the festival night market',
    rivalId: 'bimo',
    target: 56,
    starter: 'rival',
    threadStart: 3,
    note: 'Bimo again, sharper. Your draft gifts matter now.',
  },
  {
    index: 4,
    name: 'Kain Kelima — Mega Agung',
    place: 'the master weaver’s frame',
    rivalId: 'ratna',
    target: 60,
    starter: 'you',
    threadStart: 4,
    note: 'The final cloth. Win it and the campaign is yours.',
  },
];

export function rivalForCloth(clothIndex) {
  const cloth = CLOTHS[clothIndex];
  return RIVALS.find((r) => r.id === cloth.rivalId) || RIVALS[0];
}

// Draft gifts offered between cloths: pick one of three. Gifts are permanent
// for the rest of the campaign and printed on the campaign strip.
export const DRAFT_GIFTS = [
  {
    id: 'benang-panjang',
    name: 'Benang Panjang',
    kind: 'thread',
    line: '+1 thread at the start of every cloth.',
    apply(state) { state.bonuses.threadStart += 1; },
  },
  {
    id: 'jarum-emas',
    name: 'Jarum Emas',
    kind: 'combo',
    line: 'Every combo you finish scores +2 more.',
    apply(state) { state.bonuses.comboPoints += 2; },
  },
  {
    id: 'kain-kuat',
    name: 'Kain Kuat',
    kind: 'value',
    line: 'Your Dasar cards are worth +1.',
    apply(state) { state.bonuses.dasarValue += 1; },
  },
  {
    id: 'mata-penenun',
    name: 'Mata Penenun',
    kind: 'hint',
    line: 'The hint also names the rival’s second plan.',
    apply(state) { state.bonuses.deepHint = true; },
  },
  {
    id: 'tangan-cepat',
    name: 'Tangan Cepat',
    kind: 'hand',
    line: 'Draw one extra card each cloth (hand of 6).',
    apply(state) { state.bonuses.handSize += 1; },
  },
  {
    id: 'pusaka-warisan',
    name: 'Pusaka Warisan',
    kind: 'card',
    line: 'A Pusaka card joins your hand every cloth.',
    apply(state) { state.bonuses.pusakaGift = true; },
  },
  {
    id: 'simpul-kuat',
    name: 'Simpul Kuat',
    kind: 'thread',
    line: 'Combos return +1 extra thread.',
    apply(state) { state.bonuses.comboThread += 1; },
  },
  {
    id: 'sudut-aman',
    name: 'Sudut Aman',
    kind: 'value',
    line: 'Your corner cards score +2.',
    apply(state) { state.bonuses.cornerValue += 2; },
  },
  {
    id: 'awan-pelindung',
    name: 'Awan Pelindung',
    kind: 'shield',
    line: 'Being countered costs you nothing (−1 becomes 0).',
    apply(state) { state.bonuses.shield = true; },
  },
];

export function draftChoices(state, random) {
  const taken = new Set(state.gifts.map((g) => g.id));
  const pool = DRAFT_GIFTS.filter((g) => !taken.has(g.id));
  const picks = [];
  const copy = pool.slice();
  while (picks.length < 3 && copy.length) {
    const i = Math.floor(random() * copy.length);
    picks.push(copy.splice(i, 1)[0]);
  }
  return picks;
}

export function emptyBonuses() {
  return {
    threadStart: 0,
    comboPoints: 0,
    dasarValue: 0,
    deepHint: false,
    handSize: 0,
    pusakaGift: false,
    comboThread: 0,
    cornerValue: 0,
    shield: false,
  };
}

export function campaignVerdict(state) {
  const won = state.clothResults.filter((r) => r === 'won').length;
  const lost = state.clothResults.filter((r) => r === 'lost').length;
  if (won >= 3) return 'champion';
  if (lost >= 3) return 'defeated';
  if (state.clothResults.length >= CLOTHS.length) return won > lost ? 'champion' : 'defeated';
  return 'playing';
}

export function scaleFooter() {
  return '48 kartu · 4 motif counter wheel · 12 combo bernama · 3 rival AI · 5 kain campaign · draft antar ronde';
}

export function scaleTitle() {
  return 'MEGA MENDUNG — duel sulam batik: 48 kartu, 4 motif, 12 combo, 3 rival';
}
