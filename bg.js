// page-wide dot grid background: the cursor leaves a fading pastel trail (shared by every page)
(() => {
  const $ = s => document.querySelector(s);
  const hover = matchMedia('(hover: hover)').matches;
  const cvs = $('#dotgrid');
  if (cvs) {
    const ctx = cvs.getContext('2d');
    const GAP = 36, R = 95;
    const COLORS = ['#7CC4F2', '#8EDB94', '#D39BF0', '#F2C230', '#FFB38A', '#FF9CC8'];
    const lit = new Map();          // "col,row" in page space -> { e, c }
    const ripples = [];             // { x, y (page coords), t0, c }
    let W = 0, H = 0, running = false, travel = 0, lastX = null, lastY = null;
    const colorAt = () => COLORS[Math.floor(travel / 140) % COLORS.length];
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      cvs.width = W * dpr; cvs.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      kick();
    };
    const light = (px, py, radius, strength, c) => {
      const c0 = Math.floor((px - radius) / GAP), c1 = Math.ceil((px + radius) / GAP);
      const r0 = Math.floor((py - radius) / GAP), r1 = Math.ceil((py + radius) / GAP);
      for (let r = r0; r <= r1; r++) for (let cc = c0; cc <= c1; cc++) {
        const x = cc * GAP + GAP / 2, y = r * GAP + GAP / 2;
        const d = Math.hypot(x - px, y - py);
        if (d > radius) continue;
        const e = strength * (1 - d / radius);
        const k = cc + ',' + r, cur = lit.get(k);
        if (!cur || cur.e < e) lit.set(k, { e, c });
      }
    };
    const frame = now => {
      ctx.clearRect(0, 0, W, H);
      const base = getComputedStyle(document.documentElement).getPropertyValue('--dot').trim() || '#d4d4d0';
      // ripples feed energy into the dots their ring passes over
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i], rad = (now - rp.t0) * .55;
        if (rad > 650) { ripples.splice(i, 1); continue; }
        const fall = 1 - rad / 650;
        for (let a = 0; a < Math.PI * 2; a += GAP / Math.max(rad, GAP)) light(rp.x + Math.cos(a) * rad, rp.y + Math.sin(a) * rad, 26, fall, rp.c);
      }
      const top = scrollY, rows0 = Math.floor(top / GAP), rows1 = Math.ceil((top + H) / GAP), cols = Math.ceil(W / GAP);
      ctx.globalAlpha = 1; ctx.fillStyle = base;
      for (let r = rows0; r <= rows1; r++) for (let cc = 0; cc <= cols; cc++) {
        if (lit.has(cc + ',' + r)) continue;
        ctx.fillRect(cc * GAP + GAP / 2 - 1, r * GAP + GAP / 2 - top - 1, 2, 2);
      }
      for (const [k, v] of lit) {
        const [cc, r] = k.split(',').map(Number);
        const y = r * GAP + GAP / 2 - top;
        if (y > -GAP && y < H + GAP) {
          const s = 2 + v.e * 5;
          ctx.globalAlpha = .25 + v.e * .75; ctx.fillStyle = v.c;
          ctx.fillRect(cc * GAP + GAP / 2 - s / 2, y - s / 2, s, s);
        }
        v.e *= .955;
        if (v.e < .03) lit.delete(k);
      }
      ctx.globalAlpha = 1;
      if (lit.size || ripples.length) requestAnimationFrame(frame); else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    addEventListener('resize', size);
    addEventListener('scroll', kick, { passive: true });
    new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (hover) {
      addEventListener('mousemove', e => {
        const px = e.clientX, py = e.clientY + scrollY;
        if (lastX !== null) travel += Math.hypot(px - lastX, py - lastY);
        lastX = px; lastY = py;
        light(px, py, R, 1, colorAt());
        kick();
      });
    }
    size();
  }
})();
