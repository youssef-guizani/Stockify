// ===========================================
// controllers/authController.js — Logique d'authentification
// ===========================================
// Ce fichier contient 3 fonctions :
// 1. register : Créer un nouveau compte
// 2. login    : Se connecter et recevoir un JWT
// 3. getMe    : Récupérer le profil de l'utilisateur connecté

const jwt = require('jsonwebtoken');
const User = require('../models/User');

// --- Fonction utilitaire : Générer un JWT ---
// On l'utilise dans register ET login, donc on la factorise ici.
const generateToken = (userId) => {
  // jwt.sign() crée un token contenant l'ID de l'utilisateur
  // Le token est "signé" avec notre clé secrète (JWT_SECRET)
  // Personne ne peut falsifier un token sans connaître cette clé
  return jwt.sign(
    { id: userId },           // Payload : les données encodées dans le token
    process.env.JWT_SECRET,   // Clé secrète pour signer
    { expiresIn: process.env.JWT_EXPIRE } // Durée de validité (7 jours)
  );
};

// ===========================================
// POST /api/auth/register — Inscription
// ===========================================
exports.register = async (req, res) => {
  try {
    // 1. Extraire les données du body de la requête
    const { name, email, password, role } = req.body;

    // 2. Vérifier si un utilisateur avec cet email existe déjà
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà',
      });
    }

    // 3. Créer l'utilisateur dans la base de données
    // Le mot de passe sera hashé automatiquement grâce au middleware "pre save"
    // qu'on a défini dans le modèle User
    const user = await User.create({
      name,
      email,
      password,
      // On n'autorise la création d'admin que si c'est explicitement demandé
      // En production, on ajouterait une vérification supplémentaire
      role: role || 'employee',
    });

    // 4. Générer un JWT token pour connecter l'utilisateur directement
    const token = generateToken(user._id);

    // 5. Renvoyer la réponse avec le token
    // On ne renvoie JAMAIS le mot de passe, même hashé
    res.status(201).json({
      success: true,
      message: 'Compte créé avec succès',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token,
      },
    });
  } catch (error) {
    // Gérer les erreurs de validation Mongoose
    if (error.name === 'ValidationError') {
      // Extraire les messages d'erreur de chaque champ
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join('. '),
      });
    }

    console.error('Erreur register:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'inscription',
    });
  }
};

// ===========================================
// POST /api/auth/login — Connexion
// ===========================================
exports.login = async (req, res) => {
  try {
    // 1. Extraire email et mot de passe du body
    const { email, password } = req.body;

    // 2. Vérifier que les deux champs sont fournis
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez fournir un email et un mot de passe',
      });
    }

    // 3. Chercher l'utilisateur par email
    // .select('+password') est nécessaire car on a mis select: false
    // dans le schéma (le password n'est pas inclus par défaut)
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect',
      });
      // Note de sécurité : On ne dit PAS "cet email n'existe pas"
      // car ça donnerait une information à un attaquant
    }

    // 4. Comparer le mot de passe fourni avec le hash en base
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect',
      });
      // Même message que ci-dessus — on ne révèle pas quel champ est faux
    }

    // 5. Générer un JWT token
    const token = generateToken(user._id);

    // 6. Renvoyer la réponse
    res.status(200).json({
      success: true,
      message: 'Connexion réussie',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Erreur login:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la connexion',
    });
  }
};

// ===========================================
// GET /api/auth/me — Profil de l'utilisateur connecté
// ===========================================
exports.getMe = async (req, res) => {
  try {
    // req.user est ajouté par le middleware d'authentification
    // Il contient l'utilisateur décodé depuis le JWT
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Erreur getMe:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
    });
  }
};
