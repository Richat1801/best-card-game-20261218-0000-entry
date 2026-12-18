// Three Lanterns — entry point. Wires input to the duel rules, runs the
// Keeper's turn and the clash as readable animation, and handles the
// title / win / loss screens. Keyboard and mouse both play.

import { keeperIntent, keeperTurn } from "./ai.js";
import { celebrate, floatNumber, setMuted, showBanner, sfx } from "./fx.js";
import { endOverlay, renderAll, titleOverlay } from "./render.js";
import { shotGame } from "./shots.js";
import {
  canPlay, checkWinner, clash, kindle, log, newGame, playCard, startRound,
} from "./state.js";

const $ = (id) => document.getElementById(id);
const ui = {
  weather: $("weather"), roundbox: $("roundbox"), keeperoil: $("keeperoil"),
  playeroil: $("playeroil"), keeperdeck: $("keeperdeck"), playerdeck: $("playerdeck"),
  keeperhand: $("keeperhand"), lanes: $("lanes"), hand: $("hand"),
  flamebox: $("flamebox"), endbtn: $("endbtn"), kindlebtn: $("kindlebtn"),
  log: $("log"), intent: $("intent"), banner: $("banner"),
  overlay: $("overlay"), fxlayer: $("fxlayer"), stage: $("stage"),
  selected: null, playableLanes: new Set(), justPlaced: null,
  lunging: new Set(), dying: new Set(), dealt: new Set(), intentText: "",
  onCard, onLane,
};

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let game = newGame(seed, false);
let busy = false;
let muted = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function render() { renderAll(game, ui); }

function showOverlay(view) {
  ui.overlay.innerHTML = view.html;
  ui.overlay.classList.add("on");
  view.wire(ui.overlay);
}
function hideOverlay() { ui.overlay.classList.remove("on"); ui.overlay.innerHTML = ""; }

function refreshSelection() {
  ui.playableLanes = new Set();
  const card = game.player.hand.find((c) => c.uid === ui.selected);
  if (card && game.phase === "play") {
    for (let lane = 0; lane < 3; lane++) {
      if (canPlay(game, "player", card, lane)) ui.playableLanes.add(lane);
    }
  }
  render();
}

function onCard(card) {
  if (busy || game.phase !== "play") return;
  ui.selected = ui.selected === card.uid ? null : card.uid;
  sfx.select();
  refreshSelection();
}

function floatOver(selector, text, kind) {
  const el = document.querySelector(selector);
  if (!el) return;
  const stage = ui.stage.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  floatNumber(ui.fxlayer, box.left - stage.left + box.width / 2 - 16,
    box.top - stage.top - 6, text, kind);
}

function applyEvents(events) {
  for (const ev of events) {
    if (ev.type === "damage") floatOver(`[data-uid="${ev.card.uid}"]`, `−${ev.amount}`);
    if (ev.type === "oil") {
      floatOver(ev.who === "player" ? "#playerportrait" : "#keeperportrait", `−${ev.amount} 🪔`);
      const portrait = $(ev.who === "player" ? "playerportrait" : "keeperportrait");
      portrait.classList.remove("hurt"); void portrait.offsetWidth; portrait.classList.add("hurt");
      sfx.hurt();
    }
    if (ev.type === "heal") { floatOver(ev.who === "player" ? "#playerportrait" : "#keeperportrait", `+${ev.amount} 🪔`, "heal"); sfx.heal(); }
    if (ev.type === "death") { ui.dying.add(ev.card.uid); sfx.death(); }
  }
}

async function onLane(lane) {
  if (busy || game.phase !== "play" || !ui.selected) return;
  const card = game.player.hand.find((c) => c.uid === ui.selected);
  if (!card || !canPlay(game, "player", card, lane)) return;
  ui.selected = null;
  ui.playableLanes = new Set();
  const events = playCard(game, "player", card, lane);
  ui.justPlaced = card.uid;
  sfx.play();
  log(game, `You play <b>${card.name}</b> to the ${["West", "Middle", "East"][lane]} Lantern.`);
  render();
  applyEvents(events);
  await sleep(420);
  ui.justPlaced = null;
  ui.dying.clear();
  render();
  if (checkWinner(game)) return finish();
}

async function endTurn() {
  if (busy || game.phase !== "play") return;
  busy = true;
  ui.selected = null;
  ui.playableLanes = new Set();
  game.phase = "keeper";
  showBanner(ui.banner, "THE KEEPER MOVES");
  sfx.banner();
  render();
  await sleep(750);
  const plays = keeperTurn(game);
  for (const play of plays) {
    ui.justPlaced = play.card.uid;
    sfx.play();
    log(game, `<b>Keeper</b> plays ${play.card.name} to the ${["West", "Middle", "East"][play.lane]} Lantern.`);
    render();
    applyEvents(play.events);
    await sleep(620);
    ui.justPlaced = null;
    ui.dying.clear();
    render();
    if (checkWinner(game)) { busy = false; return finish(); }
  }
  showBanner(ui.banner, "⚔ CLASH ⚔");
  sfx.banner();
  await sleep(800);
  const events = clash(game);
  const strikes = events.filter((e) => e.type === "strike");
  for (const strike of strikes) {
    ui.lunging.add(strike.card.uid);
    sfx.strike();
    render();
    await sleep(240);
    ui.lunging.delete(strike.card.uid);
  }
  render();
  applyEvents(events);
  await sleep(650);
  ui.dying.clear();
  busy = false;
  if (checkWinner(game)) return finish();
  startRound(game);
  game.phase = "play";
  ui.intentText = keeperIntent(game);
  ui.dealt = new Set(game.player.hand.map((c) => c.uid));
  sfx.deal();
  render();
  setTimeout(() => { ui.dealt.clear(); render(); }, 500);
}

function finish() {
  game.phase = "over";
  render();
  if (game.winner === "player") { sfx.win(); celebrate(ui.fxlayer); }
  else sfx.lose();
  setTimeout(() => showOverlay(endOverlay(game, () => start(game.storm))), 900);
}

function start(storm) {
  hideOverlay();
  game = newGame(Math.floor(Math.random() * 1e9), storm);
  ui.selected = null;
  ui.dying.clear();
  startRound(game);
  game.phase = "play";
  ui.intentText = keeperIntent(game);
  ui.dealt = new Set(game.player.hand.map((c) => c.uid));
  sfx.deal();
  render();
  setTimeout(() => { ui.dealt.clear(); render(); }, 500);
}

ui.endbtn.addEventListener("click", endTurn);
ui.kindlebtn.addEventListener("click", () => {
  if (busy || game.phase !== "play" || !ui.selected) return;
  const card = game.player.hand.find((c) => c.uid === ui.selected);
  if (card && kindle(game, "player", card)) {
    ui.selected = null;
    sfx.kindle();
    refreshSelection();
  }
});
$("mutebtn").addEventListener("click", toggleMute);
function toggleMute() {
  muted = !muted;
  setMuted(muted);
  $("mutebtn").textContent = muted ? "♪ muted" : "♪ sound on";
}

document.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  if (key === "m") return toggleMute();
  if (game.phase === "over" && key === "r") return start(game.storm);
  if (game.phase !== "play" || busy) return;
  if (key === " " || key === "enter") { ev.preventDefault(); return endTurn(); }
  const num = Number(key);
  if (num >= 1 && num <= game.player.hand.length) return onCard(game.player.hand[num - 1]);
  const lane = { q: 0, w: 1, e: 2 }[key];
  if (lane !== undefined) onLane(lane);
});

// Boot: a staged screenshot state, or the title over a fresh table.
const shot = params.get("shot");
if (shot) {
  const staged = shotGame(shot, seed);
  game = staged.game;
  ui.intentText = "The Keeper eyes the East Lantern, where your line is thin.";
  render();
  if (staged.overlay === "title") showOverlay(titleOverlay(start));
  if (staged.overlay === "end") showOverlay(endOverlay(game, () => start(game.storm)));
} else {
  startRound(game);
  game.phase = "title";
  ui.intentText = keeperIntent(game);
  render();
  showOverlay(titleOverlay(start));
}
