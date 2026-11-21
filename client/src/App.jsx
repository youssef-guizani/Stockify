// ===========================================
// App.jsx — Composant principal de l'application
// ===========================================
// Pour l'instant, ce composant fait 2 choses :
// 1. Affiche un titre de bienvenue
// 2. Fait un appel API vers le backend pour vérifier la connexion
//
// useState : Hook React pour stocker des données qui changent (état)
// useEffect : Hook React pour exécuter du code au chargement du composant
import { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  // --- État local ---
  // "apiMessage" stocke le message renvoyé par le backend
  // "setApiMessage" est la fonction pour modifier cet état
  // null = pas encore de données
  const [apiMessage, setApiMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- useEffect : s'exécute une seule fois au chargement ---
  // Le tableau vide [] signifie "exécuter une seule fois quand le composant apparaît"
  useEffect(() => {
    // Fonction asynchrone pour appeler l'API
    const fetchTest = async () => {
      try {
        // Grâce au proxy Vite, on appelle juste "/api/test"
        // au lieu de "http://localhost:5000/api/test"
        const response = await axios.get('/api/test');

        // response.data contient le JSON renvoyé par le backend
        setApiMessage(response.data);
        setLoading(false);
      } catch (err) {
        setError('Impossible de se connecter au backend. Vérifie que le serveur tourne sur le port 5000.');
        setLoading(false);
        console.error('Erreur API:', err);
      }
    };

    fetchTest();
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f5f5f5',
      padding: '20px',
    }}>
      {/* Titre principal */}
      <h1 style={{ fontSize: '2.5rem', color: '#1976d2', marginBottom: '10px' }}>
        📦 Stockify
      </h1>
      <p style={{ color: '#666', marginBottom: '30px' }}>
        Plateforme de gestion d&apos;inventaire et de commandes
      </p>

      {/* Statut de la connexion API */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '30px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        maxWidth: '500px',
        width: '100%',
        textAlign: 'center',
      }}>
        <h2 style={{ marginBottom: '15px' }}>Test de connexion Backend</h2>

        {/* Affichage conditionnel : loading, erreur, ou succès */}
        {loading && <p>⏳ Connexion au backend...</p>}

        {error && (
          <p style={{ color: '#d32f2f', backgroundColor: '#ffebee', padding: '10px', borderRadius: '8px' }}>
            ❌ {error}
          </p>
        )}

        {apiMessage && (
          <div>
            <p style={{ color: '#2e7d32', backgroundColor: '#e8f5e9', padding: '10px', borderRadius: '8px' }}>
              ✅ {apiMessage.message}
            </p>
            <p style={{ color: '#888', fontSize: '0.9rem', marginTop: '10px' }}>
              Environnement : <strong>{apiMessage.environment}</strong>
            </p>
          </div>
        )}
      </div>

      <p style={{ color: '#999', marginTop: '20px', fontSize: '0.85rem' }}>
        Phase 1 — Environnement configuré avec succès
      </p>
    </div>
  );
}

export default App;
