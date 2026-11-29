/**
 * Entry point (redesign 2026-11-29). Loaded as an ES module, no build step.
 *
 * What runs when:
 *   - everyone:                 header hide/show, live mockups, filters, flow steps, gallery drag,
 *                               WhatsApp message builder (assets/js/ui.js), Work page slider (work.js)
 *   - motion allowed + GSAP ok: entrance and scroll reveals, pointer parallax, magnetic buttons,
 *                               cursor dot, smooth scroll on desktop
 *   - reduced motion, GSAP missing, or any error: nothing moves and every element is visible.
 */
import { initUi } from './ui.js';
import { initSmoothScroll } from './motion/smooth-scroll.js';

const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const { gsap, ScrollTrigger } = window;
const $$ = (selector) => [...document.querySelectorAll(selector)];

/** Removes the "js" class, which un-hides everything motion.css was holding back. */
const showEverything = () => root.classList.remove('js');

initUi({ animate: !reducedMotion && Boolean(gsap) });

if (document.querySelector('.project-grid')) {
  import('./work.js').then(({ initWork }) => initWork()).catch((error) => console.warn('Work page extras not started:', error));
}

if (reducedMotion || !gsap || !ScrollTrigger) {
  showEverything();
} else {
  try {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true }); // the phone address bar must not restart animations

    // Entrance of the first screen: hero or page head.
    gsap.fromTo('[data-h]', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, delay: 0.05 });
    if (document.querySelector('.mock')) {
      gsap.from('.mock', { y: 120, opacity: 0, rotate: () => gsap.utils.random(-12, 12), duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.3 });
      gsap.to('.stage', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }

    // Everything else rises into place when it scrolls into view.
    ScrollTrigger.batch('[data-r]', {
      start: 'top 90%',
      once: true,
      onEnter: (elements) => gsap.to(elements, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.07, overwrite: true }),
    });
    $$('.art-app .bars').forEach((bars) => {
      gsap.from(bars.children, { scaleY: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: bars, start: 'top 90%' } });
    });

    // Flow section: on wide screens the step follows the scroll position.
    const flow = document.querySelector('[data-flow]');
    if (flow && matchMedia('(min-width: 901px)').matches) {
      ScrollTrigger.create({
        trigger: flow, start: 'top 30%', end: 'bottom 70%',
        onUpdate: (self) => flow.dispatchEvent(new CustomEvent('flow:step', { detail: Math.min(2, Math.floor(self.progress * 3)) })),
      });
    }

    if (finePointer) initPointerEffects();
    window.__motionReady = true; // tells the safety timer in <head> that all is well

    initSmoothScroll().catch((error) => console.warn('Smooth scroll not started:', error));
  } catch (error) {
    console.error('Motion failed to start; showing the static page.', error);
    showEverything();
  }
}

/** Mouse only: mockups follow the pointer in depth, buttons pull towards it, and a cursor dot. */
function initPointerEffects() {
  const mocks = $$('.mock');
  if (mocks.length) {
    addEventListener('pointermove', (event) => {
      const x = event.clientX / innerWidth - 0.5;
      const y = event.clientY / innerHeight - 0.5;
      mocks.forEach((mock) => {
        const depth = Number(mock.dataset.depth || 1);
        gsap.to(mock, { x: x * 30 * depth, y: y * 24 * depth, rotateY: x * 10, rotateX: -y * 8, duration: 1, ease: 'power3.out', overwrite: 'auto' });
      });
    }, { passive: true });
  }

  const dot = document.createElement('div');
  dot.className = 'cursor';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);
  const moveX = gsap.quickTo(dot, 'x', { duration: 0.25, ease: 'power3' });
  const moveY = gsap.quickTo(dot, 'y', { duration: 0.25, ease: 'power3' });
  addEventListener('pointermove', (event) => { moveX(event.clientX); moveY(event.clientY); }, { passive: true });
  document.addEventListener('pointerover', (event) => dot.classList.toggle('is-big', Boolean(event.target.closest('a, button, summary, label'))));

  $$('[data-magnet]').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const box = button.getBoundingClientRect();
      gsap.to(button, { x: (event.clientX - box.left - box.width / 2) * 0.3, y: (event.clientY - box.top - box.height / 2) * 0.4, duration: 0.4, ease: 'power3.out' });
    });
    button.addEventListener('pointerleave', () => gsap.to(button, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' }));
  });
}
