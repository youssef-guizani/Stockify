// ===========================================
// context/AuthContext.jsx — Gestion de l'état d'authentification
// ===========================================
// Le Context API de React permet de partager des données
// entre TOUS les composants sans passer par les props.
//
// Ce fichier fournit :
// - user : l'utilisateur connecté (ou null)
// - loading : si on est en train de vérifier le token
// - login() : fonction pour connecter un utilisateur
// - register() : fonction pour créer un compte
// - logout() : fonction pour se déconnecter

import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

// 1. Créer le Context
const AuthContext = createContext(null);

// 2. Créer le Provider (le composant qui FOURNIT les données)
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- Au chargement : vérifier si un token existe ---
  // Si l'utilisateur a déjà un token valide en localStorage,
  // on le reconnecte automatiquement.
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (token && savedUser) {
        try {
          // Vérifier que le token est encore valide
          const response = await api.get('/auth/me');
          setUser(response.data.data.user);
        } catch {
          // Token invalide ou expiré → nettoyer
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  // --- Fonction d'inscription ---
  const register = async (name, email, password) => {
    const response = await api.post('/auth/register', {
      name,
      email,
      password,
    });

    const { user: userData, token } = response.data.data;

    // Sauvegarder dans localStorage (persiste même après fermeture du navigateur)
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));

    // Mettre à jour l'état React
    setUser(userData);

    return response.data;
  };

  // --- Fonction de connexion ---
  const login = async (email, password) => {
    const response = await api.post('/auth/login', {
      email,
      password,
    });

    const { user: userData, token } = response.data.data;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));

    setUser(userData);

    return response.data;
  };

  // --- Fonction de déconnexion ---
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  // 3. Fournir les données et fonctions à tous les composants enfants
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user, // true si user n'est pas null
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// 4. Hook personnalisé pour utiliser le context facilement
// Au lieu de useContext(AuthContext), on écrit simplement useAuth()
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
};
