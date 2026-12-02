(() => {
  const board = document.querySelector('[data-approach-board]');
  if (!board) return;
  const notes = [...board.querySelectorAll('[data-approach-note]')];
  const svg = board.querySelector('.approach-connections');
  const thread = svg.querySelector('path');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame;

  function drawThread() {
    const bounds = board.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    svg.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    const points = notes.map((note) => {
      const rect = note.getBoundingClientRect();
      return `${rect.left - bounds.left + rect.width / 2} ${rect.top - bounds.top + rect.height / 2}`;
    });
    thread.setAttribute('d', points.map((point, index) => `${index ? 'L' : 'M'}${point}`).join(' '));
  }

  function scheduleDraw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(drawThread);
  }

  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(scheduleDraw);
    resize.observe(board);
    notes.forEach((note) => resize.observe(note));
  } else {
    window.addEventListener('resize', scheduleDraw, {passive: true});
  }
  drawThread();

  // Keep the dashed thread still while this section is outside the viewport.
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      board.classList.toggle('is-in-view', entry.isIntersecting);
    });
    board.classList.add('is-motion-managed');
    visibility.observe(board);
  }

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        reveal.unobserve(entry.target);
      }
    }, {threshold: .08, rootMargin: '0px 0px -20px 0px'});
    notes.forEach((note) => reveal.observe(note));
    board.classList.add('is-enhanced');
    reducedMotion.addEventListener('change', () => {
      if (!reducedMotion.matches) return;
      notes.forEach((note) => note.classList.add('is-visible'));
      reveal.disconnect();
    });
  }
})();
