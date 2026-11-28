// ===========================================
// models/StockMovement.js — Modèle Mouvement de Stock
// ===========================================
// Chaque mouvement enregistre une ENTRÉE ou SORTIE de stock.
// C'est comme un journal comptable : on ne modifie jamais
// directement la quantité d'un produit, on crée un mouvement
// qui met à jour le stock automatiquement.
//
// Pourquoi ce pattern ?
// - Traçabilité : on sait QUI a fait QUOI, QUAND et POURQUOI
// - Audit : impossible de "tricher" en modifiant le stock directement
// - Historique : on peut reconstruire l'état du stock à n'importe quel moment

const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema(
  {
    // --- Quel produit ? ---
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Le produit est obligatoire'],
    },

    // --- Entrée ou Sortie ? ---
    type: {
      type: String,
      enum: {
        values: ['entry', 'exit'],
        message: 'Le type doit être "entry" (entrée) ou "exit" (sortie)',
      },
      required: [true, 'Le type de mouvement est obligatoire'],
    },

    // --- Combien ? ---
    quantity: {
      type: Number,
      required: [true, 'La quantité est obligatoire'],
      min: [1, 'La quantité doit être au moins 1'],
    },

    // --- Pourquoi ? (motif du mouvement) ---
    reason: {
      type: String,
      required: [true, 'Le motif est obligatoire'],
      trim: true,
      maxlength: [200, 'Le motif ne peut pas dépasser 200 caractères'],
    },

    // --- Qui a fait ce mouvement ? ---
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // --- Stock avant et après le mouvement ---
    // On les enregistre pour l'historique (utile pour l'audit)
    stockBefore: {
      type: Number,
      required: true,
    },
    stockAfter: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true, // createdAt = date du mouvement
  }
);

module.exports = mongoose.model('StockMovement', stockMovementSchema);
