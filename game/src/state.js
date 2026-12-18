// Duel state and rules for Three Lanterns. Pure logic, no DOM: the
// renderer and the Keeper both read this, and clash() returns an event
// list the UI replays as animation.

import { SUITS, SUIT_ORDER, fullDeck, makeCard } from "./cards.js";
import { makeRng, shuffled } from "./random.js";

export const LANES = ["West Lantern", "Middle Lantern", "East Lantern"];
export const SLOTS_PER_LANE = 3;
export const MAX_FLAME = 6;

export function newGame(seed, storm) {
  const rng = makeRng(seed);
  const mkSide = (isStorm, oil) => ({
    oil, maxOil: oil, fatigue: 0,
    deck: shuffled(rng, fullDeck(isStorm)).map(makeCard),
    hand: [], lanes: [[], [], []],
    flame: 0, maxFlame: 0, kindled: false,
  });
  const game = {
    rng, storm, round: 0, phase: "title",
    player: mkSide(false, 20),
    keeper: mkSide(storm, storm ? 24 : 18),
    weather: SUIT_ORDER[Math.floor(rng() * 4)],
    log: [], winner: null,
  };
  for (let i = 0; i < 5; i++) { drawCard(game, "player"); drawCard(game, "keeper"); }
  return game;
}

export function log(game, html) {
  game.log.push(html);
  if (game.log.length > 5) game.log.shift();
}

export function drawCard(game, who) {
  const side = game[who];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.oil -= side.fatigue;
    log(game, `<b>${who === "player" ? "You" : "Keeper"}</b> draw from an empty deck: −${side.fatigue} oil.`);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length < 7) side.hand.push(card);
  return card;
}

export function startRound(game) {
  game.round += 1;
  game.weather = SUIT_ORDER[(SUIT_ORDER.indexOf(game.weather) + 1) % 4];
  for (const who of ["player", "keeper"]) {
    const side = game[who];
    side.maxFlame = Math.min(MAX_FLAME, game.round);
    side.flame = side.maxFlame;
    side.kindled = false;
    for (const lane of side.lanes) for (const card of lane) {
      if (card.ability === "bloom" && game.round > 1) { card.atk += 1; card.hp += 1; card.maxHp += 1; }
    }
    if (game.round > 1) drawCard(game, who);
  }
  const w = SUITS[game.weather];
  log(game, `Round ${game.round}: the omen is <b>${w.shape} ${w.name}</b> (+1 ⚔).`);
}

export function laneHasRoom(side, lane) {
  return side.lanes[lane].length < SLOTS_PER_LANE;
}

export function canPlay(game, who, card, lane) {
  const side = game[who];
  return card.cost <= side.flame && laneHasRoom(side, lane);
}

// Plays a hand card into a lane; returns event notes for the UI/log.
export function playCard(game, who, card, lane) {
  const side = game[who];
  const foe = game[who === "player" ? "keeper" : "player"];
  side.hand = side.hand.filter((c) => c.uid !== card.uid);
  side.flame -= card.cost;
  card.fresh = true;
  side.lanes[lane].push(card);
  const events = [{ type: "play", who, card, lane }];
  if (card.ability === "spark") {
    for (const target of foe.lanes[lane]) {
      target.hp -= 1;
      events.push({ type: "damage", who: who === "player" ? "keeper" : "player", card: target, amount: 1 });
    }
    sweepDead(game, events);
  }
  if (card.ability === "mend") {
    side.oil = Math.min(side.maxOil, side.oil + 3);
    events.push({ type: "heal", who, amount: 3 });
  }
  if (card.ability === "draw") drawCard(game, who);
  checkWinner(game);
  return events;
}

export function kindle(game, who, card) {
  const side = game[who];
  if (side.kindled) return false;
  side.hand = side.hand.filter((c) => c.uid !== card.uid);
  side.kindled = true;
  side.flame += 1;
  log(game, `<b>${who === "player" ? "You" : "Keeper"}</b> kindle ${card.name} for +1 flame.`);
  return true;
}

function sweepDead(game, events) {
  for (const who of ["player", "keeper"]) {
    const side = game[who];
    side.lanes = side.lanes.map((lane) => lane.filter((card) => {
      if (card.hp <= 0) { events.push({ type: "death", who, card }); return false; }
      return true;
    }));
  }
}

export function checkWinner(game) {
  if (game.winner) return game.winner;
  if (game.keeper.oil <= 0 && game.player.oil <= 0) game.winner = game.player.oil >= game.keeper.oil ? "player" : "keeper";
  else if (game.keeper.oil <= 0) game.winner = "player";
  else if (game.player.oil <= 0) game.winner = "keeper";
  if (game.winner) game.phase = "over";
  return game.winner;
}

// Attack strength of a card in this clash, with every bonus spelled out.
export function effectiveAtk(game, who, card, lane, target) {
  let atk = card.atk;
  const notes = [];
  if (card.suit === game.weather) { atk += 1; notes.push("omen"); }
  if (card.fresh && card.ability === "swift") { atk += 2; notes.push("swift"); }
  if (card.ability === "surge") {
    const allies = game[who].lanes[lane].length - 1;
    if (allies > 0) { atk += allies; notes.push("surge"); }
  }
  if (target && SUITS[card.suit].beats === target.suit) { atk += 2; notes.push("suit"); }
  return { atk, notes };
}

// The clash: every creature strikes the foe across from it, a Guard in
// the lane, or the foe's oil. Damage lands simultaneously per lane.
export function clash(game) {
  const events = [];
  for (let lane = 0; lane < 3; lane++) {
    const hits = [];
    for (const who of ["player", "keeper"]) {
      const foeWho = who === "player" ? "keeper" : "player";
      const mine = game[who].lanes[lane];
      const theirs = game[foeWho].lanes[lane];
      mine.forEach((card, slot) => {
        let target = theirs[slot] || null;
        if (!target) target = theirs.find((c) => c.ability === "guard") || null;
        const { atk, notes } = effectiveAtk(game, who, card, lane, target);
        hits.push({ who, foeWho, card, target, atk, notes, lane });
      });
    }
    for (const hit of hits) {
      events.push({ type: "strike", ...hit });
      if (hit.target) {
        if (hit.target.veiled && hit.target.fresh) {
          events.push({ type: "veiled", who: hit.foeWho, card: hit.target });
        } else {
          hit.target.hp -= hit.atk;
          events.push({ type: "damage", who: hit.foeWho, card: hit.target, amount: hit.atk });
        }
      } else {
        game[hit.foeWho].oil -= hit.atk;
        events.push({ type: "oil", who: hit.foeWho, amount: hit.atk, card: hit.card });
      }
      if (hit.card.ability === "drain" && hit.atk > 0) {
        const side = game[hit.who];
        const healed = Math.min(hit.atk, side.maxOil - side.oil);
        if (healed > 0) { side.oil += healed; events.push({ type: "heal", who: hit.who, amount: healed }); }
      }
    }
    sweepDead(game, events);
  }
  for (const who of ["player", "keeper"]) {
    for (const lane of game[who].lanes) for (const card of lane) { card.fresh = false; card.veiled = false; }
  }
  checkWinner(game);
  return events;
}

export function boardPower(game, who) {
  return game[who].lanes.flat().reduce((sum, c) => sum + c.atk + c.hp, 0);
}
