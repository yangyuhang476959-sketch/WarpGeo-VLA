const filters = document.querySelector('.filters');
const buttons = [...filters.querySelectorAll('button')];
const cards = [...document.querySelectorAll('[data-group]')];

function selectGroup(group) {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === group));
  }
  for (const card of cards) {
    card.hidden = card.dataset.group !== group;
    if (card.hidden) {
      for (const player of card.querySelectorAll('video')) player.pause();
    }
  }
}

filters.hidden = false;
selectGroup('outdoor');
for (const button of buttons) {
  button.addEventListener('click', () => selectGroup(button.dataset.filter));
}

const players = [...document.querySelectorAll('.video-card video')];
for (const player of players) {
  player.addEventListener('play', () => {
    for (const other of players) {
      if (other !== player) other.pause();
    }
  });
}

const depthRows = [...document.querySelectorAll('.depth-table tbody tr')];
const depthPlayers = depthRows.flatMap(row => [...row.querySelectorAll('video')]);
for (const row of depthRows) {
  const task = row.querySelector('th span').textContent;
  const button = row.querySelector('[data-depth-play]');
  const views = [...row.querySelectorAll('video')];
  const lead = views[0];
  const otherViews = depthPlayers.filter(view => !views.includes(view));

  function updateButton() {
    const playing = views.some(view => !view.paused && !view.ended);
    button.textContent = playing ? 'Pause' : 'Play';
    button.setAttribute('aria-label', `${button.textContent}: ${task}`);
  }

  for (const view of views) {
    for (const event of ['play', 'pause', 'ended']) view.addEventListener(event, updateButton);
  }
  button.hidden = false;
  updateButton();
  button.addEventListener('click', async () => {
    if (views.some(view => !view.paused && !view.ended)) {
      views.forEach(view => view.pause());
      return;
    }

    otherViews.forEach(view => view.pause());
    const time = lead.ended ? 0 : lead.currentTime;
    try {
      await Promise.all(views.map(view => {
        if (view.currentTime !== time) view.currentTime = time;
        return view.play();
      }));
    } catch {
      views.forEach(view => view.pause());
    }
  });
}
