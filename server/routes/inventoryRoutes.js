// ===========================================
// routes/inventoryRoutes.js — Routes d'inventaire
// ===========================================
// Toutes les routes nécessitent d'être connecté (auth).
// La création de mouvements est ouverte à tous les rôles
// (un employé d'entrepôt doit pouvoir enregistrer les entrées/sorties).

const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const {
  createMovement,
  getMovements,
  getLowStock,
  getProductMovements,
} = require('../controllers/inventoryController');

// Toutes les routes sont protégées (il faut être connecté)
router.use(protect);

// --- Routes ---
// POST   /api/inventory/movement         → Créer un mouvement (entrée ou sortie)
// GET    /api/inventory/movements         → Historique de tous les mouvements
// GET    /api/inventory/low-stock         → Produits en alerte stock bas
// GET    /api/inventory/movements/:productId → Historique d'un produit spécifique

router.post('/movement', createMovement);
router.get('/movements', getMovements);
router.get('/low-stock', getLowStock);
router.get('/movements/:productId', getProductMovements);

module.exports = router;
