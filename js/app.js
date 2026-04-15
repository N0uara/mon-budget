/* ═══════════════════════════════════════════════════════════
   app.js — Point d'entrée, câblage des événements
   Dépend de : BudgetData, BudgetFilters, BudgetUI, BudgetChart
   ═══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── Helpers DOM ── */
  function $(id) { return document.getElementById(id); }

  /* ── Lecture des valeurs du formulaire ── */
  function readFormValues() {
    return {
      type:        $('tx-type').value,
      amount:      $('tx-amount').value,
      category:    $('tx-category').value,
      date:        $('tx-date').value,
      description: $('tx-description').value,
    };
  }

  /* ── Réinitialisation du formulaire ── */
  function resetForm() {
    $('tx-amount').value      = '';
    $('tx-description').value = '';
    // Garder le type et la date courants, réinitialiser la catégorie
    $('tx-category').selectedIndex = 0;
    $('tx-amount').focus();
  }

  /* ── Toggle visibilité du champ catégorie ── */
  function handleTypeToggle() {
    const isIncome = $('tx-type').value === 'income';
    const group    = $('group-category');
    if (isIncome) {
      group.classList.add('hidden');
      $('tx-category').value = 'Autres';
    } else {
      group.classList.remove('hidden');
    }
  }

  /* ── Soumission du formulaire ── */
  function handleFormSubmit(e) {
    e.preventDefault();

    const raw = readFormValues();

    try {
      const transactions = BudgetData.add(raw);
      BudgetUI.renderAll(transactions, BudgetFilters.getState());
      BudgetChart.draw(transactions);
      resetForm();
      BudgetUI.showFeedback('✅ Transaction ajoutée avec succès.', 'success');
    } catch (err) {
      BudgetUI.showFeedback('⚠️ ' + err.message, 'error');
    }
  }

  /* ── Suppression (délégation sur la liste) ── */
  function handleDeleteClick(e) {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;

    const id          = btn.dataset.id;
    const description = btn.closest('.transaction-item')
      ?.querySelector('.transaction-description')?.textContent || 'cette transaction';

    if (!confirm(`Supprimer "${description}" ?`)) return;

    try {
      const transactions = BudgetData.remove(id);
      BudgetUI.renderAll(transactions, BudgetFilters.getState());
      BudgetChart.draw(transactions);
      BudgetUI.showFeedback('🗑️ Transaction supprimée.', 'success');
    } catch (err) {
      BudgetUI.showFeedback('⚠️ ' + err.message, 'error');
    }
  }

  /* ── Changement de filtre ── */
  const FILTER_MAP = {
    'filter-type':      'type',
    'filter-category':  'category',
    'filter-date-from': 'dateFrom',
    'filter-date-to':   'dateTo',
  };

  function handleFilterChange(e) {
    const key = FILTER_MAP[e.target.id];
    if (!key) return;
    BudgetFilters.setState({ [key]: e.target.value });

    const transactions = BudgetData.getAll();
    const filtered     = BudgetFilters.apply(transactions);
    BudgetUI.renderTransactionList(filtered);
    // Solde et graphique restent sur les données complètes
  }

  /* ── Réinitialisation des filtres ── */
  function handleFilterReset() {
    // Remettre les selects et inputs à leur valeur initiale
    $('filter-type').value     = 'all';
    $('filter-category').value = 'all';
    $('filter-date-from').value = '';
    $('filter-date-to').value   = '';

    BudgetFilters.reset();

    const transactions = BudgetData.getAll();
    BudgetUI.renderTransactionList(BudgetFilters.apply(transactions));
  }

  /* ── Initialisation au chargement de la page ── */
  function init() {
    // Charger et afficher les données existantes
    const transactions = BudgetData.getAll();
    BudgetUI.renderAll(transactions, BudgetFilters.getState());
    BudgetChart.draw(transactions);

    // Date par défaut = aujourd'hui
    const today = new Date().toISOString().slice(0, 10);
    $('tx-date').value = today;

    // ── Événements formulaire ──
    $('form-add-transaction').addEventListener('submit', handleFormSubmit);
    $('tx-type').addEventListener('change', handleTypeToggle);

    // Reset natif du formulaire : rétablir date et visibilité catégorie
    $('form-add-transaction').addEventListener('reset', () => {
      setTimeout(() => {
        $('tx-date').value = today;
        handleTypeToggle();
      }, 0);
    });

    // ── Suppression (délégation) ──
    $('transaction-list').addEventListener('click', handleDeleteClick);

    // ── Filtres ──
    Object.keys(FILTER_MAP).forEach(id => {
      const el = $(id);
      if (el) el.addEventListener('change', handleFilterChange);
    });

    $('btn-reset-filters').addEventListener('click', handleFilterReset);
  }

  /* ── Lancement dès que le DOM est prêt ── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
