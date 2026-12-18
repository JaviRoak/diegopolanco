$(function () {
  const book = $('#magazine');
  const stage = document.querySelector('.book-stage');
  const reader = document.querySelector('.book-reader');
  const previous = document.querySelector('.book-arrow--previous');
  const next = document.querySelector('.book-arrow--next');
  const pagination = document.querySelector('.book-pagination');
  const status = document.querySelector('#book-status');
  const totalPages = book.children('.page').length;
  // Números de página según el DOM inicial (Turn.js retira páginas lejanas después).
  const pageElements = book.children('.page').toArray();
  function pageNumberOf(selector) {
    const element = document.querySelector(selector);
    return element ? pageElements.indexOf(element.closest('.page')) + 1 : -1;
  }
  // Nombres: portada, guardas, páginas numeradas (sin contar guardas) y contraportada.
  const pageNames = [];
  let contentNumber = 0;
  pageElements.forEach(function (element, index) {
    if (index === 0) pageNames.push('Portada');
    else if (index === pageElements.length - 1) pageNames.push('Contraportada');
    else if (element.dataset.name) pageNames.push(element.dataset.name);
    else pageNames.push('Página ' + (++contentNumber));
  });
  const contact = document.querySelector('.book-contact');
  document.querySelectorAll('.page-contact-link').forEach(function (link) {
    ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (eventName) {
      link.addEventListener(eventName, function (event) { event.stopPropagation(); });
    });
  });
  // Conservar las referencias aunque Turn.js retire páginas lejanas del DOM.
  const pageImages = book.find('.page > img').toArray();
  const preloadedPages = new Set();
  const pageAspectRatio = 4210 / 2977;
  const transitionDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200;
  // Una sola página solo en pantallas angostas en vertical; en horizontal, siempre las dos.
  const compactLayout = window.matchMedia('(max-width: 900px) and (orientation: portrait)');
  let stops = [];
  const plazaCarousel = document.querySelector('.plaza-carousel');
  const officeCarousel = document.querySelector('.office-carousel');
  const volumeSequence = document.querySelector('.volume-sequence');
  const casitaSequence = document.querySelector('.casita-sequence');
  let bookInteracting = false;
  let syncVolumeSequence = function () {};

  // Página 11: intercalar las plantas con acabados, eléctricas, estructurales e hidráulicas.
  const plansSequence = document.querySelector('.plans-sequence');
  const plansPage = pageNumberOf('.plans-sequence');
  if (plansSequence) {
    const plansTitle = plansSequence.querySelector('.plans-title');
    const plansButtons = plansSequence.querySelectorAll('.plans-switch button');
    const plansTitles = {
      acabados: 'PLANTAS CON ACABADOS',
      electrica: 'PLANTAS ELÉCTRICAS',
      estructural: 'PLANTAS ESTRUCTURALES',
      hidraulica: 'PLANTAS HIDRÁULICAS'
    };
    plansButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        const view = button.dataset.view;
        plansSequence.dataset.view = view;
        plansTitle.textContent = view === 'acabados' ? '' : plansTitles[view];
        plansButtons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
        // Ya descubrió los planos: la pista no vuelve a salir.
        plansSequence.classList.add('hint-dismissed');
      });
      ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (eventName) {
        button.addEventListener(eventName, function (event) { event.stopPropagation(); });
      });
    });

    // La pista aparece al llegar a la página 11 y se va al pasar de página o al cambiar de plano.
    const plansHint = document.querySelector('.plans-hint');
    const hintStage = document.querySelector('.book-stage');
    function placeHint() {
      // La punta de la flecha queda sobre el borde del libro, encima de los botones.
      // Se calcula con la posición final de la página (durante el giro la hoja aún se mueve).
      const magazine = book[0].getBoundingClientRect();
      const stageRect = hintStage.getBoundingClientRect();
      const double = book.turn('display') === 'double';
      const pageWidth = double ? magazine.width / 2 : magazine.width;
      const buttonsCenter = 0.346; // centro de los botones, en fracción del ancho de la página
      plansHint.style.left = (magazine.left + pageWidth * buttonsCenter - stageRect.left) + 'px';
      plansHint.style.top = (magazine.top - stageRect.top) + 'px';
    }
    function showHint(visible) {
      if (!plansHint) return;
      if (visible && !plansSequence.classList.contains('hint-dismissed')) {
        placeHint();
        plansHint.classList.add('is-visible');
      } else {
        plansHint.classList.remove('is-visible');
      }
    }
    plansButtons.forEach(function (button) {
      button.addEventListener('click', function () { showHint(false); });
    });
    book.on('turning', function (event, page) {
      showHint(false);
      // Mostrarla desde que empieza el giro, sin esperar a que termine.
      if (book.turn('view', page).includes(plansPage)) {
        window.setTimeout(function () { showHint(true); }, 60);
      }
    });
    window.addEventListener('resize', function () {
      if (plansHint && plansHint.classList.contains('is-visible')) placeHint();
    });
  }
  let syncCasitaSequence = function () {};

  if (casitaSequence) {
    const viewToggle = casitaSequence.querySelector('.casita-view-toggle');
    let wasVisible = false;

    // Empieza cerrada; el ojito abre o cierra todos los niveles a la vez.
    function showCasitaStep(step) {
      casitaSequence.dataset.step = String(step);
      const open = step === 2;
      viewToggle.hidden = false;
      viewToggle.setAttribute('aria-pressed', String(open));
      const label = open ? 'Ver casa' : 'Ver niveles';
      viewToggle.setAttribute('aria-label', label);
      viewToggle.title = label;
    }

    function resetCasita() {
      casitaSequence.classList.add('is-resetting');
      showCasitaStep(0);
      casitaSequence.getBoundingClientRect();
      requestAnimationFrame(function () { casitaSequence.classList.remove('is-resetting'); });
    }

    viewToggle.addEventListener('click', function () {
      showCasitaStep(casitaSequence.dataset.step === '2' ? 0 : 2);
    });
    ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (eventName) {
      viewToggle.addEventListener(eventName, function (event) { event.stopPropagation(); });
    });
    showCasitaStep(0);

    syncCasitaSequence = function () {
      const visible = !document.hidden && book.turn('view').includes(pageNumberOf('.casita-sequence'));
      if (visible === wasVisible) return;
      wasVisible = visible;
      resetCasita();
    };
  }

  if (volumeSequence) {
    const replay = volumeSequence.querySelector('.volume-replay');
    const images = Array.from(volumeSequence.querySelectorAll('.volume-image'));
    let wasVisible = false;
    let volumeTimers = [];

    function clearVolumeTimers() {
      volumeTimers.forEach(function (timer) { window.clearTimeout(timer); });
      volumeTimers = [];
    }

    function showVolumeStep(value) {
      volumeSequence.dataset.step = String(value);
      const visibleStep = value === 'moving' ? 0 : value === 'moving-final' ? 1 : value;
      images.forEach(function (image, index) {
        image.setAttribute('aria-hidden', String(index > visibleStep));
      });
      replay.hidden = value !== 2;
    }

    function playVolumeSequence() {
      clearVolumeTimers();
      volumeSequence.classList.add('is-resetting');
      showVolumeStep(0);
      volumeSequence.getBoundingClientRect();
      requestAnimationFrame(function () { volumeSequence.classList.remove('is-resetting'); });
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const moveAt = reducedMotion ? 250 : 800;
      const revealSecondAt = moveAt + (reducedMotion ? 80 : 1050);
      const moveFinalAt = revealSecondAt + (reducedMotion ? 300 : 800);
      const revealThirdAt = moveFinalAt + (reducedMotion ? 80 : 1050);
      volumeTimers.push(window.setTimeout(function () { showVolumeStep('moving'); }, moveAt));
      volumeTimers.push(window.setTimeout(function () { showVolumeStep(1); }, revealSecondAt));
      volumeTimers.push(window.setTimeout(function () { showVolumeStep('moving-final'); }, moveFinalAt));
      volumeTimers.push(window.setTimeout(function () { showVolumeStep(2); }, revealThirdAt));
    }

    replay.addEventListener('click', playVolumeSequence);
    ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (eventName) {
      replay.addEventListener(eventName, function (event) { event.stopPropagation(); });
    });
    showVolumeStep(0);

    syncVolumeSequence = function () {
      const visible = !document.hidden && book.turn('view').includes(pageNumberOf('.volume-sequence'));
      if (visible === wasVisible) return;
      wasVisible = visible;
      if (visible) playVolumeSequence();
      else {
        clearVolumeTimers();
        showVolumeStep(0);
      }
    };
  }

  if (officeCarousel) {
    const officeTrack = officeCarousel.querySelector('.office-track');
    Array.from(officeTrack.children).forEach(function (slide) {
      const copy = slide.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelector('img').alt = '';
      officeTrack.appendChild(copy);
    });
  }

  function syncCarouselAnimations() {
    if (!plazaCarousel && !officeCarousel) return;
    const view = book.turn('view');
    const paused = document.hidden || bookInteracting || book.turn('animating');
    if (plazaCarousel) plazaCarousel.classList.toggle('is-paused', paused || !view.includes(pageNumberOf('.plaza-carousel')));
    if (officeCarousel) officeCarousel.classList.toggle('is-paused', paused || !view.includes(pageNumberOf('.office-carousel')));
  }

  function dimensions() {
    const display = compactLayout.matches ? 'single' : 'double';
    const spreadAspectRatio = pageAspectRatio * (display === 'double' ? 2 : 1);
    const layout = getComputedStyle(reader);
    const controlsHeight = Math.max(pagination.offsetHeight, previous.offsetHeight, next.offsetHeight);
    const reservedHeight = parseFloat(layout.paddingTop) + parseFloat(layout.paddingBottom)
      + parseFloat(layout.rowGap) + controlsHeight;
    const availableHeight = Math.max(1, window.innerHeight - reservedHeight);
    const width = Math.min(stage.clientWidth, availableHeight * spreadAspectRatio);
    const height = width / spreadAspectRatio;
    return { width, height, display };
  }

  function pageName(page) {
    return pageNames[page - 1] || '';
  }

  function buildDots(display) {
    stops = [];
    for (let page = 1; page <= totalPages; page++) {
      if (display === 'single' || page === 1 || page % 2 === 0) stops.push(page);
    }
    pagination.replaceChildren();
    stops.forEach(function (page) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'book-dot';
      const label = display === 'double' && page === totalPages
        ? 'Contraportada y contacto'
        : display === 'double' && page > 1 && page < totalPages
        ? (pageName(page) === pageName(page + 1) ? pageName(page) : pageName(page) + ' y ' + pageName(page + 1))
        : pageName(page);
      dot.setAttribute('aria-label', 'Ir a: ' + label);
      dot.setAttribute('aria-controls', 'magazine');
      dot.title = label;
      dot.addEventListener('click', function () { flipTo(page); });
      pagination.appendChild(dot);
    });
  }

  // Saltar lejos: un abanico de hojas pasa sobre el lomo, varias a la vez,
  // mientras el libro salta directo al destino por debajo.
  let riffling = false;
  function currentStopIndex() {
    const view = book.turn('view');
    return stops.findIndex(function (page) { return view.includes(page); });
  }
  // Miniaturas livianas para las hojas del abanico (las originales pesan demasiado).
  function pageSrc(page) {
    const image = pageImages[page - 1];
    const name = image ? image.getAttribute('src').split('/').pop().replace(/\.[a-z]+$/i, '') : '';
    return 'PORTFOLIO_PDF/mini/' + name + '.jpg';
  }
  const riffleThumbs = [];
  function preloadThumbs() {
    for (let page = 1; page <= totalPages; page++) {
      const thumb = new Image();
      thumb.decoding = 'async';
      thumb.src = pageSrc(page);
      if (thumb.decode) thumb.decode().catch(function () {});
      riffleThumbs.push(thumb);
    }
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(preloadThumbs, { timeout: 3000 });
  else window.setTimeout(preloadThumbs, 1500);
  function makeFace(page, back) {
    const face = document.createElement('div');
    face.className = 'riffle-face' + (back ? ' riffle-face--back' : '');
    if (page > 0 && page <= totalPages) {
      const img = document.createElement('img');
      img.src = pageSrc(page);
      img.alt = '';
      img.draggable = false;
      face.appendChild(img);
    }
    return face;
  }
  function riffleTo(page) {
    const fromView = book.turn('view');
    const toView = book.turn('view', page);
    const forward = page > Math.max.apply(null, fromView);
    const double = book.turn('display') === 'double';
    const distance = Math.abs(stops.indexOf(page) - currentStopIndex());
    const count = Math.min(9, Math.max(3, distance));

    const stageRect = stage.getBoundingClientRect();
    const bookRect = book[0].getBoundingClientRect();
    const pageWidth = double ? bookRect.width / 2 : bookRect.width;
    const spineX = double ? bookRect.width / 2 : 0;

    const layer = document.createElement('div');
    layer.className = 'riffle';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.left = (bookRect.left - stageRect.left) + 'px';
    layer.style.top = (bookRect.top - stageRect.top) + 'px';
    layer.style.width = bookRect.width + 'px';
    layer.style.height = bookRect.height + 'px';

    // Hoja fija donde van a caer las demás (lo que se veía antes del salto).
    const landingPage = double ? (forward ? fromView[0] : fromView[1]) : (forward ? 0 : fromView[0] || fromView[1]);
    function addBase(basePage, left) {
      if (!basePage) return;
      const base = makeFace(basePage, false);
      base.classList.add('riffle-base');
      base.style.left = left + 'px';
      base.style.width = pageWidth + 'px';
      base.style.transform = 'translateZ(' + (-(count + 2) * 0.6) + 'px)';
      layer.appendChild(base);
    }
    addBase(landingPage, double ? (forward ? 0 : spineX) : 0);
    // Y la página de destino del otro lado, que queda a la vista cuando se van las hojas.
    const revealPage = double ? (forward ? toView[1] : toView[0]) : (forward ? toView[0] || toView[1] : 0);
    addBase(revealPage, double ? (forward ? spineX : 0) : 0);

    // Páginas intermedias para que se alcance a ver el contenido al pasar.
    const visible = fromView.concat(toView).filter(Boolean);
    const lo = Math.min.apply(null, visible);
    const hi = Math.max.apply(null, visible);
    function between(t) { return Math.round(lo + (hi - lo) * t); }

    const total = 820;
    const each = 520;
    const gap = (total - each) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const sheet = document.createElement('div');
      sheet.className = 'riffle-sheet';
      sheet.style.left = spineX + 'px';
      sheet.style.width = pageWidth + 'px';
      const first = i === 0;
      const last = i === count - 1;
      let front;
      let back;
      if (forward) {
        front = first ? (double ? fromView[1] : fromView[0] || fromView[1]) : between(i / count);
        back = last ? (double ? toView[0] : 0) : between((i + 0.5) / count);
      } else {
        back = first ? fromView[0] : between(1 - i / count);
        front = last ? (double ? toView[1] : toView[0] || toView[1]) : between(1 - (i + 0.5) / count);
      }
      sheet.appendChild(makeFace(front, false));
      sheet.appendChild(makeFace(back, true));
      const z = (count - i) * 0.6;
      const startAngle = forward ? 0 : -180;
      const endAngle = forward ? -180 : 0;
      const zSign = forward ? 1 : -1;
      sheet.animate([
        { transform: 'rotateY(' + startAngle + 'deg) translateZ(' + zSign * z + 'px)' },
        { transform: 'rotateY(' + endAngle + 'deg) translateZ(' + zSign * z + 'px)' }
      ], { duration: each, delay: i * gap, easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)', fill: 'both' });
      layer.appendChild(sheet);
    }
    stage.appendChild(layer);
    // El abanico dibuja todo; el libro real se esconde mientras tanto.
    book[0].style.visibility = 'hidden';

    // Cargar y decodificar ya las imágenes grandes del destino, para que al quitar
    // el abanico no se vea la hoja en blanco un instante (el parpadeo).
    const ready = toView.filter(Boolean).map(function (target) {
      const image = pageImages[target - 1];
      if (!image) return Promise.resolve();
      image.loading = 'eager';
      const pageEl = image.closest('.page');
      const extra = pageEl ? Array.prototype.slice.call(pageEl.querySelectorAll('img')) : [image];
      return Promise.all(extra.map(function (img) {
        img.loading = 'eager';
        return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      }));
    });
    const imagesReady = Promise.race([
      Promise.all(ready),
      new Promise(function (resolve) { window.setTimeout(resolve, 2500); })
    ]);
    const riffleDone = new Promise(function (resolve) { window.setTimeout(resolve, total + 30); });

    // Al terminar (y con las imágenes listas), el libro salta al destino sin animación,
    // oculto bajo el abanico que ya muestra el resultado final, y luego el abanico se desvanece.
    riffling = true;
    Promise.all([imagesReady, riffleDone]).then(function () {
      book.turn('options', { duration: 0 });
      book.turn('page', page);
      book.turn('options', { duration: transitionDuration });
      book[0].style.visibility = '';
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          window.setTimeout(function () {
            layer.classList.add('is-done');
            window.setTimeout(function () {
              layer.remove();
              riffling = false;
            }, 220);
          }, 60);
        });
      });
    });
  }
  function flipTo(page) {
    if (riffling) return;
    const distance = Math.abs(stops.indexOf(page) - currentStopIndex());
    if (distance <= 1 || transitionDuration === 0) {
      book.turn('page', page);
      return;
    }
    riffleTo(page);
  }

  function updateNavigation(targetPage) {
    const view = book.turn('view', targetPage).filter(function (page) { return page > 0 && page <= totalPages; });
    const current = stops.findIndex(function (page) { return view.includes(page); });
    // Turn.js retira del DOM las páginas lejanas; `loading=eager` por sí solo
    // no descarga esas imágenes. Precargar las próximas hojas en la caché.
    const first = Math.max(1, Math.min(...view) - 3);
    const last = Math.min(totalPages, Math.max(...view) + 4);
    for (let page = first; page <= last; page++) {
      const image = pageImages[page - 1];
      image.loading = 'eager';
      if (!preloadedPages.has(page)) {
        preloadedPages.add(page);
        const preload = new Image();
        preload.src = image.src;
      }
    }
    previous.disabled = view.includes(1);
    next.disabled = view.includes(totalPages);
    Array.from(pagination.children).forEach(function (dot, index) {
      if (index === current) dot.setAttribute('aria-current', 'page');
      else dot.removeAttribute('aria-current');
    });
    // Mantener el indicador activo a la vista sin desplazar toda la página.
    const activeDot = pagination.children[current];
    if (activeDot) {
      pagination.scrollLeft = activeDot.offsetLeft - (pagination.clientWidth - activeDot.offsetWidth) / 2;
    }
    status.textContent = view.map(pageName).join(' y ') + '. Vista ' + (current + 1) + ' de ' + stops.length + '.';
  }

  let contactRevealFrame;
  function hideContact() {
    cancelAnimationFrame(contactRevealFrame);
    contact.classList.remove('is-visible');
    contact.setAttribute('aria-hidden', 'true');
  }

  function revealContactAfterClose() {
    cancelAnimationFrame(contactRevealFrame);
    contactRevealFrame = requestAnimationFrame(function () {
      if (bookInteracting || book.turn('page') !== totalPages) return;
      if (compactLayout.matches) {
        contact.style.removeProperty('left');
        contact.style.removeProperty('width');
      } else {
        const stageRect = stage.getBoundingClientRect();
        const coverRight = pageImages[totalPages - 1].getBoundingClientRect().right;
        contact.style.left = Math.max(0, coverRight - stageRect.left) + 'px';
        contact.style.width = Math.max(0, stageRect.right - coverRight) + 'px';
      }
      contact.getBoundingClientRect();
      contact.classList.add('is-visible');
      contact.setAttribute('aria-hidden', 'false');
    });
  }

  // Medir los controles antes de calcular el espacio disponible para el papel.
  buildDots(compactLayout.matches ? 'single' : 'double');
  const initial = dimensions();
  let currentSize = initial;
  stage.style.height = initial.height + 'px';
  book.turn({
    ...initial,
    gradients: true,
    // Mantener el lomo fijo: las tapas cerradas quedan en su propio lado.
    autoCenter: false,
    duration: transitionDuration
  });
  book.css('overflow', 'visible');
  syncCarouselAnimations();
  updateNavigation();
  syncVolumeSequence();
  syncCasitaSequence();
  // Mostrar el destino desde el inicio, sin esperar los 1,2 s del giro.
  book.on('turning turned', function (event, page) {
    updateNavigation(page);
    syncCarouselAnimations();
  });
  book.on('pressed turning', function () {
    bookInteracting = true;
    hideContact();
    syncCarouselAnimations();
  });
  book.on('released turned', function () {
    bookInteracting = false;
    syncCarouselAnimations();
  });
  book.on('turned', syncVolumeSequence);
  book.on('turned', syncCasitaSequence);
  book.on('turned', revealContactAfterClose);
  // Si la hoja vuelve a su sitio sin pasar de página, Turn.js termina con
  // `end` (no con `turned`). Reanudar después de esa animación de regreso.
  book.on('end', function () {
    bookInteracting = false;
    requestAnimationFrame(syncCarouselAnimations);
    revealContactAfterClose();
  });
  document.addEventListener('visibilitychange', syncCarouselAnimations);
  document.addEventListener('visibilitychange', syncVolumeSequence);
  document.addEventListener('visibilitychange', syncCasitaSequence);
  previous.addEventListener('click', function () { if (!riffling) book.turn('previous'); });
  next.addEventListener('click', function () { if (!riffling) book.turn('next'); });

  document.addEventListener('keydown', function (event) {
    if (document.body.classList.contains('intro-active')) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.isContentEditable ||
        /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.key === 'ArrowLeft' && !previous.disabled) {
      event.preventDefault();
      book.turn('previous');
    } else if (event.key === 'ArrowRight' && !next.disabled) {
      event.preventDefault();
      book.turn('next');
    }
  });

  let resizeFrame;
  function scheduleResize() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(function () {
      const size = dimensions();
      if (size.display === currentSize.display && Math.abs(size.width - currentSize.width) < 0.5
          && Math.abs(size.height - currentSize.height) < 0.5) {
        revealContactAfterClose();
        return;
      }
      book.turn('stop');
      if (book.turn('display') !== size.display) {
        book.turn('display', size.display);
        buildDots(size.display);
      }
      book.turn('size', size.width, size.height);
      book.css('overflow', 'visible');
      stage.style.height = size.height + 'px';
      currentSize = size;
      updateNavigation();
      syncCarouselAnimations();
      revealContactAfterClose();
    });
  }
  window.addEventListener('resize', scheduleResize);
  window.addEventListener('orientationchange', scheduleResize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleResize);
  compactLayout.addEventListener('change', scheduleResize);
  // También responder a cambios del contenedor sin interrumpir giros innecesariamente.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleResize).observe(stage);
});
