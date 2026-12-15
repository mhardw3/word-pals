/* Offline cache. Bump CACHE when you change the app so phones pick up the new files. */
const CACHE = "word-pals-v7";

const ASSETS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./manifest.webmanifest",
  "./sw.js",
  "./js/clips.js",
  "./js/game.js",
  "./js/logic.js",
  "./js/main.js",
  "./js/phonemes.js",
  "./js/sfx.js",
  "./js/speech.js",
  "./js/store.js",
  "./js/words.js",
  "./fonts/fredoka-latin-700.woff2",
  "./fonts/luckiest-guy-latin-400.woff2",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./images/ant.jpg",
  "./images/baby.jpg",
  "./images/ball.jpg",
  "./images/bear.jpg",
  "./images/bed.jpg",
  "./images/bee.jpg",
  "./images/bike.jpg",
  "./images/bird.jpg",
  "./images/boat.jpg",
  "./images/book.jpg",
  "./images/box.jpg",
  "./images/boy.jpg",
  "./images/bug.jpg",
  "./images/bus.jpg",
  "./images/cake.jpg",
  "./images/car.jpg",
  "./images/cat.jpg",
  "./images/cow.jpg",
  "./images/cup.jpg",
  "./images/dad.jpg",
  "./images/dog.jpg",
  "./images/duck.jpg",
  "./images/egg.jpg",
  "./images/fish.jpg",
  "./images/fox.jpg",
  "./images/frog.jpg",
  "./images/hat.jpg",
  "./images/hen.jpg",
  "./images/key.jpg",
  "./images/lion.jpg",
  "./images/mom.jpg",
  "./images/moon.jpg",
  "./images/owl.jpg",
  "./images/pie.jpg",
  "./images/pig.jpg",
  "./images/rain.jpg",
  "./images/star.jpg",
  "./images/sun.jpg",
  "./images/toy.jpg",
  "./images/tree.jpg",
  "./audio/a.mp3",
  "./audio/b.mp3",
  "./audio/c.mp3",
  "./audio/cheer.mp3",
  "./audio/d.mp3",
  "./audio/e.mp3",
  "./audio/f.mp3",
  "./audio/g.mp3",
  "./audio/h.mp3",
  "./audio/i.mp3",
  "./audio/j.mp3",
  "./audio/k.mp3",
  "./audio/l.mp3",
  "./audio/m.mp3",
  "./audio/n.mp3",
  "./audio/o.mp3",
  "./audio/p.mp3",
  "./audio/q.mp3",
  "./audio/r.mp3",
  "./audio/s.mp3",
  "./audio/t.mp3",
  "./audio/u.mp3",
  "./audio/v.mp3",
  "./audio/w.mp3",
  "./audio/x.mp3",
  "./audio/y.mp3",
  "./audio/z.mp3"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && new URL(request.url).origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
