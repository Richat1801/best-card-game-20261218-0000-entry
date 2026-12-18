// Staged states for screenshots (?shot=title|table|win|loss&seed=7).
// Each is a real render of the game's own code and state, arranged so a
// single frame shows the whole duel: both hands, all three lanes,
// readable card values, oil totals and the omen.

import { makeCard } from "./cards.js";
import { log, newGame } from "./state.js";

function stageBoard(seed) {
  const game = newGame(seed, false);
  game.round = 5;
  game.phase = "play";
  game.weather = "ember";
  game.player.oil = 14;
  game.keeper.oil = 11;
  game.player.maxFlame = 5;
  game.player.flame = 3;
  game.keeper.maxFlame = 5;
  game.keeper.flame = 0;

  const put = (side, lane, id, hp) => {
    const card = makeCard(id);
    card.fresh = false;
    card.veiled = false;
    if (hp) card.hp = hp;
    game[side].lanes[lane].push(card);
    return card;
  };
  // West: your Guard holds against a Swift hound.
  put("keeper", 0, "ash-hound", 2);
  put("player", 0, "hedge-warden", 4);
  put("player", 0, "briar-sprite", 3);
  // Middle: the omen suit faces its prey, a veiled thief lurks.
  put("keeper", 1, "ember-duchess", 4);
  put("keeper", 1, "fog-thief", 2);
  put("player", 1, "kiln-brute", 3);
  put("player", 1, "pearl-diver", 3);
  // East: a legend looms over an open lane.
  put("keeper", 2, "elder-yew", 9);
  put("player", 2, "storm-dancer", 3);

  game.player.hand = ["cinder-imp", "tide-scribe", "kite-admiral", "orchard-mother", "paper-kite"]
    .map(makeCard);
  game.keeper.hand = ["lantern-eel", "moss-tortoise", "ninth-wind", "reef-singer"].map(makeCard);
  game.player.deck = game.player.deck.slice(0, 17);
  game.keeper.deck = game.keeper.deck.slice(0, 15);
  log(game, "Round 5: the omen is <b>▲ Ember</b> (+1 ⚔).");
  log(game, "<b>Keeper</b> plays Ember Duchess to the Middle Lantern.");
  log(game, "Your Kiln Brute sparks the Middle lane for 1.");
  return game;
}

export function shotGame(kind, seed) {
  if (kind === "table") return { game: stageBoard(seed), overlay: null };
  if (kind === "win" || kind === "loss") {
    const game = stageBoard(seed);
    game.phase = "over";
    game.winner = kind === "win" ? "player" : "keeper";
    if (kind === "win") { game.keeper.oil = 0; game.player.oil = 9; }
    else { game.player.oil = 0; game.keeper.oil = 7; }
    return { game, overlay: "end" };
  }
  const game = stageBoard(seed);
  game.phase = "title";
  return { game, overlay: "title" };
}
