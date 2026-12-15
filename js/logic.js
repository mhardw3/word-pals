/**
 * Spelling rules, difficulty, and progress. No DOM, so this file is easy to test.
 *
 * Stages get harder on their own: letters in order, then a light mix, then a real
 * scramble, then longer words. Three correct answers in a row move up. Two misses
 * ease back one step. Stars are only added, never taken away.
 */

export const STAGES = [
  { length: 3, mode: "trace", ghosts: true, label: "3 letters, already in order" },
  { length: 3, mode: "light", ghosts: true, label: "3 letters, gently mixed" },
  { length: 3, mode: "full", ghosts: false, label: "3 letters, mixed up" },
  { length: 4, mode: "light", ghosts: true, label: "4 letters, gently mixed" },
  { length: 4, mode: "full", ghosts: false, label: "4 letters, mixed up" },
];

/** First words, in a friendly order, before the list is shuffled. */
export const STARTERS = ["cat", "dog", "sun", "hat", "pig", "cow", "bee", "bug", "box", "cup", "car", "bus"];

export const AVATARS = ["🐶", "🐱", "🐻", "🦁", "🐸", "🐵", "🐼", "🦊", "🐯", "🐮", "🐷", "🐰"];

const ADVANCE_STREAK = 3;
const EASE_AFTER_MISSES = 2;

export function freshChild(partial = {}) {
  return {
    id: partial.id || "c" + Math.random().toString(36).slice(2, 8),
    name: partial.name || "Buddy",
    avatar: partial.avatar || "🐶",
    stars: partial.stars || 0,
    streak: partial.streak || 0,
    wrongStreak: partial.wrongStreak || 0,
    stage: partial.stage || 0,
    mastered: partial.mastered ? { ...partial.mastered } : {},
    rounds: partial.rounds || 0,
  };
}

export function freshState() {
  const child = freshChild({ id: "1", name: "Buddy", avatar: "🐶" });
  return {
    version: 1,
    muted: false,
    music: false,
    letterTalk: "sound",
    enabledLengths: [3, 4],
    currentChildId: child.id,
    children: [child],
  };
}

export function normalizeState(raw) {
  const base = freshState();
  if (!raw || typeof raw !== "object") return base;
  const children = Array.isArray(raw.children) && raw.children.length
    ? raw.children.slice(0, 4).map((c, i) => ({
      ...freshChild({ id: String(c.id || i + 1) }),
      name: cleanName(c.name),
      avatar: typeof c.avatar === "string" && c.avatar ? c.avatar : "🐶",
      stars: clampInt(c.stars, 0, 100000),
      streak: clampInt(c.streak, 0, 100),
      wrongStreak: clampInt(c.wrongStreak, 0, 100),
      stage: clampInt(c.stage, 0, STAGES.length - 1),
      mastered: cleanMastered(c.mastered),
      rounds: clampInt(c.rounds, 0, 100000),
    }))
    : base.children;
  const enabled = Array.isArray(raw.enabledLengths)
    ? [3, 4].filter((n) => raw.enabledLengths.includes(n))
    : [3, 4];
  const currentChildId = children.some((c) => c.id === String(raw.currentChildId))
    ? String(raw.currentChildId)
    : children[0].id;
  return {
    version: 1,
    muted: Boolean(raw.muted),
    music: Boolean(raw.music),
    letterTalk: raw.letterTalk === "name" ? "name" : "sound",
    enabledLengths: enabled.length ? enabled : [3],
    currentChildId,
    children,
  };
}

function cleanName(name) {
  if (typeof name !== "string") return "Buddy";
  const trimmed = name.trim().slice(0, 16);
  return trimmed || "Buddy";
}

function cleanMastered(mastered) {
  if (!mastered || typeof mastered !== "object") return {};
  const out = {};
  for (const key of Object.keys(mastered)) {
    if (/^[a-z]+$/.test(key) && mastered[key]) out[key] = true;
  }
  return out;
}

function clampInt(n, min, max) {
  const v = Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.round(v)));
}

export function stageByIndex(index, enabledLengths) {
  const lengths = enabledLengths && enabledLengths.length ? enabledLengths : [3];
  const start = clampInt(index, 0, STAGES.length - 1);
  for (let n = 0; n < STAGES.length; n++) {
    const i = (start + n) % STAGES.length;
    if (lengths.includes(STAGES[i].length)) return { ...STAGES[i], index: i };
  }
  return { ...STAGES[0], index: 0 };
}

export function nextStageIndex(index, enabledLengths) {
  const lengths = enabledLengths && enabledLengths.length ? enabledLengths : [3];
  for (let i = index + 1; i < STAGES.length; i++) {
    if (lengths.includes(STAGES[i].length)) return i;
  }
  return index;
}

export function prevStageIndex(index, enabledLengths) {
  const lengths = enabledLengths && enabledLengths.length ? enabledLengths : [3];
  for (let i = index - 1; i >= 0; i--) {
    if (lengths.includes(STAGES[i].length)) return i;
  }
  return index;
}

/**
 * trace: tiles stay in spelling order so the child can tap along the ghosts.
 * light: two neighboring letters trade places.
 * full:  shuffled, and not left already solved (unless every letter is the same).
 * Tile ids are the original positions, so repeated letters (bee, book) stay distinct.
 */
export function scrambleWord(word, mode, rng = Math.random) {
  const tiles = [...word].map((ch, i) => ({ id: String(i), ch }));
  if (mode === "trace" || tiles.length < 2) return tiles;
  if (mode === "light") {
    const i = Math.floor(rng() * (tiles.length - 1));
    swap(tiles, i, i + 1);
    if (spelled(tiles) === word) swap(tiles, 0, tiles.length - 1);
    return tiles;
  }
  for (let attempt = 0; attempt < 10; attempt++) {
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      swap(tiles, i, j);
    }
    if (spelled(tiles) !== word) return tiles;
  }
  return tiles;
}

function swap(arr, i, j) {
  const tmp = arr[i];
  arr[i] = arr[j];
  arr[j] = tmp;
}

function spelled(tiles) {
  return tiles.map((t) => t.ch).join("");
}

/**
 * Help gets stronger the longer a word stays unsolved.
 * 1 miss: encouragement only.
 * 2 misses: glow the next letter and its slot.
 * 3 misses: show that ghost letter, unless ghosts are already on.
 * after that: place one correct letter for him.
 */
export function hintStep(misses, ghostsAlready) {
  if (misses < 2) return "encourage";
  if (misses === 2) return "pulse";
  if (misses === 3 && !ghostsAlready) return "ghost";
  return "place";
}

export function placementIsCorrect(slots, tiles, word) {
  if (!slots.length || slots.some((id) => id == null)) return false;
  const byId = new Map(tiles.map((t) => [t.id, t.ch]));
  return slots.map((id) => byId.get(id)).join("") === word;
}

/**
 * @param child current profile
 * @param correct whether this finished attempt was right
 * @param word the spelling
 * @param mode trace | light | full
 * @param enabledLengths which word lengths the parent left on
 */
export function applyResult(child, { correct, word, mode, enabledLengths, helped = false }) {
  const next = { ...child, mastered: { ...child.mastered } };
  if (correct) {
    next.stars += 1;
    next.streak += 1;
    next.wrongStreak = 0;
    next.rounds += 1;
    // Tracing letters that are already in order is practice. A real mix counts as mastered.
    // A word finished by an automatic letter stays practice, and still earns a star.
    if ((mode === "light" || mode === "full") && !helped) next.mastered[word] = true;
    if (next.streak >= ADVANCE_STREAK) {
      next.stage = nextStageIndex(next.stage, enabledLengths);
      next.streak = 0;
    }
  } else {
    next.streak = 0;
    next.wrongStreak += 1;
    if (next.wrongStreak >= EASE_AFTER_MISSES) {
      next.stage = prevStageIndex(next.stage, enabledLengths);
      next.wrongStreak = 0;
    }
  }
  return next;
}

export function pickWord(words, child, enabledLengths, lastWord, rng = Math.random) {
  const stage = stageByIndex(child.stage, enabledLengths);
  if (stage.length === 3 && (child.rounds || 0) < STARTERS.length + 4) {
    const starter = STARTERS.find((w) => w !== lastWord && !child.mastered[w]);
    const entry = starter && words.find((item) => item.word === starter);
    if (entry) return { entry, stage };
  }
  const pool = words.filter((item) => item.word.length === stage.length && item.word !== lastWord);
  const fresh = pool.filter((item) => !child.mastered[item.word]);
  let source = fresh.length ? fresh : pool;
  if (!source.length) {
    source = words.filter((item) => enabledLengths.includes(item.word.length) && item.word !== lastWord);
  }
  if (!source.length) source = words;
  const entry = source[Math.floor(rng() * source.length)];
  return { entry, stage };
}

export function resetChild(child) {
  return freshChild({ id: child.id, name: child.name, avatar: child.avatar });
}
