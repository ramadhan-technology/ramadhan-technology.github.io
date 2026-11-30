/**
 * Interface behaviour that does not depend on GSAP (redesign 2026-11-29).
 * Each part checks that its elements exist, so this one file serves every page.
 */
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const pad = (n) => String(n).padStart(2, '0');

export function initUi({ animate }) {
  initHeader();
  initLiveMockups(animate);
  initRotator();
  initTiles();
  initFilters();
  initFlow();
  initGallery();
  initBuilder();
  initToTop();
}

/** Header slides away while scrolling down and comes back when scrolling up. */
function initHeader() {
  const header = $('.header');
  if (!header) return;
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    const menuOpen = Boolean($('.menu[open]'));
    header.classList.toggle('is-hidden', !menuOpen && y > 300 && y > lastY);
    lastY = y;
  }, { passive: true });
}

/** The mini mockups in the hero: prayer clock, wedding countdown, shop cart, AI chat. Sample data. */
function initLiveMockups(animate) {
  const clock = $('[data-clock]');
  const rows = $$('.pray__row');
  // Wedding card: counts the time since data-since (or down to data-countdown, if a future date is used).
  const countdown = $('[data-since], [data-countdown]');
  if (clock || countdown) {
    const target = countdown ? new Date(countdown.dataset.since || countdown.dataset.countdown) : null;
    const countUp = Boolean(countdown?.dataset.since);
    const cells = countdown ? $$('strong', countdown) : [];
    const tick = () => {
      const now = new Date();
      if (clock) {
        clock.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
        const minutes = now.getHours() * 60 + now.getMinutes();
        const next = rows.find((row) => { const [h, m] = row.dataset.t.split(':'); return h * 60 + Number(m) > minutes; }) || rows[0];
        rows.forEach((row) => row.classList.toggle('is-next', row === next));
      }
      if (target) {
        const s = Math.max(0, (countUp ? now - target : target - now) / 1000);
        [Math.floor(s / 86400), pad(Math.floor((s % 86400) / 3600)), pad(Math.floor((s % 3600) / 60)), pad(Math.floor(s % 60))]
          .forEach((value, i) => { if (cells[i]) cells[i].textContent = value; });
      }
    };
    tick();
    setInterval(tick, 1000);
  }

  const cart = $('[data-cart]');
  if (cart && animate) {
    let count = 1;
    setInterval(() => {
      count = (count % 9) + 1;
      cart.textContent = count;
      window.gsap?.fromTo(cart, { scale: 1.8 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    }, 3200);
  }

  // AI card: the customer's message always stays; only the AI replies come and go, so the card is never empty.
  const replies = $$('.ai__msg--bot');
  if (replies.length) {
    if (!animate) { replies.forEach((m) => m.classList.add('is-on')); return; }
    let i = 0;
    setInterval(() => {
      if (i === replies.length + 1) { replies.forEach((m) => m.classList.remove('is-on')); i = 0; return; } // one beat with both shown, then restart
      if (i < replies.length) replies[i].classList.add('is-on');
      i++;
    }, 1500);
  }
}

/** The last word of the hero headline changes every few seconds, and the website card follows it. */
function initRotator() {
  const words = $$('.rotator b');
  if (words.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const site = $('.mock--site');
  const map = site ? site.dataset.map.split(',') : [];
  const showScene = (index) => {
    if (!site || !map[index]) return;
    site.dataset.scene = map[index];
    $$('.scene-w', site).forEach((scene) => scene.classList.toggle('is-on', scene.dataset.scene === map[index]));
  };
  let i = 0;
  setInterval(() => {
    const current = words[i];
    i = (i + 1) % words.length;
    current.classList.remove('is-on');
    current.classList.add('is-out');
    current.setAttribute('aria-hidden', 'true');
    setTimeout(() => current.classList.remove('is-out'), 700);
    words[i].classList.add('is-on');
    words[i].removeAttribute('aria-hidden');
    showScene(i);
  }, 2800);
}

/** Cards light up where the pointer is. */
function initTiles() {
  $$('.tile, .kind').forEach((tile) => tile.addEventListener('pointermove', (event) => {
    const box = tile.getBoundingClientRect();
    tile.style.setProperty('--mx', `${event.clientX - box.left}px`);
    tile.style.setProperty('--my', `${event.clientY - box.top}px`);
  }));
}

/** Filter pills: Home bento (dims cards) and Work page (hides cards). Hidden without JavaScript. */
function initFilters() {
  const bentoTabs = $('[data-tabs]');
  if (bentoTabs) {
    bentoTabs.hidden = false;
    bentoTabs.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      $$('button', bentoTabs).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      // Real filter: tiles of the other type are hidden. The ones shown fade in, and are made fully
      // visible even if their scroll reveal has not run yet (motion.css keeps [data-r] at opacity 0 until then).
      const shown = [];
      $$('.bento .tile').forEach((tile) => {
        const show = button.dataset.f === 'all' || tile.dataset.k === button.dataset.f;
        tile.hidden = !show;
        if (show) shown.push(tile);
      });
      $('.bento').dataset.filter = button.dataset.f;
      if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.fromTo(shown, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, overwrite: true });
      } else {
        shown.forEach((tile) => { tile.style.opacity = '1'; tile.style.transform = 'none'; });
      }
      window.ScrollTrigger?.refresh(); // page height changed
    });
  }

  const workTabs = $('[data-filter]');
  if (workTabs) {
    workTabs.hidden = false;
    workTabs.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      $$('button', workTabs).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      $$('.project').forEach((card) => {
        const show = button.dataset.f === 'all' || card.dataset.k === button.dataset.f;
        card.hidden = !show;
        if (show) { card.style.opacity = '1'; card.style.transform = 'none'; } // shown even if its reveal has not run yet
      });
      window.ScrollTrigger?.refresh(); // page height changed
    });
  }
}

/** Attract / Organise / Automate: a click (or the scroll position on desktop, from main.js) picks the step. */
function initFlow() {
  const flow = $('[data-flow]');
  if (!flow) return;
  const set = (step) => {
    $$('.flow__step', flow).forEach((s) => {
      const on = Number(s.dataset.s) === step;
      s.classList.toggle('is-on', on);
      $('button', s).setAttribute('aria-pressed', String(on));
    });
    $$('.scene', flow).forEach((s) => s.classList.toggle('is-on', Number(s.dataset.s) === step));
  };
  $$('.flow__step', flow).forEach((s) => $('button', s).addEventListener('click', () => set(Number(s.dataset.s))));
  flow.addEventListener('flow:step', (event) => set(event.detail));
}

/** Home gallery: drag sideways with the mouse (touch already swipes natively). A drag never counts as a click. */
function initGallery() {
  const gallery = $('[data-gallery]');
  if (!gallery) return;
  let down = false; let moved = false; let startX = 0; let startLeft = 0;
  gallery.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse') return;
    down = true; moved = false; startX = event.clientX; startLeft = gallery.scrollLeft;
  });
  gallery.addEventListener('pointermove', (event) => {
    if (!down) return;
    const dx = event.clientX - startX;
    if (Math.abs(dx) > 5) { moved = true; gallery.classList.add('is-dragging'); }
    gallery.scrollLeft = startLeft - dx;
  });
  addEventListener('pointerup', () => { down = false; gallery.classList.remove('is-dragging'); });
  gallery.addEventListener('click', (event) => { if (moved) { event.preventDefault(); moved = false; } }, true);
}

/** Contact page: builds the WhatsApp message from the ticked boxes and the note. Nothing is stored. */
function initBuilder() {
  const builder = $('[data-builder]');
  if (!builder) return;
  const bubble = $('[data-bubble]', builder);
  const send = $('[data-send]', builder);
  const note = $('textarea', builder);
  const update = () => {
    const needs = $$('input[name="need"]:checked', builder).map((box) => box.value);
    let text = builder.dataset.hello;
    if (needs.length) text += `\n${builder.dataset.need} ${needs.join(', ')}.`;
    if (note.value.trim()) text += `\n${note.value.trim()}`;
    bubble.textContent = text;
    send.href = `https://wa.me/${builder.dataset.number}?text=${encodeURIComponent(text)}`;
  };
  builder.addEventListener('input', update);
  builder.addEventListener('change', update);
  update();
}

/** Back-to-top button: shows after 600px, its ring shows how far down the page you are. */
function initToTop() {
  const button = $('[data-to-top]');
  if (!button) return;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    button.classList.toggle('is-on', scrollY > 600);
    button.style.setProperty('--progress', max > 0 ? Math.min(1, scrollY / max).toFixed(3) : 0);
  };
  addEventListener('scroll', update, { passive: true });
  update();
  button.addEventListener('click', (event) => {
    event.preventDefault();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.__lenis && !reduce) window.__lenis.scrollTo(0, { duration: 1.2 });
    else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    $('.brand')?.focus({ preventScroll: true }); // keyboard users continue from the top
  });
}
