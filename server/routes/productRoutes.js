// routes/productRoutes.js — Routes CRUD Produits
const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/roleCheck');

router.use(protect);

router.get('/', getProducts);                             // Tous les utilisateurs
router.get('/:id', getProduct);                           // Tous les utilisateurs
router.post('/', authorize('admin'), createProduct);      // Admin seulement
router.put('/:id', authorize('admin'), updateProduct);    // Admin seulement
router.delete('/:id', authorize('admin'), deleteProduct); // Admin seulement

module.exports = router;
