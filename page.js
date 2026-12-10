const hero = document.querySelector('.hero');
const stage = document.querySelector('.hero-stage');
const wall = document.querySelector('.hero-backdrop');
const chapters = [...document.querySelectorAll('.chapter')];
const flights = [...wall.querySelectorAll('video')];
const motionButton = document.querySelector('.motion-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = matchMedia('(max-width: 700px)');
let userPaused = reducedMotion.matches;
let heroVisible = true;
let scrollFrame = 0;

function controlWall() {
  motionButton.dataset.paused = String(userPaused);
  motionButton.setAttribute('aria-label', userPaused ? 'Play background video' : 'Pause background video');
  for (const [index, flight] of flights.entries()) {
    if (!heroVisible || userPaused || (smallScreen.matches && index >= 4)) {
      flight.pause();
    } else {
      flight.play().catch(() => {});
    }
  }
}

function smoothstep(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function updateScroll() {
  scrollFrame = 0;
  if (reducedMotion.matches) return;

  const stageBounds = stage.getBoundingClientRect();
  const pinDistance = Math.max(1, stageBounds.height - hero.offsetHeight);
  const viewport = document.documentElement.clientHeight;
  const entries = chapters.map(chapter => 1 - chapter.getBoundingClientRect().top / viewport);
  const progress = -stageBounds.top / pinDistance;
  const fade = smoothstep((progress - .12) / 1.03);
  const introFade = smoothstep((progress - .04) / 1.02);
  hero.style.setProperty('--wall-fade', 1 - fade * .94);
  hero.style.setProperty('--wall-zoom', 1 + smoothstep(progress / 1.5) * .1);
  hero.style.setProperty('--intro-fade', 1 - introFade * .94);
  hero.style.setProperty('--intro-rise', `${introFade * -50}px`);

  for (const [index, chapter] of chapters.entries()) {
    const entry = entries[index];
    chapter.style.setProperty('--heading-entry', smoothstep((entry - .02) / .38));
    chapter.style.setProperty('--content-entry', smoothstep((entry - .10) / .38));
  }
}

motionButton.hidden = false;
motionButton.addEventListener('click', () => {
  userPaused = !userPaused;
  controlWall();
});
reducedMotion.addEventListener('change', () => {
  userPaused = reducedMotion.matches;
  controlWall();
  updateScroll();
});
smallScreen.addEventListener('change', controlWall);
function scheduleScrollUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}
window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
window.addEventListener('resize', scheduleScrollUpdate);
controlWall();
updateScroll();

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    controlWall();
  }).observe(hero);
}

const citationButton = document.querySelector('#copy-citation');
const citationText = document.querySelector('#bibtex');
const copyStatus = document.querySelector('.copy-status');
citationButton.hidden = false;
citationButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(citationText.textContent.trim());
    copyStatus.textContent = 'BibTeX copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(citationText);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = 'BibTeX selected. Press Ctrl+C or Command+C to copy.';
  }
});

