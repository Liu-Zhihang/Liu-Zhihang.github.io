const gallery = document.querySelector('#terrain-gallery');
const links = [...gallery.querySelectorAll('[data-replay]')];
const panels = [...gallery.querySelectorAll('.replay')];

function selectReplay(panelId) {
  if (!panels.some(panel => panel.id === panelId)) return;
  for (const panel of panels) {
    panel.hidden = panel.id !== panelId;
    if (panel.hidden) panel.querySelector('video').pause();
  }
  for (const link of links) {
    if (link.hash === '#' + panelId) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

gallery.dataset.ready = 'true';
selectReplay(location.hash.slice(1).startsWith('replay-') ? location.hash.slice(1) : panels[0].id);
for (const link of links) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectReplay(link.hash.slice(1));
    history.replaceState(null, '', link.hash);
  });
}
window.addEventListener('hashchange', () => selectReplay(location.hash.slice(1)));
document.addEventListener('toggle', event => {
  if (event.target.matches('details') && !event.target.open) {
    for (const video of event.target.querySelectorAll('video')) video.pause();
  }
}, true);
