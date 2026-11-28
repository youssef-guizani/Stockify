// ===========================================
// pages/Dashboard.jsx — Page d'accueil (placeholder)
// ===========================================
// Pour l'instant, cette page affiche juste un message de bienvenue.
// On la remplira avec des statistiques et des graphiques en Phase 7.

import { Typography, Box, Paper } from '@mui/material';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Dashboard
      </Typography>

      <Paper sx={{ p: 3, borderRadius: 2 }}>
        <Typography variant="h6">
          Bienvenue, {user?.name} ! 👋
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Rôle : <strong>{user?.role}</strong>
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Cette page sera remplie avec des statistiques et des graphiques en Phase 7.
        </Typography>
      </Paper>
    </Box>
  );
};

export default Dashboard;
