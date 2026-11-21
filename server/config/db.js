// ===========================================
// config/db.js — Connexion à MongoDB
// ===========================================
// Ce fichier contient la fonction qui connecte notre application
// à la base de données MongoDB en utilisant Mongoose.
//
// Pourquoi un fichier séparé ?
// → Pour garder le code organisé. Le serveur principal (server.js)
//   n'a pas besoin de connaître les détails de la connexion.

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // mongoose.connect() établit la connexion avec MongoDB
    // On lui passe l'URL définie dans le fichier .env
    const conn = await mongoose.connect(process.env.MONGO_URI);

    // Si la connexion réussit, on affiche un message de confirmation
    console.log(`✅ MongoDB connecté : ${conn.connection.host}`);
  } catch (error) {
    // Si la connexion échoue, on affiche l'erreur et on arrête le serveur
    // Un serveur sans base de données ne peut pas fonctionner !
    console.error(`❌ Erreur de connexion MongoDB : ${error.message}`);
    process.exit(1); // Code 1 = arrêt avec erreur
  }
};

module.exports = connectDB;
