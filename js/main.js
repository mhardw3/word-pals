/**
 * Screens, the grown-up corner, and saving stars.
 * The child only ever sees Play and the spelling board.
 */

import { WORDS } from "./words.js";
import {
  AVATARS,
  applyResult,
  freshChild,
  pickWord,
  resetChild,
  stageByIndex,
} from "./logic.js";
import { loadState, saveState } from "./store.js";
import { celebrateSpeech, playHint, playLetter, prepareVoices, setMuted, speakWord, unlockAndSpeak } from "./speech.js";
import { createSfx } from "./sfx.js";
import { createClips } from "./clips.js";
import { createGame } from "./game.js";

const params = new URLSearchParams(location.search);
const debug = params.get("debug") === "1";
const NEXT_MS = debug && params.has("fast") ? 300 : 1700;
const HOLD_MS = 3000;

const $ = (id) => document.getElementById(id);

const sfx = createSfx();
const clips = createClips();
let state = loadState();
let lastWord = "";
let nextTimer = 0;
let holdRaf = 0;
let holdStart = 0;
let resetArmed = false;

const game = createGame(
  {
    board: $("screen-game"),
    picture: $("picture"),
    cheer: $("cheer-emoji"),
    sky: $("sky"),
    pips: $("pips"),
    slots: $("slots"),
    tray: $("tray"),
    hear: $("hear"),
  },
  {
    speak: say,
    onPick: sayLetter,
    speakHint: sayHint,
    onCelebrate: onCelebrate,
    sfx,
    onSolved: onSolved,
    onMiss: onMiss,
  },
);

prepareVoices();
fitScreen();
window.addEventListener("resize", fitScreen);
window.visualViewport?.addEventListener("resize", fitScreen);
renderHud();
renderMascot();
show("screen-start");

$("play").addEventListener("click", onPlay);
$("mute").addEventListener("click", () => {
  state.muted = !state.muted;
  setMuted(state.muted);
  sfx.setMuted(state.muted);
  clips.setMuted(state.muted);
  save();
  renderHud();
});

const grownups = $("grownups");
grownups.addEventListener("pointerdown", startHold, { passive: false });
grownups.addEventListener("pointerup", endHold);
grownups.addEventListener("pointercancel", endHold);

$("back-to-play").addEventListener("click", () => {
  if (!lastWord) {
    show("screen-start");
    return;
  }
  show("screen-game");
  // The puzzle was already solved, and opening this page cancelled the next word.
  if ($("cheer-emoji").classList.contains("joy")) nextRound();
});
$("child-name").addEventListener("input", (event) => {
  const child = current();
  child.name = event.target.value.slice(0, 16);
  saveChild(child);
  $("parent-title").textContent = child.name.trim() || "Buddy";
});
$("child-name").addEventListener("blur", () => {
  const child = current();
  if (!child.name.trim()) {
    child.name = "Buddy";
    saveChild(child);
    $("child-name").value = child.name;
    $("parent-title").textContent = child.name;
  }
});
$("child-name").addEventListener("focus", () => {
  window.setTimeout(() => $("child-name").scrollIntoView({ block: "center" }), 300);
});
$("add-child").addEventListener("click", addChild);
$("remove-child").addEventListener("click", removeChild);
$("music").addEventListener("click", () => {
  state.music = !state.music;
  sfx.setMusic(state.music);
  save();
  renderParent();
});
$("letter-talk").addEventListener("click", () => {
  state.letterTalk = state.letterTalk === "name" ? "sound" : "name";
  save();
  renderParent();
});
$("reset").addEventListener("click", onReset);
$("length-toggles").addEventListener("click", (event) => {
  const button = event.target.closest("[data-length]");
  if (!button) return;
  const length = Number(button.dataset.length);
  const has = state.enabledLengths.includes(length);
  if (has && state.enabledLengths.length === 1) return;
  state.enabledLengths = has
    ? state.enabledLengths.filter((n) => n !== length)
    : [...state.enabledLengths, length].sort();
  const child = current();
  child.stage = stageByIndex(child.stage, state.enabledLengths).index;
  saveChild(child);
  save();
  renderParent();
});

document.addEventListener("contextmenu", (event) => {
  if (event.target.closest("input, textarea")) return;
  event.preventDefault();
});
document.addEventListener("selectstart", (event) => {
  if (event.target.closest("input, textarea")) return;
  event.preventDefault();
});
document.addEventListener("gesturestart", (event) => event.preventDefault());

if ("serviceWorker" in navigator && !debug) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

function onPlay() {
  sfx.setMuted(state.muted);
  clips.setMuted(state.muted);
  sfx.setMusic(state.music);
  sfx.unlock();
  clips.unlock();
  setMuted(state.muted);
  show("screen-game");
  const entry = nextRound({ speak: false });
  // One utterance, started inside this tap, so iOS unlocks the speaker.
  unlockAndSpeak(entry ? `Let's spell. ${entry.say}!` : "Let's spell!");
  document.body.dataset.speech = entry ? `Let's spell. ${entry.say}!` : "Let's spell!";
}

function nextRound(options = {}) {
  window.clearTimeout(nextTimer);
  const child = current();
  const aligned = stageByIndex(child.stage, state.enabledLengths);
  if (aligned.index !== child.stage) {
    child.stage = aligned.index;
    saveChild(child);
  }
  let stage = aligned;
  if (debug && params.has("stage")) stage = stageByIndex(Number(params.get("stage")), state.enabledLengths);
  const roundChild = { ...child, stage: stage.index };
  let { entry } = pickWord(WORDS, roundChild, state.enabledLengths, lastWord);
  if (debug && params.get("word")) {
    const forced = WORDS.find((item) => item.word === params.get("word"));
    if (forced) entry = forced;
  }
  lastWord = entry.word;
  game.setPips(child.streak);
  game.startRound(entry, stage, options);
  preloadNext(roundChild, entry.word);
  renderHud();
  return entry;
}

function preloadNext(roundChild, word) {
  const peek = pickWord(WORDS, roundChild, state.enabledLengths, word);
  if (!peek.entry?.image || peek.entry.word === word) return;
  const img = new Image();
  img.src = peek.entry.image;
}

function onSolved(round) {
  const updated = applyResult(current(), {
    correct: true,
    word: round.entry.word,
    mode: round.stage.mode,
    enabledLengths: state.enabledLengths,
    helped: Boolean(round.helped),
  });
  saveChild(updated);
  game.setPips(updated.streak === 0 ? 3 : updated.streak);
  renderHud(true);
  celebrate();
  if (!(debug && params.has("pause"))) {
    nextTimer = window.setTimeout(() => nextRound(), NEXT_MS);
  }
}

function onMiss(round) {
  const updated = applyResult(current(), {
    correct: false,
    word: round.entry.word,
    mode: round.stage.mode,
    enabledLengths: state.enabledLengths,
  });
  saveChild(updated);
  game.setPips(updated.streak);
  renderHud();
}

function say(text) {
  speakWord(text, clips);
}

function sayLetter(ch) {
  // Sound only, unless a parent switched tile taps to letter names.
  playLetter(ch, state.letterTalk === "name" ? "name" : "sound", clips);
}

function sayHint() {
  playHint(clips);
}

function onCelebrate(lines) {
  const played = celebrateSpeech(lines, clips);
  if (!played && !state.muted) sfx.success();
}

function current() {
  return state.children.find((child) => child.id === state.currentChildId) || state.children[0];
}

function saveChild(next) {
  state.children = state.children.map((child) => (child.id === next.id ? next : child));
  save();
}

function save() {
  saveState(state);
}

function show(id) {
  for (const screen of document.querySelectorAll(".screen")) {
    screen.hidden = screen.id !== id;
  }
  $("grownups").hidden = id === "screen-parent";
  document.body.classList.toggle("playing", id === "screen-game");
}

function renderHud(pop = false) {
  const child = current();
  $("star-count").textContent = String(child.stars);
  $("mute").textContent = state.muted ? "🔇" : "🔊";
  $("mute").setAttribute("aria-label", state.muted ? "Sound is off" : "Sound is on");
  const pill = $("star-pill");
  if (pop) {
    pill.classList.remove("pop");
    void pill.offsetWidth;
    pill.classList.add("pop");
  }
}

function renderMascot() {
  $("mascot").textContent = current().avatar;
}

function startHold(event) {
  if (!$("screen-parent").hidden || event.button > 0) return;
  event.preventDefault();
  try {
    grownups.setPointerCapture(event.pointerId);
  } catch {
    /* pointerup on the button still ends the hold */
  }
  holdStart = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, (now - holdStart) / HOLD_MS);
    grownups.style.setProperty("--p", String(progress));
    grownups.classList.toggle("holding", progress > 0);
    if (progress >= 1) {
      endHold();
      openParent();
      return;
    }
    holdRaf = requestAnimationFrame(tick);
  };
  holdRaf = requestAnimationFrame(tick);
}

function endHold() {
  cancelAnimationFrame(holdRaf);
  grownups.style.setProperty("--p", "0");
  grownups.classList.remove("holding");
}

function openParent() {
  window.clearTimeout(nextTimer);
  renderParent();
  show("screen-parent");
}

function renderParent() {
  const child = current();
  const stage = stageByIndex(child.stage, state.enabledLengths);
  $("parent-title").textContent = child.name || "Buddy";
  $("parent-stars").textContent = `⭐ ${child.stars}`;
  $("parent-level").textContent = stage.label;
  if (document.activeElement !== $("child-name")) $("child-name").value = child.name;

  const known = Object.keys(child.mastered);
  const chips = $("mastered");
  chips.replaceChildren();
  if (!known.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "None yet. A mixed-up word counts once he spells it.";
    chips.appendChild(empty);
  } else {
    for (const word of known.sort()) {
      const entry = WORDS.find((item) => item.word === word);
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = `${entry ? entry.emoji : "⭐"} ${word}`;
      chips.appendChild(chip);
    }
  }

  const switcher = $("child-switch");
  switcher.replaceChildren();
  for (const profile of state.children) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "avatar-btn" + (profile.id === child.id ? " selected" : "");
    button.textContent = profile.avatar;
    button.setAttribute("aria-label", profile.name);
    button.addEventListener("click", () => {
      state.currentChildId = profile.id;
      lastWord = "";
      save();
      renderHud();
      renderMascot();
      renderParent();
    });
    switcher.appendChild(button);
  }

  const picker = $("avatar-pick");
  picker.replaceChildren();
  for (const avatar of AVATARS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "avatar-btn" + (avatar === child.avatar ? " selected" : "");
    button.textContent = avatar;
    button.addEventListener("click", () => {
      const next = current();
      next.avatar = avatar;
      saveChild(next);
      renderMascot();
      renderParent();
    });
    picker.appendChild(button);
  }

  $("add-child").hidden = state.children.length >= 4;
  $("remove-child").hidden = state.children.length < 2;
  for (const button of $("length-toggles").querySelectorAll("[data-length]")) {
    const on = state.enabledLengths.includes(Number(button.dataset.length));
    button.classList.toggle("on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
  $("music").textContent = state.music ? "Quiet music: on" : "Quiet music: off";
  $("music").classList.toggle("on", state.music);
  const names = state.letterTalk === "name";
  $("letter-talk").textContent = names ? "Tile taps: letter names" : "Tile taps: sounds";
  $("letter-talk").classList.toggle("on", names);
  $("reset").textContent = "Reset progress";
  resetArmed = false;
}

function addChild() {
  if (state.children.length >= 4) return;
  const used = new Set(state.children.map((child) => child.avatar));
  const avatar = AVATARS.find((item) => !used.has(item)) || "🐶";
  const child = freshChild({ name: "Pal", avatar });
  state.children.push(child);
  state.currentChildId = child.id;
  lastWord = "";
  save();
  renderHud();
  renderMascot();
  renderParent();
  $("child-name").focus();
}

function removeChild() {
  if (state.children.length < 2) return;
  state.children = state.children.filter((child) => child.id !== state.currentChildId);
  state.currentChildId = state.children[0].id;
  lastWord = "";
  save();
  renderHud();
  renderMascot();
  renderParent();
}

function onReset() {
  if (!resetArmed) {
    resetArmed = true;
    $("reset").textContent = "Tap again to reset";
    window.setTimeout(() => {
      if (!resetArmed) return;
      resetArmed = false;
      $("reset").textContent = "Reset progress";
    }, 2500);
    return;
  }
  const child = resetChild(current());
  saveChild(child);
  lastWord = "";
  game.setPips(0);
  renderHud();
  renderParent();
}

function celebrate() {
  const canvas = $("fx");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  const colors = ["#FF5D73", "#FFD23F", "#3DDC97", "#3DB7FF", "#C58BFF", "#FFFFFF", "#FF8A2A"];
  const parts = [];
  const burst = (cx, cy, count, stars) => {
    const room = 100 - parts.length;
    const n = Math.min(count, Math.max(0, room));
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (3 + Math.random() * 6.5) * dpr;
      parts.push({
        x: cx * dpr,
        y: cy * dpr,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2 * dpr,
        g: 0.09 * dpr,
        color: colors[i % colors.length],
        life: 1,
        spin: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.3,
        w: (6 + Math.random() * 7) * dpr,
        h: (8 + Math.random() * 8) * dpr,
        star: stars && i % 3 === 0,
      });
    }
  };
  burst(w * 0.5, h * 0.34, 40, true);
  let frame = 0;
  const tick = () => {
    frame += 1;
    if (frame === 8) burst(w * 0.12, h * 0.45, 24, false);
    if (frame === 18) burst(w * 0.88, h * 0.42, 24, true);
    if (frame === 36) burst(w * 0.5, h * 0.3, 12, true);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of parts) {
      p.life -= 0.008;
      if (p.life <= 0) continue;
      alive = true;
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.spin += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const rot = (Math.PI * 2 * k) / 5 - Math.PI / 2;
          const method = k ? "lineTo" : "moveTo";
          ctx[method](Math.cos(rot) * p.w, Math.sin(rot) * p.w);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (alive) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  requestAnimationFrame(tick);
}

/** iOS Safari's toolbar changes the visible height. Pin the app to the real window. */
function fitScreen() {
  const height = window.visualViewport?.height || window.innerHeight;
  document.documentElement.style.height = height + "px";
  document.body.style.height = height + "px";
}
