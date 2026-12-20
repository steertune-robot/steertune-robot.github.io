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
  controls.innerHTML = `<button type="button" data-toggle></button><input type="range" min="0" max="100" step="0.1" value="0" aria-label="Seek teaser"><span data-time>0:00</span><button type="button" data-sound>Sound on</button><button type="button" data-fullscreen>Full screen</button>`;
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
      seek.setAttribute('aria-valuetext', `${format(video.currentTime)} of ${format(video.duration)}`);
      time.textContent = `${format(video.currentTime)} / ${format(video.duration)}`;
    }
    sound.textContent = video.muted ? 'Sound on' : 'Sound off';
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
