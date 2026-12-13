(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const hover = matchMedia('(hover: hover)').matches;

  // night mode
  $('.mode')?.addEventListener('click', () => {
    const root = document.documentElement;
    const dark = root.dataset.theme !== 'dark';
    if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
  });

  // experience: scroll-filled rail
  const jobs = $('#jobs');
  if (jobs) {
    const items = $$('#jobs li');
    const railFill = $('#railFill');
    const onScroll = () => {
      const r = jobs.getBoundingClientRect();
      const line = innerHeight * .6;
      const p = Math.min(1, Math.max(0, (line - r.top - 34) / (r.height - 68)));
      railFill.style.setProperty('--p', (p * 100) + '%');
      items.forEach(li => li.classList.toggle('lit', li.getBoundingClientRect().top + 37 < line));
    };
    addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  // finding cards: dim the page, lift the card, pop handwritten notes, tag follows cursor
  if (hover) {
    $$('.case-wrap').forEach(w => {
      const tag = w.querySelector('.case-tag'), card = w.querySelector('.case, .svc');
      card.addEventListener('mouseenter', () => { w.classList.add('on'); document.body.classList.add('spot'); });
      card.addEventListener('mouseleave', () => { w.classList.remove('on'); document.body.classList.remove('spot'); });
      card.addEventListener('mousemove', e => {
        const r = w.getBoundingClientRect();
        tag.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 16}px)`;
      });
    });
  }

  // hero scroll cue fades out gradually as you scroll down
  const cue = $('.hscroll');
  if (cue) {
    const fade = () => {
      const o = Math.max(0, 1 - scrollY / 220);
      cue.style.opacity = o;
      cue.style.transform = `translateX(-50%) translateY(${(1 - o) * 14}px)`;
      cue.style.pointerEvents = o < .1 ? 'none' : '';
    };
    addEventListener('scroll', fade, { passive: true });
    fade();
  }

  // go to top button: appears after scrolling down
  const toTop = $('.to-top');
  if (toTop) {
    const show = () => toTop.classList.toggle('show', scrollY > 500);
    addEventListener('scroll', show, { passive: true });
    show();
    toTop.addEventListener('click', e => {
      e.preventDefault();
      scrollTo({ top: 0, behavior: 'smooth' });
      history.replaceState(null, '', location.pathname);
    });
  }

  // hero name: decode-in on load, letters hop on hover
  const nameEl = $('#myname');
  if (nameEl) {
    const text = nameEl.textContent;
    const GLYPHS = 'ABCDEFGHKMNPRSTXZ0123456789#$%&@!?<>/';
    nameEl.textContent = '';
    const chars = [...text].map(ch => {
      const s = document.createElement('span');
      s.className = 'ch' + (ch === ' ' ? ' sp' : '');
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      s.setAttribute('aria-hidden', 'true');
      nameEl.appendChild(s);
      return s;
    });
    const lock = () => chars.forEach(s => { if (!s.classList.contains('sp')) s.style.width = s.getBoundingClientRect().width + 'px'; });
    const decode = () => {
      lock();
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;
      chars.forEach((s, i) => {
        if (s.classList.contains('sp')) return;
        const final = s.textContent, stopAt = 260 + i * 70;
        const start = performance.now();
        s.classList.add('scr');
        const tick = now => {
          if (now - start >= stopAt) { s.textContent = final; s.classList.remove('scr'); return; }
          s.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          setTimeout(() => requestAnimationFrame(tick), 45);
        };
        requestAnimationFrame(tick);
      });
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(decode);
    addEventListener('resize', () => { chars.forEach(s => s.style.width = ''); lock(); });
    const hop = (i, delay) => {
      const s = chars[i];
      if (!s || s.classList.contains('sp')) return;
      setTimeout(() => {
        s.classList.add('hop');
        setTimeout(() => s.classList.remove('hop'), 380);
      }, delay);
    };
    chars.forEach((s, i) => s.addEventListener('mouseenter', () => {
      hop(i, 0); hop(i - 1, 70); hop(i + 1, 70); hop(i - 2, 140); hop(i + 2, 140);
    }));
  }

  // rest of the hero text: same decode-in on load (chars scramble, lock in left to right);
  // text further down (SCROLL_DEC) decodes the first time it scrolls into view
  (() => {
    const HERO_DEC = '#heroIn .hi, #heroIn .hero-role, #heroIn .hm-line, #heroIn .avail span, #heroIn .say b, .nf .hi, .nf h1.sub, .nf .lede, .nf .avail span, .nf .say b';
    const SCROLL_DEC = '';
    const els = $$(SCROLL_DEC ? HERO_DEC + ', ' + SCROLL_DEC : HERO_DEC);
    if (!els.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const GL = 'abcdefghkmnprstxz0123456789#$%&@!?<>/';
    const saved = els.map(el => el.innerHTML);
    // wrap every visible char in a span; words kept nowrap so lines don't reflow
    const sets = els.map(el => {
      const chars = [];
      const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 1) return walk(n);
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span');
          w.style.whiteSpace = 'nowrap';
          [...part].forEach(ch => {
            const s = document.createElement('span');
            s.className = 'dch'; s.textContent = ch;
            w.appendChild(s); chars.push(s);
          });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      });
      walk(el);
      return chars;
    });
    const run = k => {
        const chars = sets[k];
        chars.forEach(s => { s.style.width = s.getBoundingClientRect().width + 'px'; });
        const step = Math.min(70, 1000 / Math.max(chars.length, 1));
        const start = performance.now();
        const finals = chars.map(s => s.textContent);
        chars.forEach(s => s.classList.add('scr'));
        const tick = now => {
          let live = 0;
          chars.forEach((s, i) => {
            if (!s.classList.contains('scr')) return;
            if (now - start >= 260 + i * step) { s.textContent = finals[i]; s.classList.remove('scr'); return; }
            live++;
            s.textContent = GL[Math.floor(Math.random() * GL.length)];
          });
          if (live) setTimeout(() => requestAnimationFrame(tick), 45);
          else { els[k].innerHTML = saved[k]; }
        };
        requestAnimationFrame(tick);
    };
    const later = new Set(SCROLL_DEC ? $$(SCROLL_DEC) : []);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target); run(els.indexOf(e.target));
      }), { threshold: 0.6 });
      els.forEach((el, k) => later.has(el) ? io.observe(el) : run(k));
    });
  })();

  // footer "scroll down, say hi": fades out gradually as it scrolls up the screen
  (() => {
    const hint = $('.sky-scroll'); if (!hint) return;
    let raf = 0;
    const upd = () => {
      raf = 0;
      const top = hint.getBoundingClientRect().top, vh = innerHeight;
      const o = Math.max(0, Math.min(1, (top - vh * .2) / (vh * .4)));
      hint.style.opacity = o.toFixed(3);
      hint.style.pointerEvents = o < .05 ? 'none' : '';
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  })();

  // character easter egg: click a character 3 times quickly (not a drag) and it hops and says something cheeky
  (() => {
    const QUIPS = ['stop poking me', 'found another bug', 'ok ok, I\'m awake', 'that tickles', '401: unauthorized poke',
      'rate limited, try later', 'sudo poke --force?', 'ouch, that\'s a 500', 'I\'m on the clock!', 'you found me',
      'no root for you', 'logging this poke', 'poke accepted (200 OK)'];
    let last = -1;
    $$('.doo').forEach(d => {
      const b = d.querySelector('.say b'); if (!b) return;
      const orig = b.textContent;
      let n = 0, t0 = 0, px = 0, py = 0, timer = 0;
      d.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; });
      d.addEventListener('pointerup', e => {
        if (Math.hypot(e.clientX - px, e.clientY - py) > 6) { n = 0; return; }
        const now = performance.now();
        n = now - t0 < 650 ? n + 1 : 1; t0 = now;
        if (n < 3) return;
        n = 0;
        let i; do { i = Math.floor(Math.random() * QUIPS.length); } while (i === last && QUIPS.length > 1);
        last = i;
        b.textContent = QUIPS[i];
        d.classList.add('quip');
        const g = d.querySelector('.idle');
        if (g) { g.classList.remove('hello'); void g.getBBox; requestAnimationFrame(() => g.classList.add('hello')); g.addEventListener('animationend', function f(ev) { if (ev.animationName === 'hello') { g.classList.remove('hello'); g.removeEventListener('animationend', f); } }); }
        clearTimeout(timer);
        timer = setTimeout(() => { b.textContent = orig; d.classList.remove('quip'); }, 2400);
      });
    });
  })();

  // easter egg: type "sudo" anywhere, or the Konami code
  (() => {
    const KONAMI = ['arrowup','arrowup','arrowdown','arrowdown','arrowleft','arrowright','arrowleft','arrowright','b','a'];
    let typed = '', kon = [], busy = false;
    const bug = '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="13" rx="6" ry="7.5" fill="#F94543" stroke="#131316" stroke-width="1.6"/><path d="M12 6v14M6 10 2 8M6 14H2M6 18l-4 2M18 10l4-2M18 14h4M18 18l4 2M10 6 8 2M14 6l2-4" stroke="#131316" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>';
    const fire = () => {
      if (busy) return; busy = true;
      const term = document.createElement('div');
      term.className = 'egg-term';
      term.innerHTML = '<span class="g">nk@root</span>:~$ sudo su\n[sudo] password for guest: ********\n<span class="y">root access granted.</span> releasing the bugs 🐞';
      document.body.appendChild(term);
      requestAnimationFrame(() => term.classList.add('show'));
      document.body.classList.add('egg');
      const logo = $('.mark-simple'), oldLogo = logo && logo.innerHTML;
      if (logo) logo.innerHTML = 'root<i>#</i>';
      const n = innerWidth < 600 ? 16 : 34;
      for (let i = 0; i < n; i++) {
        const b = document.createElement('span');
        b.className = 'egg-bug'; b.innerHTML = bug;
        b.style.left = Math.random() * 100 + 'vw';
        b.style.setProperty('--s', (16 + Math.random() * 22) + 'px');
        b.style.setProperty('--d', (2.2 + Math.random() * 2.4) + 's');
        b.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
        b.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
        b.style.animationDelay = Math.random() * 1.2 + 's';
        document.body.appendChild(b);
        b.addEventListener('animationend', () => b.remove());
      }
      setTimeout(() => term.classList.remove('show'), 3800);
      setTimeout(() => { term.remove(); document.body.classList.remove('egg'); if (logo) logo.innerHTML = oldLogo; busy = false; }, 4400);
    };
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
      const k = e.key.toLowerCase();
      kon.push(k); kon = kon.slice(-KONAMI.length);
      if (kon.join() === KONAMI.join()) { kon = []; fire(); return; }
      if (k.length === 1) { typed = (typed + k).slice(-4); if (typed === 'sudo') { typed = ''; fire(); } }
    });
  })();

  // characters come alive: blink, breathe, wiggle bugs, blinking screens, hop when they scroll into view
  (() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const SVGNS = 'http://www.w3.org/2000/svg';
    $$('.doo .dd').forEach((svg, n) => {
      // wrap the drawing in a group so idle motion never fights hover/drag transforms
      const g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'idle');
      while (svg.firstChild) g.appendChild(svg.firstChild);
      svg.appendChild(g);
      g.style.animationDelay = (-n * .7) + 's';
      g.style.animationDuration = (3.2 + (n % 4) * .45) + 's';
      // eyes: small solid dark dots
      g.querySelectorAll('circle').forEach(c => {
        const r = +c.getAttribute('r'), f = (c.getAttribute('fill') || '').toLowerCase();
        if (r > 0 && r <= 2.2 && f === '#131316') { c.classList.add('eye'); c.style.animationDelay = (n * .9 % 4) + 's'; }
      });
      // bugs wiggle, terminal cursors blink, question marks float
      g.querySelectorAll('ellipse[fill="#F94543"]').forEach(e => e.classList.add('bug-wig'));
      g.querySelectorAll('[stroke="#39ff8a"]').forEach(e => e.classList.add('scr-blink'));
      g.querySelectorAll('text').forEach((t, i) => { if (t.textContent.trim() === '?') { t.classList.add('q-float'); t.style.animationDelay = (i * .4) + 's'; } });
    });
    // a little hop the first time each character scrolls into view
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      const g = en.target.querySelector('.idle');
      if (g) { g.classList.add('hello'); g.addEventListener('animationend', function f(e) { if (e.animationName === 'hello') { g.classList.remove('hello'); g.removeEventListener('animationend', f); } }); }
      io.unobserve(en.target);
    }), { threshold: .4 });
    $$('.doo').forEach(d => io.observe(d));
  })();

  // 3D tilt: Hall of Fame tiles and cert cards lean toward the cursor
  if (hover && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $$('.hof, .cert').forEach(el => {
      el.classList.add('tilt');
      let raf = 0, ev = null;
      const apply = () => {
        raf = 0; if (!ev) return;
        const r = el.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
        const max = el.classList.contains('cert') ? 8 : 16;
        el.style.transform = `perspective(700px) rotateX(${(.5 - py) * max}deg) rotateY(${(px - .5) * max}deg) scale(1.05)`;
      };
      el.addEventListener('mouseenter', () => { el.style.transitionDelay = '0s'; });
      el.addEventListener('mousemove', e => { ev = e; if (!raf) raf = requestAnimationFrame(apply); });
      el.addEventListener('mouseleave', () => { ev = null; el.style.transform = ''; });
    });
  }

  // draggable doodles
  $$('.doo').forEach(d => {
    let sx, sy, ox = 0, oy = 0;
    d.addEventListener('pointerdown', e => {
      d.setPointerCapture(e.pointerId); d.classList.add('drag');
      sx = e.clientX - ox; sy = e.clientY - oy;
    });
    d.addEventListener('pointermove', e => {
      if (!d.classList.contains('drag')) return;
      ox = e.clientX - sx; oy = e.clientY - sy;
      d.style.translate = `${ox}px ${oy}px`;
    });
    const end = () => d.classList.remove('drag');
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
  });

  // active tab on scroll
  const tabs = $$('.tab');
  const ids = tabs.map(t => t.getAttribute('href').slice(1));
  addEventListener('scroll', () => {
    let cur = ids[0];
    ids.forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 200) cur = id; });
    // contact footer has no tab: once it fills the lower half of the screen, highlight nothing
    const ft = document.getElementById('contact');
    if (ft && ft.getBoundingClientRect().top < innerHeight * .5) cur = null;
    tabs.forEach(t => t.classList.toggle('here', t.getAttribute('href') === '#' + cur));
  }, { passive: true });

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  $$('.case, .svc, .prin, .cert, .hof, .jobs li, .h2').forEach((el, n) => {
    el.classList.add('rv'); el.style.transitionDelay = `${(n % 6) * 55}ms`; io.observe(el);
  });

  // email (stored reversed)
  const btn = $('.email-copy');
  const rev = s => s.split('').reverse().join('');
  const email = btn ? `${rev(btn.dataset.u)}@${rev(btn.dataset.d)}` : '';
  const toast = $('.toast');
  const show = m => {
    toast.innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>' + m;
    // sit just above the copy button (falls back to bottom centre if the button is off screen)
    const r = btn && btn.getBoundingClientRect();
    if (r && r.top > 60 && r.bottom < innerHeight) {
      toast.style.left = (r.left + r.width / 2) + 'px';
      toast.style.top = (r.top - 14) + 'px';
      toast.style.bottom = 'auto';
    } else { toast.style.left = '50%'; toast.style.top = 'auto'; toast.style.bottom = '28px'; }
    toast.classList.add('show'); clearTimeout(show.t); show.t = setTimeout(() => toast.classList.remove('show'), 1800);
  };
  btn?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(email); show('Email copied'); } catch (e) { show(email); }
  });
  const mail = $('.email-mail'); if (mail) mail.href = `mailto:${email}`;

  // click the sky to launch a paper plane
  const sky = $('#sky');
  sky?.addEventListener('click', e => {
    if (e.target.closest('.foot-contact, .doo, .sky-scroll')) return;
    const r = sky.getBoundingClientRect();
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    p.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('class', 'plane');
    p.innerHTML = '<path d="M2 12l20-9-6 18-4-7z" fill="#fff" stroke="#131316" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 14l10-11" stroke="#131316" stroke-width="1.4"/>';
    p.style.left = `${e.clientX - r.left - 17}px`; p.style.top = `${e.clientY - r.top - 17}px`;
    sky.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  });
})();

