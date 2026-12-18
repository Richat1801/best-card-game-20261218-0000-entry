// Rendering: builds the table from duel state. Cards are DOM so values
// stay crisp at any size; motion lives in style.css classes.

import { SUITS } from "./cards.js";
import { LANES } from "./state.js";

export function cardElement(card, opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement("div");
  el.className = "card" + (opts.mini ? " mini" : "") + (card.veiled && card.fresh ? " veil" : "");
  el.style.setProperty("--suit", suit.color);
  el.dataset.uid = card.uid;
  const wounded = card.hp < card.maxHp ? " wounded" : "";
  el.innerHTML =
    `<div class="band"><span>${suit.shape} ${suit.name.toUpperCase()}</span><span>${card.cost}🔥</span></div>` +
    `<div class="cost">${card.cost}</div>` +
    `<div class="art">${card.art}</div>` +
    `<div class="cname">${card.name}</div>` +
    `<div class="ctext">${card.text}</div>` +
    `<div class="stats"><div class="atk" title="Attack">⚔${card.atk}</div>` +
    `<div class="hp${wounded}" title="Health">♥${card.hp}</div></div>`;
  el.title = `${card.name} — ${suit.shape} ${suit.name}, cost ${card.cost}, ${card.atk}/${card.hp}. ${card.text}`;
  return el;
}

export function backElement(mini) {
  const el = document.createElement("div");
  el.className = "card back" + (mini ? " mini" : "");
  el.textContent = "🏮";
  return el;
}

function oilHtml(side) {
  return `🪔 ${side.oil} <small>/ ${side.maxOil} OIL</small>`;
}

export function renderAll(game, ui) {
  const w = SUITS[game.weather];
  ui.weather.innerHTML = `Omen: <b style="color:${w.color}">${w.shape} ${w.name}</b> +1 ⚔ · ` +
    `${w.shape} beats ${SUITS[w.beats].shape}`;
  ui.roundbox.textContent = game.phase === "title" ? "" :
    `ROUND ${game.round} · ${game.storm ? "STORM" : "CALM"} DUEL`;
  ui.keeperoil.innerHTML = oilHtml(game.keeper);
  ui.playeroil.innerHTML = oilHtml(game.player);
  ui.keeperdeck.textContent = `🂠 ${game.keeper.deck.length} in deck · ${game.keeper.hand.length} in hand`;
  ui.playerdeck.textContent = `🂠 ${game.player.deck.length} in deck`;

  ui.keeperhand.replaceChildren(...game.keeper.hand.map(() => backElement(true)));

  ui.lanes.replaceChildren(...LANES.map((name, lane) => {
    const el = document.createElement("div");
    el.className = "lane" + (ui.playableLanes.has(lane) ? " playable" : "");
    el.dataset.lane = lane;
    const slots = (side) => {
      const row = document.createElement("div");
      row.className = "slots";
      for (let s = 0; s < 3; s++) {
        const slot = document.createElement("div");
        slot.className = "slot";
        const card = side.lanes[lane][s];
        if (card) {
          const cel = cardElement(card, { mini: true });
          if (ui.justPlaced === card.uid) cel.classList.add("placed");
          if (ui.lunging.has(card.uid)) cel.classList.add(side === game.player ? "lunge-up" : "lunge-down");
          if (ui.dying.has(card.uid)) cel.classList.add("dying");
          slot.appendChild(cel);
        }
        row.appendChild(slot);
      }
      return row;
    };
    const title = document.createElement("div");
    title.className = "lanename";
    title.innerHTML = `<span class="lamp">🏮</span> ${name.toUpperCase()}`;
    const clash = document.createElement("div");
    clash.className = "clashline";
    clash.textContent = "⚔ CLASH ⚔";
    el.append(title, slots(game.keeper), clash, slots(game.player));
    el.addEventListener("click", () => ui.onLane(lane));
    return el;
  }));

  ui.hand.replaceChildren(...game.player.hand.map((card, i) => {
    const el = cardElement(card);
    if (ui.selected === card.uid) el.classList.add("selected");
    if (card.cost > game.player.flame) el.classList.add("unaffordable");
    if (ui.dealt.has(card.uid)) el.classList.add("dealt");
    el.addEventListener("click", () => ui.onCard(card));
    el.title += `  [key ${i + 1}]`;
    return el;
  }));

  const p = game.player;
  const pips = "●".repeat(p.flame) + "○".repeat(Math.max(0, p.maxFlame - p.flame));
  ui.flamebox.innerHTML = `🔥 Flame <span class="pips">${pips}</span> ${p.flame}/${p.maxFlame}`;
  ui.endbtn.disabled = game.phase !== "play";
  ui.kindlebtn.disabled = !(game.phase === "play" && ui.selected && !p.kindled);
  ui.log.innerHTML = game.log.map((line) => `<div>${line}</div>`).join("");
  ui.intent.textContent = ui.intentText || "";
}

export function titleOverlay(onStart) {
  const chips = Object.values(SUITS).map((s) =>
    `<span class="suitchip" style="background:${s.color}">${s.shape} ${s.name} beats ${SUITS[s.beats].shape}</span>`).join("");
  return {
    html: `<div class="panel">
      <div class="lamps">🏮 🏮 🏮</div>
      <h1>THREE LANTERNS</h1>
      <h2>a duel of oil &amp; omen against the Keeper of the river</h2>
      <p>Play creatures into the <b>three lantern lanes</b>. Each round both sides
      commit, then every creature <b>clashes</b> with the foe across from it — or
      burns the foe's <b>🪔 oil</b> if its lane is open. Empty the Keeper's lamp
      before yours goes dark.</p>
      <p>Suit advantage strikes for <b>+2 ⚔</b>, the round's <b>omen suit</b> for +1,
      and you may <b>🔥 Kindle</b> a card each turn for extra flame.</p>
      <div class="suits">${chips}</div>
      <button class="bigbtn" id="start-calm">Light the lanterns · Calm</button>
      <button class="bigbtn storm" id="start-storm">Face the Storm</button>
      <p style="font-size:13.5px;color:#9db9c9">Mouse or keys 1–7 + Q/W/E · Space ends turn · M mutes</p>
    </div>`,
    wire(root) {
      root.querySelector("#start-calm").addEventListener("click", () => onStart(false));
      root.querySelector("#start-storm").addEventListener("click", () => onStart(true));
    },
  };
}

export function endOverlay(game, onRestart) {
  const won = game.winner === "player";
  return {
    html: `<div class="panel">
      <div class="lamps">${won ? "🏮 ✨ 🏮" : "🌑 🕯️ 🌑"}</div>
      <h1>${won ? "THE RIVER IS LIT" : "YOUR LAMP GOES DARK"}</h1>
      <h2>${won ? "The Keeper bows and trims your wick. You win the duel!"
                : "The Keeper collects your last drop of oil. The duel is lost."}</h2>
      <p>Final oil — <b>You 🪔 ${Math.max(0, game.player.oil)}</b> ·
      <b>Keeper 🪔 ${Math.max(0, game.keeper.oil)}</b> · settled in round ${game.round}
      on ${game.storm ? "Storm" : "Calm"}.</p>
      <button class="bigbtn" id="again">Duel again (R)</button>
    </div>`,
    wire(root) {
      root.querySelector("#again").addEventListener("click", onRestart);
    },
  };
}
