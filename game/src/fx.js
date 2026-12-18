// Feel: tiny WebAudio voices (no audio files), floating damage numbers
// and a lantern-spark celebration. Everything is synthesised in code.

let ctx = null;
export let muted = false;
export function setMuted(value) { muted = value; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  deal() { tone(520, 0.09, "triangle", 0.05, 760); },
  play() { tone(340, 0.14, "triangle", 0.09, 520); tone(680, 0.1, "sine", 0.05); },
  select() { tone(880, 0.06, "sine", 0.04); },
  kindle() { tone(180, 0.3, "sawtooth", 0.05, 620); },
  strike() { tone(150, 0.16, "square", 0.07, 70); },
  hurt() { tone(220, 0.25, "sawtooth", 0.08, 110); },
  heal() { tone(620, 0.22, "sine", 0.06, 940); },
  death() { tone(300, 0.35, "triangle", 0.07, 60); },
  banner() { tone(440, 0.2, "triangle", 0.08); setTimeout(() => tone(660, 0.26, "triangle", 0.08), 110); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, "triangle", 0.09), i * 150)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, "triangle", 0.08), i * 170)); },
};

export function floatNumber(stage, x, y, text, kind) {
  const el = document.createElement("div");
  el.className = "floatnum" + (kind ? " " + kind : "");
  el.textContent = text;
  el.style.left = x + "px";
  el.style.top = y + "px";
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

export function celebrate(stage) {
  const glyphs = ["🏮", "✦", "▲", "◆", "●", "✧"];
  for (let i = 0; i < 42; i++) {
    const el = document.createElement("div");
    el.className = "spark";
    el.textContent = glyphs[i % glyphs.length];
    el.style.left = 60 + Math.random() * 1160 + "px";
    el.style.top = -30 - Math.random() * 120 + "px";
    el.style.animationDelay = Math.random() * 0.9 + "s";
    stage.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }
}

export function showBanner(el, text) {
  el.textContent = text;
  el.classList.remove("show");
  void el.offsetWidth; // restart the CSS animation
  el.classList.add("show");
}
