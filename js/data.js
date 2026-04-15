/* ═══════════════════════════════════════════════════════════
   data.js — Couche de persistance (localStorage)
   Expose : window.BudgetData
   ═══════════════════════════════════════════════════════════ */

const BudgetData = (() => {
  'use strict';

  const STORAGE_KEY = 'monbudget_transactions';

  const VALID_TYPES      = ['expense', 'income'];
  const VALID_CATEGORIES = ['Alimentation', 'Logement', 'Transport', 'Loisirs', 'Santé', 'Autres'];

  /* ── Génération d'identifiant unique ── */
  function generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    // Fallback pour navigateurs anciens
    return Math.random().toString(36).slice(2, 11) + '-' + Date.now().toString(36);
  }

  /* ── Lecture ── */
  function getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error('[BudgetData] Erreur lecture localStorage :', e);
      return [];
    }
  }

  /* ── Écriture interne ── */
  function _save(transactions) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch (e) {
      throw new Error('Impossible de sauvegarder les données. Stockage local indisponible.');
    }
  }

  /* ── Validation ── */
  function _validate(tx) {
    const amount = parseFloat(tx.amount);
    if (!isFinite(amount) || amount <= 0) {
      throw new Error('Le montant doit être un nombre positif.');
    }
    if (!VALID_TYPES.includes(tx.type)) {
      throw new Error('Le type doit être "expense" ou "income".');
    }
    if (!tx.date || !/^\d{4}-\d{2}-\d{2}$/.test(tx.date)) {
      throw new Error('La date est invalide.');
    }
    const dateObj = new Date(tx.date + 'T00:00:00');
    if (isNaN(dateObj.getTime())) {
      throw new Error('La date est invalide.');
    }
    if (tx.type === 'expense' && !VALID_CATEGORIES.includes(tx.category)) {
      throw new Error('La catégorie sélectionnée est invalide.');
    }
  }

  /* ── Ajout d'une transaction ── */
  function add(rawTx) {
    _validate(rawTx);

    const transaction = {
      id:          generateId(),
      type:        rawTx.type,
      amount:      Math.round(parseFloat(rawTx.amount) * 100) / 100, // arrondi à 2 décimales
      category:    rawTx.type === 'income' ? 'Autres' : rawTx.category,
      date:        rawTx.date,
      description: (rawTx.description || '').trim() || 'Sans description',
      createdAt:   Date.now(),
    };

    const transactions = getAll();
    transactions.push(transaction);
    _save(transactions);
    return transactions;
  }

  /* ── Suppression d'une transaction ── */
  function remove(id) {
    if (!id) throw new Error('Identifiant de transaction manquant.');
    const transactions = getAll().filter(tx => tx.id !== id);
    _save(transactions);
    return transactions;
  }

  /* ── Interface publique ── */
  return { getAll, add, remove };
})();
