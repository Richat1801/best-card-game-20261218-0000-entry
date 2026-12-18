// The card catalogue of Three Lanterns: four suits told apart by colour
// AND shape, each suit beating the next in the omen cycle for +2 attack
// in a clash. Every name, glyph and trick here is original to this game.

export const SUITS = {
  ember: { name: "Ember", shape: "▲", color: "#d94f26", beats: "thorn" },
  thorn: { name: "Thorn", shape: "◆", color: "#2e9e4f", beats: "tide" },
  tide:  { name: "Tide",  shape: "●", color: "#2477c9", beats: "gale" },
  gale:  { name: "Gale",  shape: "✦", color: "#8a4fe0", beats: "ember" },
};
export const SUIT_ORDER = ["ember", "thorn", "tide", "gale"];

// ability: swift | guard | drain | spark | bloom | veil | mend | draw | surge
export const CATALOGUE = [
  // Ember ▲ — fast, hot, fragile
  { id: "cinder-imp",    name: "Cinder Imp",    suit: "ember", cost: 1, atk: 2, hp: 1, art: "♨", ability: "swift", text: "Swift: +2 ⚔ in its first clash." },
  { id: "ash-hound",     name: "Ash Hound",     suit: "ember", cost: 2, atk: 3, hp: 2, art: "♞", ability: "swift", text: "Swift: +2 ⚔ in its first clash." },
  { id: "kiln-brute",    name: "Kiln Brute",    suit: "ember", cost: 3, atk: 4, hp: 3, art: "♜", ability: "spark", text: "Spark: 1 damage to every foe in its lane." },
  { id: "ember-duchess", name: "Ember Duchess", suit: "ember", cost: 4, atk: 5, hp: 4, art: "♛", ability: "drain", text: "Drain: damage she deals mends your oil." },
  { id: "pyre-leviathan",name: "Pyre Leviathan",suit: "ember", cost: 6, atk: 8, hp: 6, art: "♚", ability: "spark", text: "Spark: 1 damage to every foe in its lane." },
  // Thorn ◆ — grows, guards, outlasts
  { id: "briar-sprite",  name: "Briar Sprite",  suit: "thorn", cost: 1, atk: 1, hp: 2, art: "❀", ability: "bloom", text: "Bloom: +1/+1 at each round's start." },
  { id: "hedge-warden",  name: "Hedge Warden",  suit: "thorn", cost: 2, atk: 1, hp: 5, art: "⚑", ability: "guard", text: "Guard: foes must strike it before your oil." },
  { id: "moss-tortoise", name: "Moss Tortoise", suit: "thorn", cost: 3, atk: 2, hp: 6, art: "⬢", ability: "guard", text: "Guard: foes must strike it before your oil." },
  { id: "orchard-mother",name: "Orchard Mother",suit: "thorn", cost: 4, atk: 3, hp: 6, art: "♣", ability: "mend",  text: "Mend: restore 3 oil when played." },
  { id: "elder-yew",     name: "Elder Yew",     suit: "thorn", cost: 6, atk: 5, hp: 10, art: "♠", ability: "bloom", text: "Bloom: +1/+1 at each round's start." },
  // Tide ● — mends, draws, drains
  { id: "lantern-eel",   name: "Lantern Eel",   suit: "tide", cost: 1, atk: 2, hp: 2, art: "≋", ability: "veil",  text: "Veil: takes no damage in its first clash." },
  { id: "tide-scribe",   name: "Tide Scribe",   suit: "tide", cost: 2, atk: 1, hp: 3, art: "✎", ability: "draw",  text: "Draw a card when played." },
  { id: "pearl-diver",   name: "Pearl Diver",   suit: "tide", cost: 3, atk: 3, hp: 4, art: "◎", ability: "drain", text: "Drain: damage she deals mends your oil." },
  { id: "reef-singer",   name: "Reef Singer",   suit: "tide", cost: 4, atk: 4, hp: 5, art: "♪", ability: "mend",  text: "Mend: restore 3 oil when played." },
  { id: "drowned-bell",  name: "Drowned Bell",  suit: "tide", cost: 6, atk: 6, hp: 8, art: "☾", ability: "draw",  text: "Draw a card when played." },
  // Gale ✦ — veiled, surging, sudden
  { id: "paper-kite",    name: "Paper Kite",    suit: "gale", cost: 1, atk: 2, hp: 1, art: "✈", ability: "surge", text: "Surge: +1 ⚔ per ally in its lane." },
  { id: "fog-thief",     name: "Fog Thief",     suit: "gale", cost: 2, atk: 3, hp: 2, art: "☁", ability: "veil",  text: "Veil: takes no damage in its first clash." },
  { id: "storm-dancer",  name: "Storm Dancer",  suit: "gale", cost: 3, atk: 4, hp: 3, art: "⚡", ability: "surge", text: "Surge: +1 ⚔ per ally in its lane." },
  { id: "kite-admiral",  name: "Kite Admiral",  suit: "gale", cost: 4, atk: 4, hp: 5, art: "⚓", ability: "surge", text: "Surge: +1 ⚔ per ally in its lane." },
  { id: "ninth-wind",    name: "The Ninth Wind",suit: "gale", cost: 6, atk: 7, hp: 7, art: "✦", ability: "swift", text: "Swift: +2 ⚔ in its first clash." },
];

const BY_ID = new Map(CATALOGUE.map((c) => [c.id, c]));
export function cardDef(id) { return BY_ID.get(id); }

// A 30-card deck recipe: two copies of the cheap and mid cards, one of
// each legend. The Keeper's storm deck swaps in heavier copies.
export function deckRecipe(storm) {
  const ids = [];
  for (const card of CATALOGUE) {
    const copies = card.cost >= 6 ? 1 : 2;
    for (let i = 0; i < copies; i++) ids.push(card.id);
  }
  if (storm) {
    // Trade four 1-cost cards for second copies of the legends.
    const cheap = ids.filter((id) => cardDef(id).cost === 1).slice(0, 4);
    for (const id of cheap) ids.splice(ids.indexOf(id), 1);
    for (const card of CATALOGUE) if (card.cost >= 6) ids.push(card.id);
  }
  return ids; // 20 cards -> padded below to 30 by the caller recipe check
}

export function fullDeck(storm) {
  const base = deckRecipe(storm);
  const extra = CATALOGUE.filter((c) => c.cost === 2 || c.cost === 3).map((c) => c.id);
  const ids = base.concat(extra.slice(0, 30 - base.length));
  return ids.slice(0, 30);
}

let uidCounter = 1;
export function makeCard(id) {
  const def = cardDef(id);
  return {
    uid: uidCounter++, id, name: def.name, suit: def.suit, cost: def.cost,
    atk: def.atk, hp: def.hp, maxHp: def.hp, art: def.art,
    ability: def.ability, text: def.text, fresh: true, veiled: def.ability === "veil",
  };
}
