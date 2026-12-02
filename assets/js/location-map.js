// Load the ad-free map only when the visitor expands the card.
(() => {
  const map = document.querySelector('[data-location-map]');
  if (!map) return;
  const card = map.querySelector('.location-map-card');
  const toggle = map.querySelector('.location-map-toggle');
  const actionText = map.querySelector('.location-map-action-text');
  const live = map.querySelector('.location-map-live');
  const iframe = live.querySelector('iframe');
  const loading = live.querySelector('.location-map-loading');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let loadTimer;

  function resetTilt() {
    cancelAnimationFrame(frame);
    card.style.setProperty('--map-rotate-x', '0deg');
    card.style.setProperty('--map-rotate-y', '0deg');
  }

  function setExpanded(expanded) {
    resetTilt();
    card.dataset.expanded = String(expanded);
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', `${expanded ? 'Свернуть' : 'Развернуть'} карту: Краснодар, улица Янковского, 171`);
    live.hidden = !expanded;
    actionText.textContent = expanded ? 'Свернуть карту' : 'Развернуть карту';
    if (expanded && !iframe.hasAttribute('src')) {
      iframe.src = iframe.dataset.src;
      loadTimer = setTimeout(() => {
        loading.textContent = 'Карта загружается дольше обычного. Можно открыть её по ссылке ниже.';
      }, 12000);
    }
  }

  iframe.addEventListener('load', () => {
    if (!iframe.hasAttribute('src')) return;
    clearTimeout(loadTimer);
    loading.hidden = true;
    live.dataset.loaded = 'true';
  });
  toggle.addEventListener('click', () => setExpanded(toggle.getAttribute('aria-expanded') !== 'true'));
  map.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setExpanded(false);
      toggle.focus({preventScroll:true});
    }
  });
  // Tilt only the closed preview; the live map stays still while panning/zooming.
  map.addEventListener('pointermove', (event) => {
    if (toggle.getAttribute('aria-expanded') === 'true' || reducedMotion.matches || !finePointer.matches || event.pointerType === 'touch') return;
    const rect = map.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (rect.width / 2)));
    const y = Math.max(-1, Math.min(1, (event.clientY - rect.top - rect.height / 2) / (rect.height / 2)));
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      card.style.setProperty('--map-rotate-x', `${-y * 5}deg`);
      card.style.setProperty('--map-rotate-y', `${x * 5}deg`);
    });
  });
  map.addEventListener('pointerleave', resetTilt);
  toggle.addEventListener('blur', resetTilt);
  reducedMotion.addEventListener('change', resetTilt);
  finePointer.addEventListener('change', resetTilt);
})();
