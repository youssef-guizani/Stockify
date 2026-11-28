// ===========================================
// api/axios.js — Instance Axios configurée
// ===========================================
// On crée une instance Axios pré-configurée avec :
// - L'URL de base de l'API
// - Un interceptor qui ajoute automatiquement le JWT token
//   à chaque requête (pas besoin de le faire manuellement !)

import axios from 'axios';

// Créer une instance avec l'URL de base
// Grâce au proxy Vite, on peut utiliser des URLs relatives
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- Interceptor de requête ---
// S'exécute AVANT chaque requête envoyée au serveur.
// Il récupère le token depuis localStorage et l'ajoute au header.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// --- Interceptor de réponse ---
// S'exécute APRÈS chaque réponse reçue.
// Si le serveur renvoie 401 (token expiré/invalide),
// on déconnecte automatiquement l'utilisateur.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expiré ou invalide → nettoyer et rediriger
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Si on n'est pas déjà sur la page login, rediriger
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
