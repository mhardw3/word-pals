/** Tiny sounds from Web Audio. No audio files. Music stays off unless a parent turns it on. */

export function createSfx() {
  let ctx = null;
  let muted = false;
  let musicOn = false;
  let timer = 0;
  let step = 0;
  const notes = [262, 294, 330, 392, 440];

  function tone(freq, dur, type, gainValue, when) {
    if (!ctx || muted) return;
    const t = when ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function haltLoop() {
    if (timer) window.clearTimeout(timer);
    timer = 0;
  }

  function startLoop() {
    if (!ctx || muted || !musicOn || timer) return;
    const loop = () => {
      if (!musicOn || muted || !ctx) {
        timer = 0;
        return;
      }
      tone(notes[step % notes.length], 0.85, "sine", 0.025);
      step += 1;
      timer = window.setTimeout(loop, 1600);
    };
    loop();
  }

  return {
    setMuted(next) {
      muted = next;
      if (muted) haltLoop();
      else if (musicOn) startLoop();
    },
    /** Call from the Play tap so iOS allows later sounds. */
    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      ctx.resume();
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
      if (musicOn) startLoop();
    },
    resume() {
      if (ctx) ctx.resume();
    },
    tap() {
      tone(640, 0.07, "triangle", 0.1);
    },
    tryAgain() {
      if (!ctx || muted) return;
      tone(494, 0.12, "sine", 0.05);
      tone(370, 0.16, "sine", 0.045, ctx.currentTime + 0.09);
    },
    success() {
      if (!ctx || muted) return;
      const now = ctx.currentTime;
      [523, 659, 784].forEach((freq, i) => tone(freq, 0.11, "sine", 0.045, now + i * 0.06));
    },
    setMusic(on) {
      musicOn = Boolean(on);
      if (musicOn) startLoop();
      else haltLoop();
    },
  };
}
