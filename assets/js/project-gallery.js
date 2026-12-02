(() => {
  const gallery = document.querySelector('#project-gallery');
  if (typeof gallery?.showModal !== 'function') return;

  function readPhoto(image) {
    const width = Number(image.getAttribute('width'));
    const height = Number(image.getAttribute('height'));
    return {
      src: image.getAttribute('src'),
      alt: image.alt,
      aspectRatio: width > 0 && height > 0 ? width / height : 4 / 3,
    };
  }

  const title = gallery.querySelector('#project-gallery-title');
  const image = gallery.querySelector('.project-gallery-image');
  const status = gallery.querySelector('.project-gallery-status');
  const thumbnails = gallery.querySelector('.project-gallery-thumbnails');
  const previous = gallery.querySelector('.project-gallery-previous');
  const next = gallery.querySelector('.project-gallery-next');
  let photos = [];
  let photoIndex = 0;
  let opener;
  let backdropPressed = false;

  function showLoadedPhoto() {
    if (!image.complete || !image.naturalWidth || image.currentSrc !== image.src) return;
    image.hidden = false;
    status.hidden = true;
  }

  function showPhoto(index) {
    const photo = photos[index];
    if (!photo) return;

    photoIndex = index;
    gallery.style.setProperty('--gallery-ratio', photo.aspectRatio);
    const focused = document.activeElement;
    previous.hidden = index === 0;
    next.hidden = index === photos.length - 1;
    if (focused === previous && previous.hidden) next.focus({ preventScroll: true });
    if (focused === next && next.hidden) previous.focus({ preventScroll: true });

    const selected = thumbnails.children[index];
    thumbnails.querySelector('[aria-current="true"]')?.removeAttribute('aria-current');
    selected.setAttribute('aria-current', 'true');
    if (thumbnails.contains(focused)) selected.focus({ preventScroll: true });
    if (gallery.open) selected.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });

    status.textContent = 'Загружаем фото…';
    status.hidden = false;
    image.hidden = true;
    image.alt = photo.alt;
    image.src = photo.src;
    showLoadedPhoto();
  }

  function openProject(link) {
    const card = link.closest('.project-card');
    const cover = card.querySelector('img');
    const extra = card.querySelector('.project-photos');
    photos = [cover, ...(extra?.content.querySelectorAll('img') ?? [])].map(readPhoto);
    title.textContent = card.querySelector('h3').textContent.trim();
    thumbnails.replaceChildren(...photos.map((photo, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Фото ${index + 1}. ${photo.alt}`);
      const thumbnail = document.createElement('img');
      thumbnail.alt = '';
      thumbnail.src = photo.src;
      button.append(thumbnail);
      button.addEventListener('click', () => showPhoto(index));
      return button;
    }));
    thumbnails.scrollLeft = 0;
    opener = link;
    showPhoto(0);
    gallery.showModal();
  }

  document.querySelectorAll('#projects .project-open').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', gallery.id);
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      openProject(link);
    });
  });

  image.addEventListener('load', showLoadedPhoto);
  image.addEventListener('error', () => {
    if (!gallery.open) return;
    status.textContent = 'Не удалось открыть фото.';
    status.hidden = false;
  });
  previous.addEventListener('click', () => showPhoto(photoIndex - 1));
  next.addEventListener('click', () => showPhoto(photoIndex + 1));

  gallery.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showPhoto(photoIndex + (event.key === 'ArrowRight' ? 1 : -1));
  });

  gallery.addEventListener('pointerdown', (event) => {
    backdropPressed = event.target === gallery;
  });
  gallery.addEventListener('click', (event) => {
    if (backdropPressed && event.target === gallery) gallery.close();
  });
  gallery.addEventListener('close', () => {
    if (gallery.open) return;
    image.hidden = true;
    image.removeAttribute('src');
    thumbnails.replaceChildren();
    opener?.focus({ preventScroll: true });
    opener = undefined;
    backdropPressed = false;
  });
})();
