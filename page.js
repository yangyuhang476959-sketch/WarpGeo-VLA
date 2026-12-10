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


// Let short vertical gestures turn a page. Taller chapters scroll normally
// between their top and bottom reading positions.
const pages = [stage, ...chapters];
document.documentElement.style.scrollSnapType = 'none';

function adjacentStop(direction) {
  const viewport = document.documentElement.clientHeight;
  const maxY = document.documentElement.scrollHeight - viewport;
  const tops = pages.map(page => page.getBoundingClientRect().top + scrollY);
  const index = tops.findLastIndex(top => top <= scrollY + 2);
  if (index < 0) return null;
  const bottom = i => Math.max(tops[i], pages[i].getBoundingClientRect().bottom + scrollY - viewport);
  if (direction > 0 && index + 1 < pages.length &&
      (index === 0 || scrollY >= bottom(index) - 2)) {
    return Math.min(tops[index + 1], maxY);
  }
  if (direction < 0 && index > 0 && scrollY <= tops[index] + 2) {
    return index === 1 ? 0 : bottom(index - 1);
  }
  return null;
}

function turnPage(top) {
  window.scrollTo({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

function ownsGesture(target) {
  return document.fullscreenElement || target.closest('video, input, textarea, select, [contenteditable="true"], dialog, pre');
}

let wheelEnd;
let wheelDistance = 0;
let wheelHandled = false;
window.addEventListener('wheel', event => {
  if (!event.cancelable || event.ctrlKey || event.shiftKey || ownsGesture(event.target) ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => { wheelHandled = false; wheelDistance = 0; }, 180);
  if (wheelHandled) { event.preventDefault(); return; }
  const direction = Math.sign(event.deltaY);
  const top = adjacentStop(direction);
  if (top === null) { wheelDistance = 0; return; }
  event.preventDefault();
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
  if (Math.sign(wheelDistance) !== direction) wheelDistance = 0;
  wheelDistance += event.deltaY * scale;
  if (Math.abs(wheelDistance) < 8) return;
  wheelHandled = true;
  turnPage(top);
}, { passive: false });

let swipe;
window.addEventListener('touchstart', event => {
  swipe = null;
  if (event.touches.length !== 1 || ownsGesture(event.target)) return;
  const finger = event.touches[0];
  swipe = { x: finger.clientX, y: finger.clientY, up: adjacentStop(-1), down: adjacentStop(1) };
}, { passive: true });
window.addEventListener('touchmove', event => {
  if (!swipe || event.touches.length !== 1 || !event.cancelable) return;
  const finger = event.touches[0];
  const dy = swipe.y - finger.clientY;
  const dx = swipe.x - finger.clientX;
  if (Math.abs(dx) > Math.abs(dy)) { swipe = null; return; }
  const top = dy > 0 ? swipe.down : swipe.up;
  if (top === null) return;
  event.preventDefault();
  if (Math.abs(dy) >= 18 && !swipe.turned) {
    swipe.turned = true;
    turnPage(top);
  }
}, { passive: false });
window.addEventListener('touchend', () => { swipe = null; }, { passive: true });
window.addEventListener('touchcancel', () => { swipe = null; }, { passive: true });
