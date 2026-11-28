// ===========================================
// components/common/ProtectedRoute.jsx — Route protégée
// ===========================================
// Ce composant vérifie si l'utilisateur est connecté.
// - Si oui → affiche la page demandée
// - Si non → redirige vers /login
// - Si en cours de vérification → affiche un spinner
//
// C'est la protection côté FRONTEND.
// Le backend a sa propre protection (middleware JWT).
// Les deux sont nécessaires !

import { Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  // Pendant la vérification du token, afficher un spinner
  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // Si pas connecté, rediriger vers login
  // "replace" empêche l'utilisateur de revenir en arrière avec le bouton retour
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Si connecté, afficher le contenu demandé
  return children;
};

export default ProtectedRoute;
