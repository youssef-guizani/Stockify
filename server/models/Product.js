// ===========================================
// models/Product.js — Modèle Produit
// ===========================================
// Un produit appartient à une catégorie.
// Il a un SKU unique, un prix, une quantité en stock,
// et un seuil d'alerte pour le stock bas.

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Le nom du produit est obligatoire'],
      trim: true,
      maxlength: [100, 'Le nom ne peut pas dépasser 100 caractères'],
    },
    sku: {
      type: String,
      required: [true, 'Le SKU est obligatoire'],
      unique: true,
      uppercase: true,     // Converti en majuscules automatiquement
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'La description ne peut pas dépasser 500 caractères'],
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Le prix est obligatoire'],
      min: [0, 'Le prix ne peut pas être négatif'],
    },
    quantity: {
      type: Number,
      required: [true, 'La quantité est obligatoire'],
      min: [0, 'La quantité ne peut pas être négative'],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 10,         // Alerte si quantity <= 10
      min: [0, 'Le seuil ne peut pas être négatif'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',     // Référence vers le modèle Category
      required: [true, 'La catégorie est obligatoire'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Product', productSchema);
