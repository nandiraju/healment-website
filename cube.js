/* ==========================================================================
   Store buttons: a keynote-style cube flip on hover.
   The label face rolls downward while a second face drops in from the top, driven by a real
   under-damped spring (a little overshoot, then it settles), with the faces shading as they turn.

   Safe-3D rules this follows:
   - an invisible flat layer (.sb-hit) owns hover and clicks; the rotating faces never do,
   - no blur, clip or mask on a rotating face,
   - the 3D context exists only while the cube is moving; once settled it is flattened again
     (a live perspective / preserve-3d ancestor breaks touch scrolling on iOS),
   - mouse and keyboard only: touch screens and reduced-motion keep the plain button.
   Starts after the first paint, like the other home page scripts.
   ========================================================================== */
(() => {
  'use strict';

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reduce) return;

  // Spring: angle (degrees) pulled towards 0 (front face) or 90 (second face).
  // zeta is about 0.62, so it overshoots by roughly 8 percent and settles in about half a second.
  const STIFFNESS = 230;
  const DAMPING = 19;
  const DIP = 16; // px the cube is pushed back at mid-turn, like a physical block pivoting

  const BACK_COPY = {
    ios: 'Free for iPhone',
    android: 'Free for Android'
  };

  function enhance(btn) {
    if (btn.classList.contains('sb-ready')) return;
    const iconSvg = btn.querySelector('svg');
    const isAndroid = /play\.google/.test(btn.getAttribute('href') || '');
    const small = isAndroid ? BACK_COPY.android : BACK_COPY.ios;

    // front face = everything the button already contains
    const front = document.createElement('span');
    front.className = 'sb-face sb-front';
    while (btn.firstChild) front.appendChild(btn.firstChild);

    // back face = a decorative copy of the same button with fresh copy (hidden from assistive tech)
    const back = document.createElement('span');
    back.className = 'sb-face sb-back';
    back.setAttribute('aria-hidden', 'true');
    back.innerHTML =
      (iconSvg ? iconSvg.outerHTML : '') +
      '<div><span>' + small + '</span><strong>Get the app</strong></div>';

    const cube = document.createElement('span');
    cube.className = 'sb-cube';
    cube.append(front, back);

    const hit = document.createElement('span');
    hit.className = 'sb-hit';
    hit.setAttribute('aria-hidden', 'true');

    btn.append(cube, hit);
    btn.classList.add('sb-ready');

    // ---- spring state -----------------------------------------------------
    let angle = 0;
    let vel = 0;
    let target = 0;
    let raf = 0;
    let last = 0;

    function setFaceHeight() {
      btn.style.setProperty('--sb-h', front.offsetHeight + 'px');
    }
    setFaceHeight();
    if ('ResizeObserver' in window) new ResizeObserver(setFaceHeight).observe(front);

    function paint() {
      const rad = (angle * Math.PI) / 180;
      const s = Math.abs(Math.sin(rad));                 // 0 at rest, 1 when the cube is edge-on
      btn.style.setProperty('--a', angle.toFixed(2));
      btn.style.setProperty('--dip', (DIP * Math.sin(clamp01(angle / 90) * Math.PI)).toFixed(2));
      // the face turning away darkens, the face turning in brightens: that is the lighting
      btn.style.setProperty('--shade-front', (Math.min(0.55, Math.max(0, angle / 90) * 0.55)).toFixed(3));
      btn.style.setProperty('--shade-back', (Math.min(0.55, Math.max(0, 1 - angle / 90) * 0.55)).toFixed(3));
      btn.style.setProperty('--sheen', (s).toFixed(3));
      btn.style.setProperty('--lift', clamp01(angle / 90).toFixed(3));
    }

    function settle() {
      angle = target;
      vel = 0;
      paint();
      btn.classList.remove('sb-anim');
      btn.classList.toggle('sb-at-back', target === 90);
    }

    function step(now) {
      let dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      // small fixed substeps keep the spring stable and frame-rate independent
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240);
        const force = -STIFFNESS * (angle - target) - DAMPING * vel;
        vel += force * h;
        angle += vel * h;
        dt -= h;
      }
      if (Math.abs(angle - target) < 0.04 && Math.abs(vel) < 0.6) {
        raf = 0;
        settle();
        return;
      }
      paint();
      raf = requestAnimationFrame(step);
    }

    function go(to) {
      if (to === target) return;
      target = to;
      if (!raf) {
        btn.classList.add('sb-anim');           // build the 3D context only now
        btn.classList.remove('sb-at-back');
        last = performance.now();
        paint();
        raf = requestAnimationFrame(step);
      }
    }

    btn.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') go(90); });
    btn.addEventListener('pointerleave', () => go(0));
    btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) go(90); });
    btn.addEventListener('blur', () => go(0));
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function init() {
    document.querySelectorAll('a.store-btn').forEach(enhance);
  }

  requestAnimationFrame(() => setTimeout(init, 0));
})();
