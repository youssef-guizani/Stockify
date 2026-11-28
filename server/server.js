// ===========================================
// server.js — Point d'entrée du serveur Express
// ===========================================
// C'est le fichier principal du backend. Il :
// 1. Charge les variables d'environnement (.env)
// 2. Initialise Express
// 3. Configure les middlewares (cors, json parser)
// 4. Connecte la base de données
// 5. Définit les routes
// 6. Démarre le serveur

// --- Étape 1 : Charger les variables d'environnement ---
// dotenv.config() lit le fichier .env et rend ses valeurs
// accessibles via process.env.NOM_VARIABLE
const dotenv = require('dotenv');
dotenv.config();

// --- Étape 2 : Importer les dépendances ---
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Importer les routes
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// --- Étape 3 : Créer l'application Express ---
// express() crée une instance de l'application
// C'est l'objet central qui gère tout : routes, middlewares, etc.
const app = express();

// --- Étape 4 : Configurer les Middlewares ---
// Un middleware est une fonction qui s'exécute AVANT chaque requête.
// Pense à ça comme un filtre ou un contrôle de sécurité.

// cors() : Autorise le frontend (port 5173) à communiquer avec le backend (port 5000)
app.use(cors());

// express.json() : Permet à Express de comprendre les données JSON
// envoyées par le frontend dans le body des requêtes POST/PUT
app.use(express.json());

// --- Étape 5 : Définir les Routes ---
// Route de test (garde pour vérifier que le serveur tourne)
app.get('/api/test', (req, res) => {
  res.json({
    success: true,
    message: 'Bienvenue sur l\'API Stockify ! 🚀',
    environment: process.env.NODE_ENV,
  });
});

// Routes d'authentification
// Toutes les routes définies dans authRoutes seront préfixées par /api/auth
// Exemple : router.post('/register') → POST /api/auth/register
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/dashboard', dashboardRoutes);

// --- Étape 6 : Démarrer le serveur ---
// On récupère le port depuis .env, ou on utilise 5000 par défaut
const PORT = process.env.PORT || 5000;

// La fonction start() connecte la DB puis démarre le serveur
const start = async () => {
  // D'abord, on se connecte à MongoDB
  await connectDB();

  // Ensuite, on démarre le serveur Express
  app.listen(PORT, () => {
    console.log(`🚀 Serveur Stockify démarré sur le port ${PORT}`);
    console.log(`📍 URL : http://localhost:${PORT}`);
    console.log(`🧪 Test : http://localhost:${PORT}/api/test`);
  });
};

// On appelle start() pour tout lancer
start();
