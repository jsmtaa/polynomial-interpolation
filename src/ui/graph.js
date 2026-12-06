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

  // points: [{ x, y }] as numbers; curve: [{ x, y }] sampled numbers.
  function drawGraph(canvas, points, curve) {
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
        scales: { x: axis('x'), y: axis('y') },
      },
      plugins: [pointLabels],
    });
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
