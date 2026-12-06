// Shows a list of panels one at a time with Previous / Next, or all at once (D-024).
// Long eliminations stay readable instead of becoming a wall of matrices.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const { el } = PCF.ui;

  // count: number of steps; build(i) returns the panel for step i. Only the panels on
  // screen are built: at 25 points one snapshot is 650 numbers, so building all of them
  // up front would freeze the page.
  function stepper(container, count, build) {
    // Redrawing the same steps (number switch) keeps the position, stored on the container.
    const same = Number(container.dataset.count) === count;
    let index = same ? Number(container.dataset.index) : 0;
    let showAll = same && container.dataset.showAll === 'true';

    const prev = el('button', null, 'Previous');
    const next = el('button', null, 'Next');
    const all = el('button', 'quiet', 'Show all steps');
    [prev, next, all].forEach(b => { b.type = 'button'; });
    const counter = el('span', 'stepper-count');
    counter.setAttribute('aria-live', 'polite');

    const bar = el('div', 'stepper-controls');
    bar.append(prev, counter, next, all);
    const body = el('div', 'stepper-panels');
    container.replaceChildren(bar, body);

    function update() {
      const shown = showAll ? [...Array(count).keys()] : [index];
      body.replaceChildren(...shown.map(build));
      prev.disabled = showAll || index === 0;
      next.disabled = showAll || index === count - 1;
      counter.textContent = showAll ? `All ${count} steps` : `Step ${index + 1} of ${count}`;
      all.setAttribute('aria-pressed', String(showAll));
      Object.assign(container.dataset, { count, index, showAll });
    }

    // A disabled button drops keyboard focus, so hand it to the other arrow at the ends.
    prev.addEventListener('click', () => { index--; update(); if (prev.disabled) next.focus(); });
    next.addEventListener('click', () => { index++; update(); if (next.disabled) prev.focus(); });
    all.addEventListener('click', () => { showAll = !showAll; update(); });
    update();
  }

  PCF.ui.stepper = stepper;
})();
