// The graph (D-024 "the graph as the payoff"): curve in ink, points as dots in their
// point colours, each with its P-label so colour is never the only cue.
(function () {
  'use strict';
  const PCF = globalThis.PCF;

  let chart = null;
  let colours = [];
  let traced = null;   // point index being traced (hover/focus), or null

  // Colours live in styles/main.css only; read them so a restyle touches one file.
  const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  // Draws "P1", "P2", … above each input point.
  const pointLabels = {
    id: 'pointLabels',
    afterDatasetsDraw(c) {
      const meta = c.getDatasetMeta(1);
      const ctx = c.ctx;
      ctx.save();
      ctx.font = '700 13px "Atkinson Hyperlegible", sans-serif';
      ctx.textAlign = 'center';
      meta.data.forEach((pt, i) => {
        ctx.globalAlpha = traced === null || traced === i ? 1 : 0.35;
        ctx.fillStyle = cssVar('--p' + (i % PCF.ui.PALETTE_SIZE));
        ctx.fillText('P' + (i + 1), pt.x, pt.y - 12);
      });
      ctx.restore();
    },
  };

  // points: [{ x, y }] as numbers; curve: [{ x, y }] sampled numbers;
  // xLabels: optional Map x → label (month names in market mode, D-015).
  function drawGraph(canvas, points, curve, xLabels) {
    const ink = cssVar('--ink');
    const grid = cssVar('--grid');
    traced = null;
    colours = points.map((_, i) => cssVar('--p' + (i % PCF.ui.PALETTE_SIZE)));
    const font = { family: '"Atkinson Hyperlegible", sans-serif', size: 13 };
    const axis = title => ({
      title: { display: true, text: title, color: ink, font },
      grid: { color: grid },
      border: { color: cssVar('--muted') },
      ticks: { color: ink, font },
    });

    if (chart) chart.destroy();
    chart = new Chart(canvas, {
      type: 'scatter',
      data: {
        datasets: [
          { label: 'P(x)', data: curve, showLine: true, pointRadius: 0, borderColor: ink, borderWidth: 2 },
          { label: 'Points', data: points, pointRadius: 6, pointHoverRadius: 7,
            backgroundColor: colours, borderColor: cssVar('--paper'), borderWidth: 2 },
        ],
      },
      options: {
        animation: false,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        // Hovering a dot traces that point through the whole page (D-026).
        onHover: (event, active) => {
          const dot = active.find(a => a.datasetIndex === 1);
          PCF.ui.trace(dot ? dot.index : null);
        },
        scales: {
          x: fitAxis(xLabels ? monthAxis(axis('month'), xLabels) : axis('x'), points.map(p => p.x), 0.05),
          y: fitAxis(axis('y'), points.map(p => p.y), 0.5),
        },
      },
      plugins: [pointLabels],
    });
  }

  // Both axes follow the points, padded by a share of their spread. The y-axis does not
  // follow the curve: at high degree the curve can swing thousands of times higher between
  // points (D-014), which would squash the points into a flat line. The curve then leaves
  // the chart, which shows the swinging honestly. The x padding keeps edge dots and labels
  // inside the chart (the curve itself is drawn only between the points: no forecasting).
  function fitAxis(base, values, share) {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = (hi - lo) * share || 1;
    base.min = lo - pad;
    base.max = hi + pad;
    base.ticks.includeBounds = false;   // no odd tick labels like -1.3 at the padded ends
    return base;
  }

  // Market mode: ticks at whole months, labelled "Jan 2025"; other ticks stay empty.
  function monthAxis(base, xLabels) {
    base.ticks.stepSize = 1;
    base.ticks.autoSkip = true;
    base.ticks.callback = value => xLabels.get(value) || '';
    return base;
  }

  // Pi stays bright and larger, the other dots fade.
  function traceGraph(i) {
    if (!chart) return;
    traced = i;
    const dots = chart.data.datasets[1];
    dots.backgroundColor = colours.map((c, k) => (i === null || k === i ? c : c + '59'));   // 59 ≈ 35% alpha
    dots.pointRadius = colours.map((_, k) => (k === i ? 8 : 6));
    chart.update('none');
  }

  PCF.ui.drawGraph = drawGraph;
  PCF.ui.traceGraph = traceGraph;
})();
