// The sticky route 1 · 2 · … · 6 (D-026, item 9): marks the step in view.
// "In view" = the lowest step whose top has passed 35% of the window height; at the very
// bottom of the page it is the last step, which may never reach that line.
(function () {
  'use strict';
  const links = [...document.querySelectorAll('.route a')];

  function update() {
    const page = document.scrollingElement;
    const line = page.clientHeight * 0.35;
    const steps = [...document.querySelectorAll('.path-step:not([hidden])')];
    let current = steps[0];
    if (page.scrollTop > 0 && page.scrollTop + page.clientHeight >= page.scrollHeight - 2) {
      current = steps[steps.length - 1];
    } else {
      // Steps 1 and 6 share a row on wide screens; on a tie the earlier one (1) wins.
      let bestTop = -Infinity;
      steps.forEach(step => {
        const top = step.getBoundingClientRect().top;
        if (top <= line && top > bestTop) { bestTop = top; current = step; }
      });
    }
    links.forEach(a => {
      if (a.hash === '#' + current.id) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
    });
  }

  let pending = false;
  document.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; update(); });
  }, { passive: true });
  update();
})();
