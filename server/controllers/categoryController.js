// ===========================================
// controllers/categoryController.js — CRUD Catégories
// ===========================================

const Category = require('../models/Category');
const Product = require('../models/Product');

// GET /api/categories — Lister toutes les catégories
exports.getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 }); // Tri alphabétique

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    console.error('Erreur getCategories:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// POST /api/categories — Créer une catégorie
exports.createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    const category = await Category.create({ name, description });

    res.status(201).json({
      success: true,
      message: 'Catégorie créée avec succès',
      data: category,
    });
  } catch (error) {
    if (error.code === 11000) {
      // Code 11000 = erreur de duplication (nom unique)
      return res.status(400).json({
        success: false,
        message: 'Une catégorie avec ce nom existe déjà',
      });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    console.error('Erreur createCategory:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// PUT /api/categories/:id — Modifier une catégorie
exports.updateCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, description },
      { new: true, runValidators: true }
      // new: true → retourne le document APRÈS modification
      // runValidators: true → applique les validations du schéma
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Catégorie modifiée avec succès',
      data: category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Une catégorie avec ce nom existe déjà',
      });
    }
    console.error('Erreur updateCategory:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// DELETE /api/categories/:id — Supprimer une catégorie
exports.deleteCategory = async (req, res) => {
  try {
    // Vérifier si des produits utilisent cette catégorie
    const productCount = await Product.countDocuments({ category: req.params.id });
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Impossible de supprimer : ${productCount} produit(s) utilisent cette catégorie`,
      });
    }

    const category = await Category.findByIdAndDelete(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Catégorie supprimée avec succès',
    });
  } catch (error) {
    console.error('Erreur deleteCategory:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};
