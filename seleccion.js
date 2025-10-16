// seleccion.js
(() => {
  const LONG_PRESS_MS = 350;     // tiempo para considerar “pulsación larga”
  const MOVE_TOLERANCE = 12;     // tolerancia de movimiento en px para no cancelar el long-press

  const gallery = document.querySelector('.album-gallery');
  if (!gallery) return;

  // Barra de selección (X = limpiar selección)
  const bar = document.createElement('div');
  bar.className = 'selection-bar';
  bar.innerHTML = `
    <button type="button" class="selection-bar__delete" aria-label="Limpiar selección">✕</button>
    <div class="selection-bar__count" aria-live="polite">0 seleccionadas</div>
    <div style="width:38px;height:38px"></div>
  `;
  document.body.appendChild(bar);

  const deleteBtn = bar.querySelector('.selection-bar__delete');
  const countEl   = bar.querySelector('.selection-bar__count');

  let selectionMode = false;
  const selected = new Set(); // guarda <img> seleccionadas

  function updateCount() {
    const n = selected.size;
    countEl.textContent = n === 1 ? '1 seleccionada' : `${n} seleccionadas`;
  }

  function ensureSelectionMode() {
    if (selectionMode) return;
    selectionMode = true;
    document.body.classList.add('selecting');
  }

  function exitSelectionMode() {
    selectionMode = false;
    document.body.classList.remove('selecting');
  }

  function maybeExitSelectionMode() {
    if (selectionMode && selected.size === 0) exitSelectionMode();
  }

  function vibrate(ms = 10) {
    try { navigator.vibrate && navigator.vibrate(ms); } catch(_) {}
  }

  function toggleImage(img) {
    if (selected.has(img)) {
      selected.delete(img);
      img.classList.remove('is-selected');
      img.setAttribute('aria-pressed', 'false');
    } else {
      selected.add(img);
      img.classList.add('is-selected');
      img.setAttribute('aria-pressed', 'true');
    }
    updateCount();
    maybeExitSelectionMode();
  }

  // ✕ ahora SOLO deselecciona (no borra, no pregunta)
  deleteBtn.addEventListener('click', () => {
    if (selected.size === 0) {
      exitSelectionMode();
      return;
    }
    selected.forEach(img => {
      img.classList.remove('is-selected');
      img.setAttribute('aria-pressed', 'false');
    });
    selected.clear();
    updateCount();
    exitSelectionMode();
    vibrate(8);
  });

  const state = new WeakMap(); // img -> {timer, startX, startY, longTriggered}

  gallery.addEventListener('pointerdown', (ev) => {
    const img = ev.target.closest('.album-img');
    if (!img) return;

    if (ev.pointerType !== 'touch' && ev.pointerType !== 'pen') return;

    img.setPointerCapture?.(ev.pointerId);

    const info = {
      timer: null,
      startX: ev.clientX,
      startY: ev.clientY,
      longTriggered: false
    };
    state.set(img, info);

    info.timer = setTimeout(() => {
      info.longTriggered = true;
      ensureSelectionMode();
      toggleImage(img);
      vibrate(15);
    }, LONG_PRESS_MS);
  });

  gallery.addEventListener('pointermove', (ev) => {
    const img = ev.target.closest('.album-img');
    if (!img) return;
    const info = state.get(img);
    if (!info || info.longTriggered) return;

    const dx = Math.abs(ev.clientX - info.startX);
    const dy = Math.abs(ev.clientY - info.startY);
    if (dx > MOVE_TOLERANCE || dy > MOVE_TOLERANCE) {
      clearTimeout(info.timer);
      info.timer = null;
      state.delete(img);
    }
  });

  const clearTimers = (img) => {
    const info = state.get(img);
    if (!info) return;
    if (info.timer) clearTimeout(info.timer);
    state.delete(img);
  };

  gallery.addEventListener('pointerup', (ev) => {
    const img = ev.target.closest('.album-img');
    if (!img) return;

    const info = state.get(img);
    const longTriggered = info?.longTriggered === true;

    clearTimers(img);

    if (!longTriggered) {
      if (selectionMode) {
        toggleImage(img);
        vibrate(7);
      }
    }
  });

  gallery.addEventListener('pointercancel', (ev) => {
    const img = ev.target.closest('.album-img');
    if (!img) return;
    clearTimers(img);
  });

  document.addEventListener('pointerdown', (ev) => {
    if (!selectionMode) return;
    if (ev.target.closest('.album-img') || ev.target.closest('.selection-bar')) return;
    if (selected.size === 0) exitSelectionMode();
  });

  document.querySelectorAll('.album-img').forEach(img => {
    img.setAttribute('role', 'button');
    img.setAttribute('aria-pressed', 'false');
  });
})();
