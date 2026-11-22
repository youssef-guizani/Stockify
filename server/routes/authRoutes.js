// ===========================================
// routes/authRoutes.js — Routes d'authentification
// ===========================================
// Ce fichier définit les URLs (endpoints) pour l'authentification.
// Chaque route pointe vers une fonction du controller.
//
// Le routeur Express sépare la définition des URLs de la logique.
// C'est plus propre que de tout mettre dans server.js.

const express = require('express');
const router = express.Router();

// Importer le controller et les middlewares
const { register, login, getMe } = require('../controllers/authController');
const protect = require('../middleware/auth');

// --- Routes publiques (pas besoin de token) ---
router.post('/register', register);  // POST /api/auth/register
router.post('/login', login);        // POST /api/auth/login

// --- Routes protégées (token obligatoire) ---
router.get('/me', protect, getMe);   // GET /api/auth/me

module.exports = router;
