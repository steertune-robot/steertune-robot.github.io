/* Keep the supplied edit at its original speed. Native controls remain usable
 * without JavaScript; automatic playback is muted and limited to the viewport. */
(() => {
  const video = document.querySelector('[data-asset="teaser-video"]');
  if (!video) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let intended = !reduced.matches;
  let visible = false;
  let managedPause = false;
  let blocked = false;
  let pending = false;
  video.muted = true;
  const controls = document.createElement('div');
  controls.className = 'teaser-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Teaser playback');
  controls.innerHTML = `<button type="button" data-toggle></button><input type="range" min="0" max="100" step="0.1" value="0" aria-label="Seek teaser"><span data-time>0:00</span><button type="button" data-sound>Sound on</button><button type="button" data-fullscreen aria-label="Full screen" title="Full screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>`;
  video.after(controls);
  const toggle = controls.querySelector('[data-toggle]');
  const seek = controls.querySelector('input');
  const sound = controls.querySelector('[data-sound]');
  const time = controls.querySelector('[data-time]');
  const format = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  function updateControls() {
    window.SteertuningPlayback.set(toggle, video.paused ? 'play' : 'pause', video.paused ? 'Play teaser' : 'Pause teaser');
    if (Number.isFinite(video.duration)) {
      seek.max = video.duration;
      seek.value = video.currentTime;
      seek.style.setProperty('--progress', `${100 * video.currentTime / video.duration}%`);
      seek.setAttribute('aria-valuetext', `${format(video.currentTime)} of ${format(video.duration)}`);
      time.textContent = `${format(video.currentTime)} / ${format(video.duration)}`;
    }
    const soundState = video.muted ? 'muted' : 'audible';
    if (sound.dataset.state !== soundState) {
      sound.dataset.state = soundState;
      sound.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>${video.muted ? '<path d="m16 9 6 6m0-6-6 6"/>' : '<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>'}</svg>`;
    }
    sound.title = video.muted ? 'Unmute teaser' : 'Mute teaser';
    sound.setAttribute('aria-label', video.muted ? 'Unmute teaser' : 'Mute teaser');
  }
  toggle.addEventListener('click', () => {
    intended = video.paused;
    blocked = false;
    reconcile();
    updateControls();
  });
  seek.addEventListener('input', () => { video.currentTime = Number(seek.value); updateControls(); });
  sound.addEventListener('click', () => { video.muted = !video.muted; updateControls(); });
  controls.querySelector('[data-fullscreen]').addEventListener('click', () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  });
  ['play', 'pause', 'timeupdate', 'loadedmetadata', 'volumechange'].forEach(event => video.addEventListener(event, updateControls));
  updateControls();
  video.controls = false;


  function reconcile() {
    if (!visible || document.hidden || !intended || blocked) {
      if (!video.paused) {
        managedPause = true;
        video.pause();
      }
      return;
    }
    if (!video.paused || pending) return;
    pending = true;
    video.play().catch((error) => {
      if (error.name !== 'AbortError') blocked = true;
    }).finally(() => {
      pending = false;
      reconcile();
    });
  }

  video.addEventListener('play', () => {
    intended = true;
    blocked = false;
  });
  video.addEventListener('pause', () => {
    if (managedPause) managedPause = false;
    else intended = false;
  });
  document.addEventListener('visibilitychange', reconcile);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      intended = false;
      reconcile();
    }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      reconcile();
    }, { threshold: [0, 0.15] }).observe(video);
  }
})();
