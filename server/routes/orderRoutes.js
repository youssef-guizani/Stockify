// ===========================================
// routes/orderRoutes.js — Routes CRUD Commandes
// ===========================================
const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const authorize = require('../middleware/roleCheck');
const {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  deleteOrder,
} = require('../controllers/orderController');

// Toutes les routes nécessitent d'être connecté
router.use(protect);

// Tous les utilisateurs authentifiés peuvent voir et créer des commandes
router.get('/', getOrders);
router.get('/:id', getOrder);
router.post('/', createOrder);

// Seul l'admin peut changer le statut ou supprimer une commande en attente
router.put('/:id/status', authorize('admin'), updateOrderStatus);
router.delete('/:id', authorize('admin'), deleteOrder);

module.exports = router;
