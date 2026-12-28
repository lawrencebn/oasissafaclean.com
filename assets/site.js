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

// "How we work" video: plays silently while on screen, unless the visitor pauses it or prefers reduced motion
const video = document.querySelector('.player video');
if (video) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let onScreen = false, stoppedByVisitor = calm, autoPausing = false;
  const play = () => video.play().catch(() => {});
  const sound = document.querySelector('.film-sound');
  const silent = () => video.muted || video.volume === 0;
  const syncSound = () => {
    // Only the silent preview repeats. Let the offer stay on screen after narration.
    video.loop = silent();
    sound.querySelector('span').textContent = video.ended ? 'Replay with sound'
      : silent() ? 'Play with sound' : video.paused ? 'Resume with sound' : 'Mute';
  };
  sound.hidden = false;
  sound.addEventListener('click', () => {
    if (!silent() && !video.paused) {
      video.muted = true;
      return;
    }
    // Start the story at the beginning even if the silent preview is halfway through.
    if (silent() || video.ended) video.currentTime = 0;
    if (!video.volume) video.volume = 1;
    video.muted = false;
    play();
  });
  ['volumechange', 'play', 'pause', 'ended'].forEach(event => video.addEventListener(event, syncSound));
  syncSound();
  video.addEventListener('pause', () => {
    if (!autoPausing && onScreen && !video.seeking) stoppedByVisitor = true;
    autoPausing = false;
  });
  video.addEventListener('play', () => { stoppedByVisitor = false; });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.intersectionRatio >= 0.45;
    if (onScreen && silent() && !calm && !stoppedByVisitor) play();
    else if (!onScreen && !video.paused) { autoPausing = true; video.pause(); }
  }, { threshold: 0.45 }).observe(video);

  // Steps follow the video, and choosing one jumps to it
  const steps = [...document.querySelectorAll('.step')];
  const mark = () => {
    let current = 0;
    steps.forEach((s, i) => { if (video.currentTime >= s.dataset.t - 0.5) current = i; });
    steps.forEach((s, i) => i === current ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current'));
  };
  if (steps.length) { video.addEventListener('timeupdate', mark); video.addEventListener('seeked', mark); }
  steps.forEach(s => s.addEventListener('click', () => {
    const go = () => { video.currentTime = Number(s.dataset.t); play(); };
    if (video.readyState) go();
    else { video.addEventListener('loadedmetadata', go, { once: true }); video.load(); }
    if (matchMedia('(max-width: 960px)').matches) video.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }));
}
