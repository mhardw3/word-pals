/**
 * Letter sounds written the way iOS Safari's English voice actually says them.
 * Short vowels stay short (ah, eh, ih, aw, uh). Continuants are held (fff, mmm).
 * Stops get a tiny vowel so they are audible (buh, kuh, tuh) instead of silent.
 */

export const PHONEMES = {
  a: "ah",
  b: "buh",
  c: "kuh",
  d: "duh",
  e: "eh",
  f: "fah",
  g: "guh",
  h: "hah",
  i: "ih",
  j: "juh",
  k: "kuh",
  l: "lah",
  m: "mah",
  n: "nah",
  o: "aw",
  p: "puh",
  q: "kwuh",
  r: "rah",
  s: "sah",
  t: "tuh",
  u: "uh",
  v: "vah",
  w: "wuh",
  x: "kuss",
  y: "yuh",
  z: "zah",
};

/** "both" says the letter name, then the sound: "C, kuh". "sound" is only "kuh". */
export function letterLine(ch, mode = "both") {
  const letter = String(ch || "").toLowerCase();
  const sound = PHONEMES[letter] || letter;
  if (mode === "sound") return sound;
  return `${letter.toUpperCase()}, ${sound}`;
}
