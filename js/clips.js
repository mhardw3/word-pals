/**
 * Short phonics clips and the celebration cheer.
 * Recorded with the Piper Lessac voice from the real phonemes inside words
 * (æ as in cat, ɛ as in bed, ɪ as in pig, ɑ as in dog, ʌ as in sun),
 * then trimmed so stops stay clipped. Web Audio plays them, and the Play
 * tap resumes the audio context so iOS Safari will allow sound.
 */

const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");

export function createClips() {
  let ctx = null;
  let muted = false;
  let current = null;
  const raw = new Map();
  const buffers = new Map();
  let cheer = null;
  let decoding = null;

  function context() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    return ctx;
  }

  function prefetch() {
    const jobs = LETTERS.map((ch) => ["letter:" + ch, `audio/${ch}.mp3`]);
    jobs.push(["cheer", "audio/cheer.mp3"]);
    for (const [key, url] of jobs) {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => {
          if (!buf) return;
          raw.set(key, buf);
          if (ctx) decodeAll();
        })
        .catch(() => {});
    }
  }

  function decodeAll() {
    const ac = context();
    if (!ac) return Promise.resolve();
    decoding = Promise.resolve(decoding).then(async () => {
      for (const ch of LETTERS) {
        const bytes = raw.get("letter:" + ch);
        if (!bytes || buffers.has(ch)) continue;
        try {
          buffers.set(ch, await ac.decodeAudioData(bytes.slice(0)));
        } catch {
          /* skip a clip that will not decode */
        }
      }
      const cheerBytes = raw.get("cheer");
      if (cheerBytes && !cheer) {
        try {
          cheer = await ac.decodeAudioData(cheerBytes.slice(0));
        } catch {
          cheer = null;
        }
      }
    }).catch(() => {});
    return decoding;
  }

  function stop() {
    try {
      current?.stop();
    } catch {
      /* already stopped */
    }
    current = null;
  }

  function playBuffer(buffer, gainValue) {
    const ac = context();
    if (!ac || muted || !buffer) return false;
    ac.resume();
    stop();
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    gain.gain.value = gainValue;
    src.buffer = buffer;
    src.connect(gain);
    gain.connect(ac.destination);
    src.start();
    current = src;
    return true;
  }

  prefetch();

  return {
    setMuted(next) {
      muted = next;
      if (muted) stop();
    },
    /** Call inside the Play tap. */
    unlock() {
      const ac = context();
      if (!ac) return;
      ac.resume();
      const silent = ac.createBuffer(1, 1, 22050);
      const src = ac.createBufferSource();
      src.buffer = silent;
      src.connect(ac.destination);
      src.start();
      decodeAll();
    },
    stop,
    playLetter(ch) {
      const letter = String(ch || "").toLowerCase();
      document.body.dataset.clip = letter;
      return playBuffer(buffers.get(letter), 1);
    },
    /** Play once when the mp3 finishes decoding, if the tap is still current. */
    whenReady(ch, still) {
      const letter = String(ch || "").toLowerCase();
      const go = () => {
        if (still && !still()) return;
        playBuffer(buffers.get(letter), 1);
      };
      if (buffers.has(letter)) go();
      else decodeAll()?.then(go);
    },
    playCheer() {
      if (cheer) return playBuffer(cheer, 0.95);
      decodeAll()?.then(() => {
        if (cheer && !muted) playBuffer(cheer, 0.95);
      });
      return Boolean(raw.get("cheer") || cheer);
    },
  };
}
