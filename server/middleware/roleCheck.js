// ===========================================
// middleware/roleCheck.js — Vérification des rôles
// ===========================================
// Ce middleware vérifie si l'utilisateur a le rôle requis.
// Il s'utilise APRÈS le middleware "protect" (auth.js),
// car il a besoin de req.user pour connaître le rôle.
//
// Exemple d'utilisation dans une route :
//   router.delete('/products/:id', protect, authorize('admin'), deleteProduct)
//   → Seuls les admins peuvent supprimer un produit

// authorize() est une "factory function" — une fonction qui RETOURNE un middleware.
// Ça permet de passer des paramètres (les rôles autorisés).
const authorize = (...roles) => {
  // Le middleware retourné
  return (req, res, next) => {
    // Vérifier si le rôle de l'utilisateur est dans la liste des rôles autorisés
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Le rôle "${req.user.role}" n'est pas autorisé à effectuer cette action`,
      });
      // Note : 401 = "non authentifié" (pas de token)
      //        403 = "non autorisé" (token valide mais pas le bon rôle)
    }

    next();
  };
};

module.exports = authorize;
