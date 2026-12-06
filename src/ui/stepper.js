// Shows a list of panels one at a time with Previous / Next, or all at once (D-024).
// Long eliminations stay readable instead of becoming a wall of matrices.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const { el } = PCF.ui;

  function stepper(container, panels) {
    let index = 0;
    let showAll = false;

    const prev = el('button', null, 'Previous');
    const next = el('button', null, 'Next');
    const all = el('button', 'quiet', 'Show all steps');
    [prev, next, all].forEach(b => { b.type = 'button'; });
    const counter = el('span', 'stepper-count');
    counter.setAttribute('aria-live', 'polite');

    const bar = el('div', 'stepper-controls');
    bar.append(prev, counter, next, all);
    const body = el('div', 'stepper-panels');
    panels.forEach(p => body.append(p));
    container.replaceChildren(bar, body);

    function update() {
      panels.forEach((p, i) => { p.hidden = !showAll && i !== index; });
      prev.disabled = showAll || index === 0;
      next.disabled = showAll || index === panels.length - 1;
      counter.textContent = showAll ? `All ${panels.length} steps` : `Step ${index + 1} of ${panels.length}`;
      all.setAttribute('aria-pressed', String(showAll));
    }

    // A disabled button drops keyboard focus, so hand it to the other arrow at the ends.
    prev.addEventListener('click', () => { index--; update(); if (prev.disabled) next.focus(); });
    next.addEventListener('click', () => { index++; update(); if (next.disabled) prev.focus(); });
    all.addEventListener('click', () => { showAll = !showAll; update(); });
    update();
  }

  PCF.ui.stepper = stepper;
})();
