// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const menu = document.getElementById('site-menu');
if (menuBtn && menu) {
  const setMenu = open => {
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  menuBtn.closest('nav').addEventListener('focusout', e => {
    if (e.relatedTarget && e.relatedTarget !== menuBtn && !menu.contains(e.relatedTarget)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });
  document.documentElement.classList.add('js');
}

// Rates tabs
const tabs = [...document.querySelectorAll('[role="tab"]')];
function showTab(tab, focus) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => {
  const panel = document.getElementById(tab.getAttribute('aria-controls'));
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;
  tab.addEventListener('click', () => showTab(tab));
  tab.addEventListener('keydown', e => {
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    showTab(tabs[(next + tabs.length) % tabs.length], true);
  });
});
// Leave the full, labelled rate list readable if the script cannot load.
if (tabs.length) {
  showTab(tabs[0]);
  document.querySelector('.tabs').hidden = false;
}

// "How we work" video: starts only when the visitor presses play or picks a step
const video = document.querySelector('.player video');
if (video) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const playBtn = document.querySelector('.player .play');
  const play = () => {
    playBtn.hidden = true;
    video.controls = true;
    // Keep the native controls available to retry if playback is blocked.
    video.play().catch(() => {});
  };
  // Until it starts, one labelled button stands in for the browser's own controls
  video.controls = false;
  playBtn.hidden = false;
  playBtn.addEventListener('click', () => { play(); video.focus({ preventScroll: true }); });

  // Steps follow the video, and choosing one jumps to it
  const steps = [...document.querySelectorAll('.step')];
  const mark = () => {
    let current = 0;
    steps.forEach((s, i) => { if (video.currentTime >= s.dataset.t - 0.05) current = i; });
    steps.forEach((s, i) => i === current ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current'));
  };
  if (steps.length) { video.addEventListener('timeupdate', mark); video.addEventListener('seeked', mark); }
  steps.forEach(s => s.addEventListener('click', () => {
    // Play inside the tap, or phones may block the sound. Jump once the length is known: WebKit freezes on an earlier jump.
    const jump = () => { video.currentTime = Number(s.dataset.t); };
    if (video.readyState) jump(); else video.addEventListener('loadedmetadata', jump, { once: true });
    play();
    if (matchMedia('(max-width: 960px)').matches) video.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }));
}

// Let a future consent-managed analytics integration count enquiry clicks.
// No identifiers, form contents, URLs or message text. No network requests.
document.addEventListener('click', event => {
  if (!Array.isArray(window.dataLayer)) return;
  const link = event.target.closest('a[href]');
  if (!link) return;
  const channel = link.hostname === 'wa.me' ? 'whatsapp'
    : link.hostname === 'forms.gle' ? 'quote_form'
    : link.protocol === 'mailto:' ? 'email' : null;
  if (channel) window.dataLayer.push({event: 'contact_click', channel});
});
