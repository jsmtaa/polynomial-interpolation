// Hover or focus anything that belongs to point Pi (D-026, item 6): Pi is highlighted
// everywhere and the other points fade. Elements say which point they belong to with
// data-point="i" (0-based); the graph dots join in through PCF.ui.traceGraph.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  let current = null;

  function trace(i) {
    if (i === current) return;
    current = i;
    document.body.classList.toggle('tracing', i !== null);
    document.querySelectorAll('[data-point]').forEach(node => {
      node.classList.toggle('is-traced', node.dataset.point === String(i));
    });
    PCF.ui.traceGraph(i);
  }

  function pointOf(target) {
    const owner = target.closest ? target.closest('[data-point]') : null;
    return owner ? Number(owner.dataset.point) : null;
  }

  // One listener for the whole page, so rows drawn later need no wiring of their own.
  document.addEventListener('mouseover', e => trace(pointOf(e.target)));
  document.addEventListener('focusin', e => trace(pointOf(e.target)));
  document.addEventListener('focusout', e => { if (!e.relatedTarget) trace(null); });

  PCF.ui.trace = trace;
})();
