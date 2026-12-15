/**
 * The only place that starts speech or a letter clip.
 * One tap schedules one sound. Duplicate pointer/click events inside 250ms
 * are ignored. Stale timers and onend handlers check a token before they
 * do anything, so a letter can never play twice from one tap.
 *
 * iOS Safari drops a speak() that follows cancel() immediately, so a new
 * utterance waits about 70ms. The first Play-tap utterance is synchronous,
 * which is what unlocks speech on iPhone.
 */

import { PHONEMES } from "./phonemes.js";

const DEBOUNCE_MS = 250;
const IOS_GAP_MS = 70;

let voice = null;
let primed = false;
let muted = false;
let token = 0;
let timer = 0;
let lastAt = 0;
let lastKey = "";
let sounds = 0;

function synth() {
  return window.speechSynthesis || null;
}

function scoreVoice(item) {
  const name = item.name.toLowerCase();
  const lang = (item.lang || "").toLowerCase();
  if (!lang.startsWith("en")) return -1;
  let score = lang === "en-us" ? 8 : 2;
  if (/samantha/.test(name)) score += 40;
  if (/\bava\b/.test(name)) score += 36;
  if (/allison/.test(name)) score += 34;
  if (/karen/.test(name)) score += 28;
  if (/premium|enhanced|natural/.test(name)) score += 12;
  if (/compact|novelty|whisper|bells|albert|zarvox|trinoids|boing|bad news|bahh|jester|organ|cellos|superstar/.test(name)) score -= 40;
  if (item.localService) score += 3;
  return score;
}

function pickVoice() {
  const engine = synth();
  if (!engine) return;
  const ranked = engine.getVoices().map((item) => ({ item, score: scoreVoice(item) })).filter((row) => row.score >= 0);
  ranked.sort((a, b) => b.score - a.score);
  voice = ranked[0]?.item || null;
}

export function prepareVoices() {
  pickVoice();
  synth()?.addEventListener?.("voiceschanged", pickVoice);
  window.setInterval(() => {
    const engine = synth();
    if (engine?.speaking && !engine.paused) {
      engine.pause();
      engine.resume();
    }
  }, 10000);
}

export function setMuted(next) {
  muted = next;
  if (muted) stopAll(null);
}

function note(kind) {
  sounds += 1;
  document.body.dataset.sounds = String(sounds);
  document.body.dataset.lastSound = kind;
}

/** Stop speech and any letter clip. Returns the new token. */
function stopAll(clips) {
  token += 1;
  window.clearTimeout(timer);
  clips?.stop();
  try {
    synth()?.cancel();
  } catch {
    /* ignore */
  }
  return token;
}

function utterance(text, rate) {
  const line = new SpeechSynthesisUtterance(text);
  line.lang = "en-US";
  line.rate = rate;
  line.pitch = 1;
  line.volume = 1;
  if (voice) line.voice = voice;
  return line;
}

/**
 * Speak one utterance. After the first unlock, cancel and wait so iOS
 * actually says the new line. onend does nothing unless this token is current.
 */
function speakOnce(text, my, rate, onend) {
  const engine = synth();
  if (!engine || muted || !text || my !== token) return;
  pickVoice();
  const run = () => {
    if (my !== token || muted) return;
    const line = utterance(text, rate);
    line.onend = () => {
      if (my === token && onend) onend();
    };
    line.onerror = () => {};
    try {
      engine.speak(line);
    } catch {
      /* a broken engine should not throw into the game */
    }
  };
  if (!primed) {
    primed = true;
    run();
    return;
  }
  try {
    engine.cancel();
  } catch {
    /* ignore */
  }
  timer = window.setTimeout(run, IOS_GAP_MS);
}

/** First line of the visit. Must run inside the Play tap, with no delay. */
export function unlockAndSpeak(text) {
  primed = true;
  const my = stopAll(null);
  if (muted || !text) return;
  note("unlock");
  const engine = synth();
  if (!engine) return;
  pickVoice();
  try {
    engine.speak(utterance(text, 0.85));
  } catch {
    /* ignore */
  }
  void my;
}

/**
 * Exactly one letter sound. Same letter again inside 250ms is a duplicate
 * event (touch plus click, or a second pointer) and is ignored.
 * mode "name" says the letter name once. Otherwise the phonics clip plays
 * once. The spoken fallback is a single syllable, never "sss" or "S S S".
 */
export function playLetter(ch, mode, clips) {
  const key = String(ch || "").toLowerCase();
  if (!/^[a-z]$/.test(key)) return false;
  const now = performance.now();
  if (key === lastKey && now - lastAt < DEBOUNCE_MS) return false;
  lastAt = now;
  lastKey = key;
  const my = stopAll(clips);
  document.body.dataset.speech = mode === "name" ? key.toUpperCase() : (PHONEMES[key] || key);
  if (mode === "name") {
    note("name:" + key);
    speakOnce(key.toUpperCase(), my, 0.85);
    return true;
  }
  // Tile taps never speak the letter name, and never send "sss" to iOS speech.
  if (clips?.playLetter(key)) {
    note("clip:" + key);
    return true;
  }
  clips?.whenReady(key, () => token === my && !muted);
  note("clip:" + key);
  return true;
}

/** One encouraging line. It does not also queue a letter clip. */
export function playHint(clips) {
  const my = stopAll(clips);
  document.body.dataset.speech = "You can do it!";
  note("hint");
  speakOnce("You can do it!", my, 0.85);
}

/** Hear-again and other single phrases. */
export function speakWord(text, clips) {
  const my = stopAll(clips);
  document.body.dataset.speech = text || "";
  note("word");
  speakOnce(text, my, 0.85);
}

/**
 * Cheer clip, then the word, then the animal sound. Each step checks the
 * token, so a new tap cannot leave a second copy running.
 */
export function celebrateSpeech(lines, clips) {
  const my = stopAll(clips);
  const phrase = lines.filter(Boolean);
  document.body.dataset.speech = phrase.join(" ");
  const played = !muted && clips?.playCheer();
  if (played) note("cheer");
  const sayRest = () => {
    if (my !== token || !phrase.length) return;
    speakOnce(phrase[0], my, 0.85, () => {
      if (my !== token || !phrase[1]) return;
      speakOnce(phrase[1], my, 0.85);
    });
  };
  if (!primed) {
    primed = true;
    sayRest();
    return played;
  }
  // The cheer peaks in the first second. The word starts after that roar.
  timer = window.setTimeout(sayRest, played ? 1800 : IOS_GAP_MS);
  return played;
}
