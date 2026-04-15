/* ═══════════════════════════════════════════════════════════
   ui.js — Couche de rendu DOM (vue pure, aucune logique métier)
   Expose : window.BudgetUI
   ═══════════════════════════════════════════════════════════ */

const BudgetUI = (() => {
  'use strict';

  /* ── Couleurs et icônes par catégorie ── */
  const CATEGORY_COLORS = {
    'Alimentation': '#f97316',
    'Logement':     '#3b82f6',
    'Transport':    '#8b5cf6',
    'Loisirs':      '#ec4899',
    'Santé':        '#14b8a6',
    'Autres':       '#94a3b8',
  };

  const CATEGORY_ICONS = {
    'Alimentation': '🛒',
    'Logement':     '🏠',
    'Transport':    '🚗',
    'Loisirs':      '🎭',
    'Santé':        '🏥',
    'Autres':       '📦',
  };

  /* ── Formatage ── */
  const currencyFmt = new Intl.NumberFormat('fr-FR', {
    style:    'currency',
    currency: 'EUR',
  });

  const dateFmt = new Intl.DateTimeFormat('fr-FR', {
    day:   'numeric',
    month: 'long',
    year:  'numeric',
  });

  function formatAmount(amount, type) {
    const formatted = currencyFmt.format(amount);
    return type === 'expense' ? `−\u202f${formatted}` : `+\u202f${formatted}`;
  }

  function formatDate(dateStr) {
    // dateStr est au format YYYY-MM-DD
    const [y, m, d] = dateStr.split('-').map(Number);
    return dateFmt.format(new Date(y, m - 1, d));
  }

  /* ── Mise à jour du solde ── */
  function renderBalance(transactions) {
    let totalIncome  = 0;
    let totalExpense = 0;

    transactions.forEach(tx => {
      if (tx.type === 'income')  totalIncome  += tx.amount;
      if (tx.type === 'expense') totalExpense += tx.amount;
    });

    const balance = totalIncome - totalExpense;

    const elBalance = document.getElementById('balance-amount');
    const elIncome  = document.getElementById('total-income');
    const elExpense = document.getElementById('total-expense');

    elBalance.textContent = currencyFmt.format(balance);
    elBalance.className   = 'balance-amount ' +
      (balance >= 0 ? 'balance-amount--positive' : 'balance-amount--negative');

    elIncome.textContent  = currencyFmt.format(totalIncome);
    elExpense.textContent = currencyFmt.format(totalExpense);

    _renderSummary(transactions);
  }

  /* ── Résumé par catégorie (carte droite) ── */
  function _renderSummary(transactions) {
    const container = document.getElementById('summary-stats');

    // Agréger les dépenses du mois courant
    const now   = new Date();
    const yyyy  = now.getFullYear();
    const mm    = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = `${yyyy}-${mm}`;

    const totals = {};
    transactions.forEach(tx => {
      if (tx.type === 'expense' && tx.date.startsWith(prefix)) {
        totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
      }
    });

    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);

    if (entries.length === 0) {
      container.innerHTML = '<p class="empty-state empty-state--small">Aucune dépense ce mois-ci.</p>';
      return;
    }

    container.innerHTML = '';
    entries.forEach(([cat, amount]) => {
      const row = document.createElement('div');
      row.className = 'summary-row';
      row.innerHTML = `
        <span class="summary-row-label">
          <span class="summary-dot" style="background:${CATEGORY_COLORS[cat]}"></span>
          ${CATEGORY_ICONS[cat] || ''} ${cat}
        </span>
        <span class="summary-row-amount">${currencyFmt.format(amount)}</span>
      `;
      container.appendChild(row);
    });
  }

  /* ── Rendu d'un élément de transaction ── */
  function _createTransactionEl(tx) {
    const li = document.createElement('li');
    li.className = `transaction-item transaction-item--${tx.type}`;
    li.dataset.id = tx.id;

    const color = tx.type === 'expense'
      ? (CATEGORY_COLORS[tx.category] || '#94a3b8')
      : '#16a34a';

    const icon = tx.type === 'income'
      ? '💵'
      : (CATEGORY_ICONS[tx.category] || '📦');

    const badgeHtml = tx.type === 'expense'
      ? `<span class="transaction-badge">
           <span class="transaction-badge-dot" style="background:${color}"></span>
           ${tx.category}
         </span>`
      : `<span class="transaction-badge">
           <span class="transaction-badge-dot" style="background:#16a34a"></span>
           Revenu
         </span>`;

    li.innerHTML = `
      <span class="transaction-icon">${icon}</span>
      <div class="transaction-main">
        <p class="transaction-description">${_escapeHtml(tx.description)}</p>
        <div class="transaction-meta">
          ${badgeHtml}
          <span class="transaction-date">${formatDate(tx.date)}</span>
        </div>
      </div>
      <div class="transaction-right">
        <span class="transaction-amount transaction-amount--${tx.type}">
          ${formatAmount(tx.amount, tx.type)}
        </span>
        <button class="btn btn--danger"
                data-id="${tx.id}"
                aria-label="Supprimer la transaction ${_escapeHtml(tx.description)}"
                title="Supprimer">
          &times;
        </button>
      </div>
    `;
    return li;
  }

  /* ── Rendu de la liste de transactions ── */
  function renderTransactionList(transactions) {
    const list    = document.getElementById('transaction-list');
    const counter = document.getElementById('tx-count');

    list.innerHTML = '';

    const n = transactions.length;
    counter.textContent = n === 0 ? '0 transaction'
      : n === 1 ? '1 transaction'
      : `${n} transactions`;

    if (n === 0) {
      const li = document.createElement('li');
      li.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">📋</span>
          <p>Aucune transaction trouvée.</p>
          <p class="text-muted">Modifiez les filtres ou ajoutez une transaction.</p>
        </div>
      `;
      list.appendChild(li);
      return;
    }

    const fragment = document.createDocumentFragment();
    transactions.forEach(tx => fragment.appendChild(_createTransactionEl(tx)));
    list.appendChild(fragment);
  }

  /* ── Rendu complet (balance + liste filtrée) ── */
  function renderAll(transactions, filterState) {
    renderBalance(transactions);
    const filtered = BudgetFilters.apply(transactions);
    renderTransactionList(filtered);
  }

  /* ── Feedback formulaire ── */
  function showFeedback(message, type /* 'success' | 'error' */) {
    const el = document.getElementById('form-feedback');
    el.textContent = message;
    el.className = `form-feedback visible ${type}`;

    // Retirer après 4 secondes
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.className = 'form-feedback';
    }, 4000);
  }

  /* ── Échappement HTML ── */
  function _escapeHtml(str) {
    return String(str)
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;')
      .replace(/'/g,  '&#39;');
  }

  /* ── Interface publique ── */
  return {
    renderBalance,
    renderTransactionList,
    renderAll,
    showFeedback,
    formatAmount,
    formatDate,
    CATEGORY_COLORS,
    CATEGORY_ICONS,
  };
})();
