/* ==========================================================================
   THE EMOTIONAL ATLAS: a 3D perspective grid you travel through.
   Rows of symbol cards sit one behind the other and the camera glides through them in an
   endless loop on its own (no wheel or drag capture, so page scrolling is never touched).
   It never reacts to the mouse; it stops only with the pause button (or when off screen), and each card
   has a glossy floor reflection from CSS. Starts after the first paint like the other scripts.
   ========================================================================== */
(() => {
  'use strict';

  const ITEMS = [
    { art: 'bloom', word: 'Stillness', grad: 'grad-dawn' },
    { art: 97, word: 'Elevation', grad: 'grad-gold' },
    { art: 16, word: 'Rest', grad: 'grad-midnight' },
    { art: 32, word: 'Lightness', grad: 'grad-iridescent' },
    { art: 46, word: 'Hope', grad: 'grad-dawn' },
    { art: 80, word: 'Flow', grad: 'grad-sky' },
    { art: 38, word: 'Sanctuary', grad: 'grad-forest' },
    { art: 20, word: 'Wonder', grad: 'grad-midnight' },
    { art: 60, word: 'Pause', grad: 'grad-forest' },
    { art: 31, word: 'Release', grad: 'grad-sky' },
    { art: 25, word: 'Clarity', grad: 'grad-gold' },
    { art: 76, word: 'Bloom', grad: 'grad-iridescent' },
    { art: 19, word: 'Wish', grad: 'grad-midnight' },
    { art: 56, word: 'Grounded', grad: 'grad-forest' },
    { art: 1, word: 'Softness', grad: 'grad-sky' },
    { art: 99, word: 'Perspective', grad: 'grad-dusk' },
    { art: 6, word: 'Infinite', grad: 'grad-midnight' },
    { art: 29, word: 'Freedom', grad: 'grad-dawn' },
    { art: 84, word: 'Rooted', grad: 'grad-forest' },
    { art: 7, word: 'Dreaming', grad: 'grad-iridescent' },
    { art: 51, word: 'Momentum', grad: 'grad-gold' },
    { art: 35, word: 'Renewal', grad: 'grad-dawn' },
    { art: 96, word: 'Breeze', grad: 'grad-sky' },
    { art: 89, word: 'Kindness', grad: 'grad-dusk' }
  ];

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function boot(tries) {
    const stage = document.getElementById('atlasStage');
    if (!stage) return;
    // app.js exposes the line-art loader once it has started
    if (!(window.MHA && window.MHA.hydrateAllSvgs) && tries < 80) {
      setTimeout(() => boot(tries + 1), 60);
      return;
    }
    init(stage);
  }

  function init(stage) {
    const viewport = stage.querySelector('.atlas-viewport');
    const world = stage.querySelector('.atlas-world');
    const toggle = document.getElementById('atlasToggle');
    if (!viewport || !world) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- build the cards -------------------------------------------------
    const ROWS = 6; // a deep tunnel: all the rows stay in view, the symbols repeat after 24
    const COLS_MAX = 13; // enough columns to run edge to edge on a wide screen
    const tiles = Array.from({ length: ROWS * COLS_MAX }, (_, n) => ITEMS[n % ITEMS.length]).map((item) => {
      const el = document.createElement('div');
      el.className = 'atlas-tile';
      el.innerHTML =
        '<div class="atlas-medallion">' +
        '<svg class="art-svg" data-art="' + item.art + '" data-grad="' + item.grad + '" viewBox="0 0 256 256" aria-hidden="true"></svg>' +
        '<span class="atlas-word">' + item.word + '</span>' +
        '</div>';
      world.appendChild(el);
      return { el, x: 0, baseZ: 0, shown: true, op: '', off: false };
    });
    window.MHA.hydrateAllSvgs(world);

    // ---- layout (re-run on resize) ---------------------------------------
    let cols = 6, rows = 4, tw = 150, colGap = 180, rowGapZ = 300, period = 1200, stageH = 560;

    function layout() {
      const w = stage.clientWidth;
      stageH = stage.clientHeight;
      rows = ROWS;
      // same proportions as the reference: small cards, 1.3x column pitch, 2.27x depth pitch,
      // camera 5.6 card-widths away so the back rows climb and shrink clearly
      tw = clamp(w / 9.5, 104, 156);
      colGap = tw * 1.3;
      // as many columns as it takes for the front rows to fill the whole width (and a little beyond)
      cols = Math.min(COLS_MAX, Math.ceil(w / colGap) + 2);
      rowGapZ = tw * 2.5;
      period = rows * rowGapZ; // the camera loops once it has passed every row
      stage.style.setProperty('--tw', tw.toFixed(1) + 'px');
      viewport.style.perspective = (tw * 5.6).toFixed(0) + 'px';
      tiles.forEach((t, i) => {
        // narrower screens use fewer columns, so the spare cards of each row are switched off
        t.off = i % COLS_MAX >= cols;
        const c = i % COLS_MAX;
        t.x = (c - (cols - 1) / 2) * colGap;
        t.baseZ = -Math.floor(i / COLS_MAX) * rowGapZ;
        t.el.style.display = t.off ? 'none' : '';
      });
    }

    // ---- camera ----------------------------------------------------------
        const cam = { z: 60 };

    function render() {
      world.style.transform = 'translate3d(0,' + (stageH * 0.1).toFixed(0) + 'px,0)';

      // Each card travels towards the camera, fades out as it passes, and returns at the back.
      const near = rowGapZ * 0.08;
      const top = near + rowGapZ * 0.5; // the front row is gone before it grows large // fully faded here: the card wraps to the back
      const bottom = top - period;       // starts fully faded here: no pop-in
      const farIn = rowGapZ * 0.7;
      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];
        if (t.off) continue;
        let z = t.baseZ + cam.z;
        z = top - (((top - z) % period) + period) % period;
        let op = 1;
        if (z > near) op = Math.max(0, 1 - (z - near) / (top - near));
        const f = clamp((z - bottom) / farIn, 0, 1);
        // distance haze: every row is dimmer than the one in front of it
        if (z < 0) op *= 1 - 0.62 * clamp(-z / (period * 0.9), 0, 1);
        op = Math.min(op, f * f * (3 - 2 * f));
        const visible = op > 0.01;
        if (visible !== t.shown) {
          t.shown = visible;
          t.el.style.visibility = visible ? 'visible' : 'hidden';
        }
        if (!visible) continue;
        t.el.style.transform = 'translate3d(' + t.x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px)';
        const o = op.toFixed(3);
        if (o !== t.op) {
          t.op = o;
          t.el.style.opacity = o;
          t.el.style.pointerEvents = op > 0.25 ? 'auto' : 'none';
        }
      }
    }

    // ---- the endless glide -------------------------------------------------
    const CRUISE = 70;      // depth units per second (about one row every four seconds)
    let speed = 1;          // eased multiplier: 1 cruising, 0 paused (only the pause button stops it)
    let speedTarget = 1;
    let dir = 1;            // 1 = fly in (rows come towards you), -1 = fly out (rows drift away)
    let dirSmooth = 1;      // eased, so the glide slows and turns round instead of snapping
    let userPaused = reduce; // reduced motion starts still; the button can start it
    let onScreen = false;
    let raf = 0;
    let lastT = 0;

    function loop(t) {
      const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
      lastT = t;
      speedTarget = userPaused ? 0 : 1;
      speed += (speedTarget - speed) * (1 - Math.exp(-dt * 4));
      dirSmooth += (dir - dirSmooth) * (1 - Math.exp(-dt * 3));
      cam.z += CRUISE * speed * dirSmooth * dt;
      render();
      // stop the loop entirely when nothing is moving
      const settled = speed < 0.002 && speedTarget === 0;
      raf = onScreen && !settled ? requestAnimationFrame(loop) : 0;
    }
    function kick() {
      if (!raf && onScreen) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
    }

    layout();
    render();

    // run only while visible; fade the stage in the first time
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries.some((e) => e.isIntersecting);
        if (onScreen) { stage.classList.add('is-ready'); kick(); }
      }, { threshold: 0.05 }).observe(stage);
    } else {
      onScreen = true;
      stage.classList.add('is-ready');
      kick();
    }

    // ---- pause button (moving content always needs one) --------------------
    function syncToggle() {
      if (!toggle) return;
      toggle.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      toggle.setAttribute('aria-label', userPaused ? 'Play the atlas animation' : 'Pause the atlas animation');
      toggle.classList.toggle('is-paused', userPaused);
    }
    syncToggle();
    toggle && toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      syncToggle();
      kick();
    });

    // ---- direction switch: zoom in / zoom out --------------------------------
    const dirIn = document.getElementById('atlasDirIn');
    const dirOut = document.getElementById('atlasDirOut');
    function setDir(d) {
      dir = d;
      [[dirIn, 1], [dirOut, -1]].forEach(([btn, v]) => {
        if (!btn) return;
        btn.classList.toggle('is-active', v === d);
        btn.setAttribute('aria-pressed', v === d ? 'true' : 'false');
      });
      if (userPaused) dirSmooth = d; // nothing is moving, so just switch
      kick();
    }
    dirIn && dirIn.addEventListener('click', () => setDir(1));
    dirOut && dirOut.addEventListener('click', () => setDir(-1));

    // ---- redraw a symbol's lines when the pointer reaches it -------------------
    let lastCard = null;
    stage.addEventListener('pointerover', (e) => {
      const card = e.target.closest && e.target.closest('.atlas-medallion');
      if (!card || card === lastCard) return;
      lastCard = card;
      const svg = card.querySelector('.art-svg');
      if (svg && window.gsap && window.MHA.prepareStrokeDraw) {
        const shapes = window.MHA.prepareStrokeDraw(svg);
        window.gsap.to(shapes, { strokeDashoffset: 0, duration: 0.95, stagger: 0.03, ease: 'power2.out', overwrite: true });
      }
    });
    stage.addEventListener('pointerout', (e) => {
      if (!e.relatedTarget || !stage.contains(e.relatedTarget)) lastCard = null;
    });

    // ---- keep the layout right when the window changes -------------------------
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { layout(); render(); }, 120);
    }, { passive: true });
  }

  requestAnimationFrame(() => setTimeout(() => boot(0), 0));
})();
