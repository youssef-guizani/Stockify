// ===========================================
// middleware/auth.js — Middleware d'authentification
// ===========================================
// Ce middleware s'exécute AVANT les controllers.
// Il vérifie que la requête contient un JWT valide.
//
// Comment le frontend envoie le token ?
// Dans le header HTTP "Authorization" :
//   Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
//
// Le format "Bearer <token>" est un standard de l'industrie.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  // 1. Vérifier si le header Authorization existe et commence par "Bearer"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // Extraire le token (tout ce qui vient après "Bearer ")
    // "Bearer eyJhbGci..." → "eyJhbGci..."
    token = req.headers.authorization.split(' ')[1];
  }

  // 2. Si pas de token → accès refusé
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Accès refusé. Veuillez vous connecter.',
    });
  }

  try {
    // 3. Vérifier et décoder le token
    // jwt.verify() vérifie que :
    //   - Le token n'a pas été falsifié (signature valide)
    //   - Le token n'est pas expiré
    // Si tout est OK, il retourne le payload (contenant l'ID utilisateur)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Trouver l'utilisateur correspondant à l'ID dans le token
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'L\'utilisateur associé à ce token n\'existe plus',
      });
    }

    // 5. Attacher l'utilisateur à la requête
    // Maintenant, tous les controllers qui suivent peuvent accéder
    // à req.user pour connaître l'utilisateur connecté
    req.user = user;

    // 6. Passer au middleware ou controller suivant
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Token invalide ou expiré',
    });
  }
};

module.exports = protect;
