/* ═══════════════════════════════════════════════════════════
   chart.js — Graphique donut (Canvas API pure, sans librairie)
   Expose : window.BudgetChart
   ═══════════════════════════════════════════════════════════ */

const BudgetChart = (() => {
  'use strict';

  /* Couleurs identiques à celles de BudgetUI */
  const CATEGORY_COLORS = {
    'Alimentation': '#f97316',
    'Logement':     '#3b82f6',
    'Transport':    '#8b5cf6',
    'Loisirs':      '#ec4899',
    'Santé':        '#14b8a6',
    'Autres':       '#94a3b8',
  };

  /* Formateur compact (sans décimales) */
  const compactFmt = new Intl.NumberFormat('fr-FR', {
    style:                 'currency',
    currency:              'EUR',
    maximumFractionDigits: 0,
  });

  const fullFmt = new Intl.NumberFormat('fr-FR', {
    style:    'currency',
    currency: 'EUR',
  });

  /* ── Dessin d'une tranche de donut ── */
  function _drawSlice(ctx, cx, cy, outerR, innerR, startAngle, endAngle, color) {
    ctx.beginPath();
    // Arc extérieur sens horaire
    ctx.arc(cx, cy, outerR, startAngle, endAngle, false);
    // Ligne vers l'arc intérieur
    ctx.lineTo(
      cx + Math.cos(endAngle) * innerR,
      cy + Math.sin(endAngle) * innerR
    );
    // Arc intérieur sens anti-horaire
    ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    // Séparateur blanc entre tranches
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth   = 2;
    ctx.stroke();
  }

  /* ── Rendu de la légende ── */
  function _renderLegend(totals, grandTotal) {
    const ul = document.getElementById('chart-legend');
    ul.innerHTML = '';

    if (grandTotal === 0) return;

    Object.entries(totals).forEach(([cat, amount]) => {
      const pct = ((amount / grandTotal) * 100).toFixed(1);
      const li  = document.createElement('li');
      li.className = 'chart-legend-item';
      li.innerHTML = `
        <span class="legend-color-dot" style="background:${CATEGORY_COLORS[cat]}"></span>
        <span class="legend-label">${cat}</span>
        <span class="legend-pct">${pct} %</span>
        <span class="legend-amount">${fullFmt.format(amount)}</span>
      `;
      ul.appendChild(li);
    });
  }

  /* ── Dessin du texte centré dans le donut ── */
  function _drawCenterText(ctx, cx, cy, total) {
    const text = compactFmt.format(total);

    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';

    // Ligne 1 : montant total
    ctx.font      = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.fillText(text, cx, cy - 7);

    // Ligne 2 : libellé
    ctx.font      = '11px system-ui, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('dépenses', cx, cy + 9);
    ctx.restore();
  }

  /* ── Cercle vide (aucune dépense) ── */
  function _drawEmpty(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.font         = '12px system-ui, sans-serif';
    ctx.fillStyle    = '#94a3b8';
    ctx.fillText('Aucune', cx, cy - 7);
    ctx.fillText('dépense', cx, cy + 9);
    ctx.restore();
  }

  /* ── Fonction principale ── */
  function draw(transactions) {
    const canvas = document.getElementById('budget-chart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const W   = canvas.width;
    const H   = canvas.height;
    const cx  = W / 2;
    const cy  = H / 2;
    const outerR = Math.min(W, H) / 2 - 5; // ~95
    const innerR = outerR * 0.48;           // ~46

    ctx.clearRect(0, 0, W, H);

    // Filtrer uniquement les dépenses
    const expenses = transactions.filter(tx => tx.type === 'expense');

    // Agréger par catégorie
    const totals = {};
    expenses.forEach(tx => {
      totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
    });

    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0);

    if (grandTotal === 0) {
      _drawEmpty(ctx, cx, cy, outerR, innerR);
      _renderLegend({}, 0);
      return;
    }

    // Dessiner les tranches dans l'ordre des catégories connues
    const orderedCategories = Object.keys(CATEGORY_COLORS).filter(cat => totals[cat]);
    const orderedTotals = {};
    orderedCategories.forEach(cat => { orderedTotals[cat] = totals[cat]; });

    let startAngle = -Math.PI / 2; // départ à 12h

    orderedCategories.forEach(cat => {
      const sliceAngle = (orderedTotals[cat] / grandTotal) * Math.PI * 2;
      _drawSlice(ctx, cx, cy, outerR, innerR, startAngle, startAngle + sliceAngle, CATEGORY_COLORS[cat]);
      startAngle += sliceAngle;
    });

    // Texte centré
    _drawCenterText(ctx, cx, cy, grandTotal);

    // Légende
    _renderLegend(orderedTotals, grandTotal);
  }

  /* ── Interface publique ── */
  return { draw };
})();
