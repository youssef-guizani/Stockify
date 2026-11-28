// ===========================================
// pages/Login.jsx — Page de connexion
// ===========================================
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Link,
  Box,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Login as LoginIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  // --- État du formulaire ---
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Hooks
  const { login } = useAuth();         // Fonction de connexion depuis le Context
  const navigate = useNavigate();       // Pour rediriger après la connexion

  // --- Gérer les changements dans les champs ---
  const handleChange = (e) => {
    setFormData({
      ...formData,                     // Garder les autres champs
      [e.target.name]: e.target.value, // Mettre à jour le champ modifié
    });
    setError('');                       // Effacer l'erreur quand l'utilisateur tape
  };

  // --- Soumettre le formulaire ---
  const handleSubmit = async (e) => {
    e.preventDefault();                // Empêcher le rechargement de la page
    setLoading(true);
    setError('');

    try {
      await login(formData.email, formData.password);
      navigate('/');                   // Rediriger vers le dashboard
    } catch (err) {
      // Afficher le message d'erreur du backend
      setError(
        err.response?.data?.message || 'Erreur lors de la connexion'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Paper elevation={3} sx={{ p: 4, width: '100%', borderRadius: 3 }}>
          {/* Titre */}
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Typography variant="h4" fontWeight="bold" color="primary">
              📦 Stockify
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Connectez-vous à votre compte
            </Typography>
          </Box>

          {/* Message d'erreur */}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {/* Formulaire */}
          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Mot de passe"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              required
              sx={{ mb: 3 }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <LoginIcon />}
            >
              {loading ? 'Connexion...' : 'Se connecter'}
            </Button>
          </Box>

          {/* Lien vers l'inscription */}
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2">
              Pas encore de compte ?{' '}
              <Link component={RouterLink} to="/register">
                Créer un compte
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Login;
