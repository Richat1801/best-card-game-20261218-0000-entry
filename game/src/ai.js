// The Keeper: a readable opponent. It telegraphs its intent, fills the
// lanes where your oil is exposed, blocks lethal, and hunts suit
// advantage — so its choices can be read and countered.

import { SUITS } from "./cards.js";
import { canPlay, kindle, laneHasRoom, log, playCard } from "./state.js";

export function keeperIntent(game) {
  const k = game.keeper, p = game.player;
  const exposed = [0, 1, 2].filter((lane) =>
    p.lanes[lane].length > k.lanes[lane].length);
  if (p.oil <= 6) return "The Keeper smells a darkening lamp — it will press every lane.";
  if (exposed.length) {
    const names = ["West", "Middle", "East"];
    return `The Keeper eyes the ${names[exposed[0]]} Lantern, where your line is thin.`;
  }
  if (k.oil <= 6) return "The Keeper guards its own flame now. Expect Guards and mending.";
  const w = SUITS[game.weather];
  return `The Keeper waits under the ${w.shape} ${w.name} omen, counting your flame.`;
}

function scorePlay(game, card, lane) {
  const k = game.keeper, p = game.player;
  let score = card.atk * 2 + card.hp + card.cost;
  const foeLane = p.lanes[lane], myLane = k.lanes[lane];
  // Cover an exposed slot so a foe strikes a creature, not the oil.
  if (foeLane.length > myLane.length) score += 7;
  // Block a lane whose unblocked attack would be lethal or near it.
  const incoming = foeLane.reduce((s, c) => s + c.atk, 0);
  if (incoming >= k.oil && myLane.length < foeLane.length) score += 14;
  // Suit advantage against the creature across the slot.
  const across = foeLane[myLane.length];
  if (across && SUITS[card.suit].beats === across.suit) score += 5;
  if (across && SUITS[across.suit].beats === card.suit) score -= 3;
  if (card.suit === game.weather) score += 2;
  if (card.ability === "guard" && k.oil <= 10) score += 4;
  if (card.ability === "mend" && k.oil <= 12) score += 4;
  if (card.ability === "spark" && foeLane.length >= 2) score += 4;
  if (card.ability === "surge") score += myLane.length * 2;
  // Do not waste a legend into a lane already won.
  if (card.cost >= 6 && myLane.length >= 2 && foeLane.length === 0) score -= 6;
  return score;
}

// Plays the Keeper's whole turn; returns the sequence of plays so the
// UI can animate them one by one.
export function keeperTurn(game) {
  const k = game.keeper;
  const plays = [];
  let guard = 0;
  while (guard++ < 8) {
    let best = null;
    for (const card of k.hand) {
      for (let lane = 0; lane < 3; lane++) {
        if (!canPlay(game, "keeper", card, lane)) continue;
        const score = scorePlay(game, card, lane) + game.rng() * 1.5;
        if (!best || score > best.score) best = { card, lane, score };
      }
    }
    if (!best) break;
    // Hold back a card when flame is better saved for next round's curve,
    // unless the board demands it. Storm never holds back.
    if (!game.storm && best.card.cost >= 5 && game.round <= 3 && best.score < 16) break;
    const events = playCard(game, "keeper", best.card, best.lane);
    plays.push({ card: best.card, lane: best.lane, events });
    if (game.winner) break;
  }
  // Kindle a dead card to afford one more play, on storm only.
  if (game.storm && !k.kindled && k.hand.length > 2) {
    const dead = k.hand.slice().sort((a, b) => a.cost - b.cost)[0];
    const wanted = k.hand.find((c) => c.uid !== dead.uid && c.cost === k.flame + 1 &&
      [0, 1, 2].some((lane) => laneHasRoom(k, lane)));
    if (wanted && kindle(game, "keeper", dead)) {
      const lane = [0, 1, 2].find((l) => laneHasRoom(k, l));
      plays.push({ card: wanted, lane, events: playCard(game, "keeper", wanted, lane) });
    }
  }
  if (plays.length === 0) log(game, "The Keeper plays nothing, and watches.");
  return plays;
}
