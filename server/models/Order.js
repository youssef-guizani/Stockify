// ===========================================
// models/Order.js — Modèle Commande
// ===========================================
// Une commande contient :
// - Un numéro unique généré automatiquement (ORD-00001)
// - Les infos client (nom, email optionnel, notes)
// - Un tableau d'articles (items) avec snapshot du nom, SKU et prix unitaire
// - Un montant total calculé côté serveur
// - Un workflow de statuts : pending → confirmed → shipped → delivered (ou cancelled)
// - Un flag stockDeducted pour savoir si le stock est actuellement réservé/déduit

const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Le produit est obligatoire'],
    },
    // Snapshot au moment de la commande (évite que l'historique change si le produit est modifié/supprimé)
    productName: {
      type: String,
      required: true,
    },
    sku: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: [true, 'La quantité est obligatoire'],
      min: [1, 'La quantité doit être au moins 1'],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, 'Le prix unitaire ne peut pas être négatif'],
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: [true, 'Le nom du client est obligatoire'],
      trim: true,
      maxlength: [100, 'Le nom du client ne peut pas dépasser 100 caractères'],
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      match: [/^(|\S+@\S+\.\S+)$/, 'Veuillez entrer un email valide'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Les notes ne peuvent pas dépasser 500 caractères'],
      default: '',
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'La commande doit contenir au moins un produit',
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Le total ne peut pas être négatif'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
        message: 'Statut de commande invalide',
      },
      default: 'pending',
    },
    stockDeducted: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Order', orderSchema);
