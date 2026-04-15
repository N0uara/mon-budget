/* ═══════════════════════════════════════════════════════════
   filters.js — État et logique de filtrage
   Expose : window.BudgetFilters
   ═══════════════════════════════════════════════════════════ */

const BudgetFilters = (() => {
  'use strict';

  /* État initial */
  const DEFAULT_STATE = {
    type:     'all', // 'all' | 'expense' | 'income'
    category: 'all', // 'all' | nom de catégorie
    dateFrom: '',    // '' | 'YYYY-MM-DD'
    dateTo:   '',    // '' | 'YYYY-MM-DD'
  };

  let state = { ...DEFAULT_STATE };

  /* ── Lecture de l'état ── */
  function getState() {
    return { ...state };
  }

  /* ── Mise à jour partielle ── */
  function setState(partial) {
    state = { ...state, ...partial };
  }

  /* ── Réinitialisation ── */
  function reset() {
    state = { ...DEFAULT_STATE };
  }

  /* ── Application des filtres + tri ── */
  function apply(transactions) {
    let result = transactions.slice(); // copie pour ne pas muter

    if (state.type !== 'all') {
      result = result.filter(tx => tx.type === state.type);
    }

    if (state.category !== 'all') {
      result = result.filter(tx => tx.category === state.category);
    }

    if (state.dateFrom) {
      result = result.filter(tx => tx.date >= state.dateFrom);
    }

    if (state.dateTo) {
      result = result.filter(tx => tx.date <= state.dateTo);
    }

    // Tri : date décroissante, puis heure de création décroissante
    result.sort((a, b) => {
      const dateDiff = b.date.localeCompare(a.date);
      if (dateDiff !== 0) return dateDiff;
      return b.createdAt - a.createdAt;
    });

    return result;
  }

  /* ── Interface publique ── */
  return { getState, setState, reset, apply };
})();
