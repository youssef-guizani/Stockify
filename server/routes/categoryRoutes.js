// routes/categoryRoutes.js — Routes CRUD Catégories
const express = require('express');
const router = express.Router();
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/roleCheck');

// Toutes les routes nécessitent d'être connecté
router.use(protect);

router.get('/', getCategories);                           // Tous les utilisateurs
router.post('/', authorize('admin'), createCategory);     // Admin seulement
router.put('/:id', authorize('admin'), updateCategory);   // Admin seulement
router.delete('/:id', authorize('admin'), deleteCategory); // Admin seulement

module.exports = router;
