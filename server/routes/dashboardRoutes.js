// ===========================================
// routes/dashboardRoutes.js — Routes Dashboard
// ===========================================
const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const {
  getStats,
  getLowStock,
  getRecentMovements,
  getCharts,
} = require('../controllers/dashboardController');

// Toutes les routes dashboard nécessitent d'être connecté
router.use(protect);

router.get('/stats', getStats);
router.get('/low-stock', getLowStock);
router.get('/recent-movements', getRecentMovements);
router.get('/charts', getCharts);

module.exports = router;
