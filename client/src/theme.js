// ===========================================
// theme.js — Configuration du thème Material UI
// ===========================================
// MUI permet de personnaliser les couleurs, polices, etc.
// de TOUS les composants en un seul endroit.

import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',       // Bleu — couleur principale
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#9c27b0',       // Violet — couleur secondaire
    },
    success: {
      main: '#2e7d32',       // Vert
    },
    warning: {
      main: '#ed6c02',       // Orange
    },
    error: {
      main: '#d32f2f',       // Rouge
    },
    background: {
      default: '#f5f5f5',    // Fond gris clair
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
  // Personnaliser les composants globalement
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',   // Pas de MAJUSCULES sur les boutons
          borderRadius: 8,
        },
      },
    },
  },
});

export default theme;
