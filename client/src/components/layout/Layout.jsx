// ===========================================
// components/layout/Layout.jsx — Structure principale de l'app
// ===========================================
// Ce composant définit la structure : Sidebar à gauche + contenu à droite.
// Il enveloppe toutes les pages protégées de l'application.

import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box, CssBaseline } from '@mui/material';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

// Largeur de la sidebar
const DRAWER_WIDTH = 240;

const Layout = () => {
  // État pour ouvrir/fermer la sidebar sur mobile
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <Box sx={{ display: 'flex' }}>
      {/* CssBaseline normalise les styles entre navigateurs */}
      <CssBaseline />

      {/* Barre de navigation en haut */}
      <Navbar
        drawerWidth={DRAWER_WIDTH}
        onDrawerToggle={handleDrawerToggle}
      />

      {/* Sidebar à gauche */}
      <Sidebar
        drawerWidth={DRAWER_WIDTH}
        mobileOpen={mobileOpen}
        onDrawerToggle={handleDrawerToggle}
      />

      {/* Zone de contenu principal */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { sm: `${DRAWER_WIDTH}px` },
          mt: '64px', // Hauteur de la Navbar
          minHeight: 'calc(100vh - 64px)',
          backgroundColor: '#f5f5f5',
        }}
      >
        {/* Outlet = l'endroit où React Router injecte la page active */}
        <Outlet />
      </Box>
    </Box>
  );
};

export default Layout;
