// Escena de entrada: el portafolio cerrado se endereza y se coloca
// exactamente donde está la portada del libro real, luego se abre.
(function () {
  // Aviso de girar el teléfono: se puede descartar para seguir en vertical.
  const rotateSkip = document.querySelector('.rotate-skip');
  if (rotateSkip) {
    let rotateTimer;
    function dismissRotatePrompt() {
      window.clearTimeout(rotateTimer);
      document.documentElement.classList.add('allow-portrait');
      sessionStorage.setItem('allow-portrait', '1');
    }
    if (sessionStorage.getItem('allow-portrait')) dismissRotatePrompt();
    else rotateTimer = window.setTimeout(dismissRotatePrompt, 5000);
    rotateSkip.addEventListener('click', dismissRotatePrompt);
  }
})();

(function () {
  const intro = document.querySelector('.book-intro');
  if (!intro) return;
  const openButton = intro.querySelector('.intro-open');
  const bookPos = intro.querySelector('.intro-book-pos');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let opened = false;

  function coverRect() {
    const wrapper = document.querySelector('#magazine .page-wrapper[page="1"]') ||
      document.querySelector('#magazine .page');
    return wrapper ? wrapper.getBoundingClientRect() : null;
  }

  function finish() {
    intro.classList.add('is-leaving');
    document.body.classList.remove('intro-active');
    window.setTimeout(function () {
      intro.remove();
      if (window.jQuery) window.jQuery('#magazine').turn('next');
    }, reducedMotion ? 50 : 700);
  }

  function open() {
    if (opened) return;
    opened = true;
    const target = coverRect();
    const from = bookPos.getBoundingClientRect();
    if (target && target.width > 0) {
      const scale = target.width / from.width;
      const dx = (target.left + target.width / 2) - (from.left + from.width / 2);
      const dy = (target.top + target.height / 2) - (from.top + from.height / 2);
      bookPos.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')';
    }
    intro.classList.add('is-opening');
    window.setTimeout(finish, reducedMotion ? 50 : 1350);
  }

  openButton.addEventListener('click', open);
  intro.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });
  openButton.focus({ preventScroll: true });
})();
