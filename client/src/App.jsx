// ===========================================
// App.jsx — Composant racine de l'application
// ===========================================
// Ce fichier assemble TOUT :
// - Le thème MUI
// - Le système d'authentification (AuthProvider)
// - Les routes (React Router)
// - Le layout (Sidebar + Navbar)
// - Les pages

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import theme from './theme';

// Context
import { AuthProvider } from './context/AuthContext';

// Composants
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/layout/Layout';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Categories from './pages/Categories';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Orders from './pages/Orders';

function App() {
  return (
    // ThemeProvider applique notre thème MUI à toute l'application
    <ThemeProvider theme={theme}>
      {/* CssBaseline normalise les styles entre navigateurs */}
      <CssBaseline />

      {/* Router active la navigation côté client */}
      <Router>
        {/* AuthProvider rend user, login, logout... disponibles partout */}
        <AuthProvider>
          <Routes>
            {/* --- Routes publiques (pas besoin d'être connecté) --- */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* --- Routes protégées (connecté obligatoire) --- */}
            {/* Le Layout englobe toutes les pages protégées */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              {/* index = la route par défaut quand on est sur "/" */}
              <Route index element={<Dashboard />} />

              {/* Placeholders pour les futures pages (Phase 4+) */}
              <Route path="products" element={<Products />} />
              <Route path="categories" element={<Categories />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="orders" element={<Orders />} />
            </Route>

            {/* Route catch-all : toute URL inconnue redirige vers "/" */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
