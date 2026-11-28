// ===========================================
// models/Category.js — Modèle Catégorie
// ===========================================
// Une catégorie regroupe des produits similaires.
// Exemples : "Électronique", "Alimentaire", "Vêtements"
//
// Relations : Une catégorie peut contenir PLUSIEURS produits (1:N)

const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Le nom de la catégorie est obligatoire'],
      unique: true,
      trim: true,
      maxlength: [50, 'Le nom ne peut pas dépasser 50 caractères'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'La description ne peut pas dépasser 200 caractères'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Category', categorySchema);
