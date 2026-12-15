/**
 * The spelling board.
 *
 * Two ways to play, both on touch:
 *   Tap a tile and it flies into the next empty slot. Tap a placed tile to send it back.
 *   Drag a tile into a chosen slot (or back down to the tray). A filled slot swaps.
 *
 * A finger that barely moves is a tap. A finger that travels is a drag.
 * iOS will treat a touch as a scroll unless touch-action is none, so the board sets that.
 */

import { hintStep, placementIsCorrect, scrambleWord } from "./logic.js";

const COLORS = ["#FF4F6D", "#FF8A2A", "#F0B400", "#2FCB57", "#12BFA0", "#2F9BFF", "#6A6DFF", "#C45CFF", "#FF5CAD", "#FF5A3C"];

function colorFor(ch) {
  const index = ch.toLowerCase().charCodeAt(0) - 97;
  return COLORS[(index + 3) % COLORS.length];
}

const TAP_SLOP = 14;

function spokenLine(entry) {
  const raw = String(entry.pronounce || entry.say || entry.word || "").trim();
  if (!raw) return "";
  return /[!?.]$/.test(raw) ? raw : `${raw}!`;
}

export function createGame(els, hooks) {
  let round = null;
  let drag = null;
  let locked = false;
  let lastTouchAt = 0;

  els.board.addEventListener("pointerdown", onPointerDown, { passive: false });
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
  els.hear.addEventListener("click", () => {
    if (!round || locked) return;
    hooks.speak(spokenLine(round.entry));
  });

  function startRound(entry, stage, options = {}) {
    clearDrag();
    locked = false;
    const tiles = scrambleWord(entry.word, stage.mode);
    round = {
      entry,
      stage,
      tiles,
      slots: Array(entry.word.length).fill(null),
      ghosts: stage.ghosts,
      misses: 0,
    };
    showArt(entry);
    els.board.dataset.letters = String(entry.word.length);
    els.board.dataset.word = entry.word;
    els.board.dataset.mode = stage.mode;
    els.slots.classList.remove("wiggle");
    if (els.cheer) {
      els.cheer.hidden = true;
      els.cheer.classList.remove("go", "joy");
    }
    render();
    if (options.speak !== false) hooks.speak(entry.say);
    return entry;
  }

  function setPips(streak) {
    [...els.pips.children].forEach((pip, i) => {
      pip.classList.toggle("on", i < streak);
    });
  }

  function showArt(entry) {
    if (els.emoji) els.emoji.textContent = entry.emoji;
    if (els.sky) els.sky.className = `sky scene-${entry.scene || "home"}`;
    if (!els.picture) return;
    const src = entry.image || "";
    els.picture.classList.remove("show");
    els.picture.onload = () => {
      if (els.picture.getAttribute("src") === src) els.picture.classList.add("show");
    };
    els.picture.alt = entry.say || "";
    if (src) els.picture.src = src;
  }

  function render() {
    els.slots.replaceChildren();
    els.tray.replaceChildren();
    round.slots.forEach((_, index) => {
      const slot = document.createElement("div");
      slot.className = "slot";
      slot.dataset.index = String(index);
      if (round.ghosts) {
        const ghost = document.createElement("span");
        ghost.className = "ghost";
        ghost.textContent = round.entry.word[index].toUpperCase();
        slot.appendChild(ghost);
      }
      els.slots.appendChild(slot);
    });
    for (const tile of round.tiles) {
      els.tray.appendChild(makeTile(tile));
    }
    refreshFilled();
  }

  function makeTile(tile) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.dataset.id = tile.id;
    button.textContent = tile.ch.toUpperCase();
    button.style.background = colorFor(tile.ch);
    button.setAttribute("aria-label", tile.ch.toUpperCase());
    return button;
  }

  function tileEl(id) {
    return els.board.querySelector(`.tile[data-id="${CSS.escape(id)}"]`);
  }

  function onPointerDown(event) {
    if (locked || !event.isPrimary || event.button > 0) return;
    // iOS follows a touch with a fake mouse pointer. That second event is not a new tap.
    if (event.pointerType === "touch") lastTouchAt = performance.now();
    if (event.pointerType === "mouse" && performance.now() - lastTouchAt < 700) return;
    const tile = event.target.closest?.(".tile");
    if (!tile || !els.board.contains(tile) || tile.classList.contains("flying")) return;
    event.preventDefault();
    drag = {
      id: tile.dataset.id,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      tile,
    };
    try {
      tile.setPointerCapture(event.pointerId);
    } catch {
      /* capture is a convenience; the window listeners still see the gesture */
    }
    const found = round?.tiles.find((item) => item.id === tile.dataset.id);
    if (found) hooks.onPick(found.ch);
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
    event.preventDefault();
    if (!drag.moved) beginDrag(event);
    moveGhost(event);
    highlightSlot(slotAtPoint(event.clientX, event.clientY));
  }

  function onPointerUp(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    finishGesture(event.clientX, event.clientY);
  }

  function onPointerCancel(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    clearDrag();
  }

  function beginDrag(event) {
    drag.moved = true;
    const rect = drag.tile.getBoundingClientRect();
    drag.offsetX = event.clientX - rect.left;
    drag.offsetY = event.clientY - rect.top;
    drag.tile.classList.add("dragging");
    const ghost = drag.tile.cloneNode(true);
    ghost.className = "tile ghost-tile";
    ghost.style.width = rect.width + "px";
    ghost.style.height = rect.height + "px";
    document.body.appendChild(ghost);
    drag.ghost = ghost;
  }

  function moveGhost(event) {
    if (!drag.ghost) return;
    drag.ghost.style.left = event.clientX - drag.offsetX + "px";
    drag.ghost.style.top = event.clientY - drag.offsetY + "px";
  }

  function finishGesture(x, y) {
    const info = drag;
    const fromRect = info.moved && info.ghost ? info.ghost.getBoundingClientRect() : info.tile.getBoundingClientRect();
    clearDrag();
    hooks.sfx.resume();
    if (!info.moved) {
      tapTile(info.id, fromRect);
      return;
    }
    // A finger on a slot wins. The tray wins over the fuzzy area around a slot,
    // so dragging a letter back down actually puts it back.
    const slot = slotAtPoint(x, y, 0);
    const nearSlot = slot || slotAtPoint(x, y, 18);
    const tray = pointInTray(x, y);
    if (slot) {
      placeInSlot(info.id, Number(slot.dataset.index), fromRect);
      return;
    }
    if (tray) {
      returnToTray(info.id, fromRect);
      return;
    }
    if (nearSlot) placeInSlot(info.id, Number(nearSlot.dataset.index), fromRect);
  }

  function tapTile(id, fromRect) {
    const placedAt = round.slots.indexOf(id);
    if (placedAt >= 0) {
      returnToTray(id, fromRect);
      return;
    }
    const empty = round.slots.indexOf(null);
    if (empty < 0) return;
    placeInSlot(id, empty, fromRect);
  }

  function placeInSlot(id, index, fromRect, fromAuto = false) {
    if (round.slots[index] === id) return;
    const from = round.slots.indexOf(id);
    const occupant = round.slots[index];
    if (from >= 0) round.slots[from] = null;
    round.slots[index] = id;
    if (occupant && occupant !== id && from >= 0) round.slots[from] = occupant;
    const moved = [id];
    if (occupant && occupant !== id) moved.push(occupant);
    animateAll(moved, id, fromRect);
    hooks.sfx.tap();
    afterPlacement(fromAuto);
  }

  function returnToTray(id, fromRect) {
    const from = round.slots.indexOf(id);
    if (from < 0) return;
    round.slots[from] = null;
    animateAll([id], null, fromRect);
    hooks.sfx.tap();
  }

  function animateAll(ids, actedId, fromRect) {
    ids.forEach((id) => {
      const start = id === actedId ? fromRect : tileEl(id)?.getBoundingClientRect();
      moveTile(id, start);
    });
  }

  function moveTile(id, fromRect) {
    const tile = tileEl(id);
    if (!tile) return;
    const slotIndex = round.slots.indexOf(id);
    const target = slotIndex >= 0 ? els.slots.children[slotIndex] : els.tray;
    if (tile.parentElement === target) return;
    if (slotIndex < 0) insertInTrayOrder(tile);
    else target.appendChild(tile);
    refreshFilled();
    if (!fromRect) return;
    const last = tile.getBoundingClientRect();
    const dx = fromRect.left - last.left;
    const dy = fromRect.top - last.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    tile.classList.add("flying");
    tile.style.transition = "none";
    tile.style.transform = `translate(${dx}px, ${dy}px)`;
    requestAnimationFrame(() => {
      tile.style.transition = "transform 260ms cubic-bezier(.2,.8,.2,1)";
      tile.style.transform = "translate(0px, 0px)";
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        tile.style.transition = "";
        tile.style.transform = "";
        tile.classList.remove("flying");
      };
      tile.addEventListener("transitionend", done);
      // iOS sometimes skips transitionend. Don't leave the tile stuck.
      window.setTimeout(done, 340);
    });
  }

  function insertInTrayOrder(tile) {
    const order = round.tiles.map((item) => item.id);
    const mine = order.indexOf(tile.dataset.id);
    const before = [...els.tray.querySelectorAll(".tile")].find((el) => order.indexOf(el.dataset.id) > mine);
    if (before) els.tray.insertBefore(tile, before);
    else els.tray.appendChild(tile);
  }

  function afterPlacement(fromAuto = false) {
    if (round.slots.some((id) => id == null)) return;
    if (placementIsCorrect(round.slots, round.tiles, round.entry.word)) {
      win();
      return;
    }
    // An automatic letter that still leaves the word unfinished is not a new miss.
    if (fromAuto) return;
    round.misses += 1;
    hooks.sfx.tryAgain();
    els.slots.classList.remove("wiggle");
    void els.slots.offsetWidth;
    els.slots.classList.add("wiggle");
    clearPulses();
    popFirstWrong();
    const step = hintStep(round.misses, Boolean(round.stage.ghosts));
    const index = nextTargetIndex();
    if (step === "pulse" || step === "ghost") glowTarget(index, step === "ghost");
    if (step === "place" && index >= 0) {
      round.helped = true;
      autoPlace(index);
      if (locked) return;
    }
    hooks.speakHint(step, index >= 0 ? round.entry.word[index] : "");
    hooks.onMiss(round);
  }

  function win() {
    locked = true;
    if (els.cheer) {
      els.cheer.hidden = false;
      els.cheer.textContent = round.entry.emoji;
      els.cheer.classList.remove("go", "joy");
      void els.cheer.offsetWidth;
      els.cheer.classList.add("go", "joy");
    }
    const lines = [spokenLine(round.entry)];
    if (round.entry.sound) lines.push(spokenLine({ say: round.entry.sound }));
    hooks.onCelebrate(lines);
    hooks.onSolved(round);
  }

  function nextTargetIndex() {
    const byId = new Map(round.tiles.map((tile) => [tile.id, tile.ch]));
    for (let i = 0; i < round.slots.length; i++) {
      const id = round.slots[i];
      if (!id || byId.get(id) !== round.entry.word[i]) return i;
    }
    return -1;
  }

  /** The first letter that doesn't match pops back so the child can try that spot. */
  function popFirstWrong() {
    const byId = new Map(round.tiles.map((tile) => [tile.id, tile.ch]));
    for (let i = 0; i < round.slots.length; i++) {
      const id = round.slots[i];
      if (!id || byId.get(id) === round.entry.word[i]) continue;
      const fromRect = tileEl(id)?.getBoundingClientRect();
      round.slots[i] = null;
      moveTile(id, fromRect);
      return;
    }
  }

  function glowTarget(index, withGhost) {
    if (index < 0) return;
    const slot = els.slots.children[index];
    const tile = tileEl(String(index));
    slot?.classList.add("pulse");
    if (tile) {
      tile.classList.remove("pulse");
      void tile.offsetWidth;
      tile.classList.add("pulse");
    }
    if (withGhost) ensureGhost(index);
  }

  function ensureGhost(index) {
    const slot = els.slots.children[index];
    if (!slot || slot.querySelector(".ghost")) return;
    const ghost = document.createElement("span");
    ghost.className = "ghost strong";
    ghost.textContent = round.entry.word[index].toUpperCase();
    slot.prepend(ghost);
    refreshFilled();
  }

  function autoPlace(index) {
    const id = String(index);
    const fromRect = tileEl(id)?.getBoundingClientRect();
    placeInSlot(id, index, fromRect, true);
  }

  function clearPulses() {
    els.board.querySelectorAll(".pulse").forEach((el) => el.classList.remove("pulse"));
  }

  function refreshFilled() {
    [...els.slots.children].forEach((slot) => {
      slot.classList.toggle("filled", Boolean(slot.querySelector(".tile")));
    });
  }

  function slotAtPoint(x, y, slop = 16) {
    let best = null;
    let bestDist = Infinity;
    for (const slot of els.slots.children) {
      const rect = slot.getBoundingClientRect();
      if (x < rect.left - slop || x > rect.right + slop || y < rect.top - slop || y > rect.bottom + slop) continue;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = (x - cx) ** 2 + (y - cy) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = slot;
      }
    }
    return best;
  }

  function pointInTray(x, y) {
    const rect = els.tray.getBoundingClientRect();
    return y > rect.top - 8 && y < rect.bottom + 36 && x > rect.left - 16 && x < rect.right + 16;
  }

  function highlightSlot(slot) {
    for (const el of els.slots.children) el.classList.toggle("hot", el === slot);
  }

  function clearDrag() {
    highlightSlot(null);
    if (!drag) return;
    drag.tile?.classList.remove("dragging");
    drag.ghost?.remove();
    drag = null;
  }

  return { startRound, setPips };
}
