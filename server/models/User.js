// ===========================================
// models/User.js — Modèle Utilisateur
// ===========================================
// Ce fichier définit la STRUCTURE d'un utilisateur dans MongoDB.
// Mongoose utilise ce schéma pour :
// - Valider les données AVANT de les enregistrer
// - Hasher le mot de passe automatiquement
// - Générer un JWT token

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// --- Définition du Schéma ---
// Un schéma Mongoose = un "contrat" qui décrit les champs,
// leurs types, et les règles de validation.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Le nom est obligatoire'],
      trim: true,         // Supprime les espaces au début et à la fin
      maxlength: [50, 'Le nom ne peut pas dépasser 50 caractères'],
    },
    email: {
      type: String,
      required: [true, 'L\'email est obligatoire'],
      unique: true,       // Pas de doublons — chaque email est unique
      lowercase: true,    // Convertit en minuscules automatiquement
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Veuillez fournir un email valide',
      ],
    },
    password: {
      type: String,
      required: [true, 'Le mot de passe est obligatoire'],
      minlength: [6, 'Le mot de passe doit contenir au moins 6 caractères'],
      select: false,
      // select: false signifie que le mot de passe ne sera PAS inclus
      // dans les résultats des requêtes par défaut. Il faut explicitement
      // le demander avec .select('+password')
    },
    role: {
      type: String,
      enum: ['admin', 'employee'],  // Seules ces 2 valeurs sont acceptées
      default: 'employee',          // Par défaut, un nouvel utilisateur est "employee"
    },
  },
  {
    // timestamps: true ajoute automatiquement createdAt et updatedAt
    timestamps: true,
  }
);

// --- Middleware "pre save" ---
// Ce code s'exécute AVANT chaque sauvegarde d'un utilisateur.
// Il hash le mot de passe automatiquement.
userSchema.pre('save', async function () {
  // Si le mot de passe n'a pas été modifié, on ne refait pas le hash
  // (utile quand on modifie juste le nom ou l'email)
  if (!this.isModified('password')) {
    return;
  }

  // Générer un "salt" (une chaîne aléatoire ajoutée au mot de passe)
  // Le nombre 10 = le "cost factor" (plus c'est élevé, plus c'est sécurisé mais lent)
  const salt = await bcrypt.genSalt(10);

  // Hasher le mot de passe avec le salt
  this.password = await bcrypt.hash(this.password, salt);
});

// --- Méthode d'instance : comparer les mots de passe ---
// On ajoute une méthode personnalisée au schéma.
// Elle compare un mot de passe en clair avec le hash stocké en DB.
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Créer et exporter le modèle
// mongoose.model('User', userSchema) crée la collection "users" dans MongoDB
module.exports = mongoose.model('User', userSchema);
