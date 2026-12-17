$(function () {
  const book = $('#magazine');
  const stage = document.querySelector('.book-stage');
  const reader = document.querySelector('.book-reader');
  const previous = document.querySelector('.book-arrow--previous');
  const next = document.querySelector('.book-arrow--next');
  const pagination = document.querySelector('.book-pagination');
  const status = document.querySelector('#book-status');
  const totalPages = book.children('.page').length;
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
  const compactLayout = window.matchMedia('(max-width: 900px)');
  let stops = [];
  const plazaCarousel = document.querySelector('.plaza-carousel');
  const officeCarousel = document.querySelector('.office-carousel');
  const volumeSequence = document.querySelector('.volume-sequence');
  const casitaSequence = document.querySelector('.casita-sequence');
  let bookInteracting = false;
  let syncVolumeSequence = function () {};

  // Página 11: intercalar las plantas con acabados, eléctricas, estructurales e hidráulicas.
  const plansSequence = document.querySelector('.plans-sequence');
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
      if (book.turn('view', page).includes(12)) {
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
      const visible = !document.hidden && book.turn('view').includes(11);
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
      const visible = !document.hidden && book.turn('view').includes(15);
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
    if (plazaCarousel) plazaCarousel.classList.toggle('is-paused', paused || !view.includes(17));
    if (officeCarousel) officeCarousel.classList.toggle('is-paused', paused || !view.includes(19));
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
    if (page === 1) return 'Portada';
    if (page === totalPages) return 'Contraportada';
    return 'Página ' + (page - 1);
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
        ? 'Páginas ' + (page - 1) + ' y ' + page
        : pageName(page);
      dot.setAttribute('aria-label', 'Ir a: ' + label);
      dot.setAttribute('aria-controls', 'magazine');
      dot.title = label;
      dot.addEventListener('click', function () { flipTo(page); });
      pagination.appendChild(dot);
    });
  }

  // Saltar lejos: pasar todas las hojas intermedias rápido, una tras otra,
  // en vez de voltear una sola hoja hasta el destino.
  let flipTarget = null;
  function currentStopIndex() {
    const view = book.turn('view');
    return stops.findIndex(function (page) { return view.includes(page); });
  }
  function flipStep() {
    const from = currentStopIndex();
    const to = stops.indexOf(flipTarget);
    if (from === -1 || to === -1 || from === to) {
      flipTarget = null;
      book.turn('options', { duration: transitionDuration });
      return;
    }
    const remaining = Math.abs(to - from);
    // Más rápido mientras más hojas faltan; la última va a velocidad normal.
    const duration = remaining === 1 ? Math.min(transitionDuration, 550) : Math.max(140, Math.min(260, 1500 / remaining));
    book.turn('options', { duration: transitionDuration ? duration : 0 });
    book.turn('page', stops[from + Math.sign(to - from)]);
  }
  function flipTo(page) {
    const distance = Math.abs(stops.indexOf(page) - currentStopIndex());
    if (distance <= 1 || transitionDuration === 0) {
      flipTarget = null;
      book.turn('page', page);
      return;
    }
    const running = flipTarget !== null;
    flipTarget = page;
    if (!running && !book.turn('animating')) flipStep();
  }
  function cancelFlip() {
    if (flipTarget === null) return;
    flipTarget = null;
    book.turn('options', { duration: transitionDuration });
  }
  book.on('turned', function () {
    if (flipTarget !== null) window.setTimeout(flipStep, 0);
  });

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
  previous.addEventListener('click', function () { cancelFlip(); book.turn('previous'); });
  next.addEventListener('click', function () { cancelFlip(); book.turn('next'); });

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
  compactLayout.addEventListener('change', scheduleResize);
  // También responder a cambios del contenedor sin interrumpir giros innecesariamente.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleResize).observe(stage);
});
