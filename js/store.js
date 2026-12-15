/** Progress lives on the phone. No account and no server. */

import { freshState, normalizeState } from "./logic.js";

const KEY = "wordpals.v1";

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return freshState();
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}
