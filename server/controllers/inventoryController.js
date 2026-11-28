// ===========================================
// controllers/inventoryController.js — Gestion d'inventaire
// ===========================================
// Ce controller gère :
// 1. Créer un mouvement (entrée ou sortie) et mettre à jour le stock
// 2. Lister l'historique des mouvements (avec filtres et pagination)
// 3. Récupérer les alertes de stock bas

const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');

// ===========================================
// POST /api/inventory/movement — Créer un mouvement de stock
// ===========================================
// C'est la fonction la plus importante de cette phase.
// Elle fait 3 choses en une seule opération :
// 1. Vérifie que le mouvement est possible (ex: pas de sortie si stock = 0)
// 2. Met à jour la quantité du produit
// 3. Enregistre le mouvement dans l'historique
exports.createMovement = async (req, res) => {
  try {
    const { productId, type, quantity, reason } = req.body;
    const qty = Number(quantity);
    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';

    // 1. Valider les entrées AVANT de modifier le stock
    if (!productId || !['entry', 'exit'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Produit et type valide ("entry" ou "exit") sont obligatoires',
      });
    }

    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: 'La quantité doit être un entier supérieur ou égal à 1',
      });
    }

    if (!trimmedReason || trimmedReason.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Le motif est obligatoire (max 200 caractères)',
      });
    }

    // 2. Trouver le produit
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé',
      });
    }

    // 3. Calculer le nouveau stock
    const stockBefore = product.quantity;
    let stockAfter;

    if (type === 'entry') {
      // Entrée : on AJOUTE au stock
      stockAfter = stockBefore + qty;
    } else {
      // Sortie : on RETIRE du stock
      // Vérifier qu'on a assez de stock
      if (qty > stockBefore) {
        return res.status(400).json({
          success: false,
          message: `Stock insuffisant. Stock actuel : ${stockBefore}, demandé : ${qty}`,
        });
      }
      stockAfter = stockBefore - qty;
    }

    // 4. Mettre à jour le stock du produit
    product.quantity = stockAfter;
    await product.save();

    // 5. Enregistrer le mouvement
    const movement = await StockMovement.create({
      product: productId,
      type,
      quantity: qty,
      reason: trimmedReason,
      user: req.user.id,    // L'utilisateur connecté (vient du middleware auth)
      stockBefore,
      stockAfter,
    });

    // 6. Populate pour la réponse
    await movement.populate([
      { path: 'product', select: 'name sku' },
      { path: 'user', select: 'name' },
    ]);

    res.status(201).json({
      success: true,
      message: `Mouvement enregistré. Stock ${product.name} : ${stockBefore} → ${stockAfter}`,
      data: movement,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'ID de produit invalide' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    console.error('Erreur createMovement:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// GET /api/inventory/movements — Historique des mouvements
// ===========================================
// Supporte les filtres :
// - ?product=id     → mouvements d'un produit spécifique
// - ?type=entry     → seulement les entrées (ou exit pour les sorties)
// - ?page=1&limit=20 → pagination
exports.getMovements = async (req, res) => {
  try {
    const { product, type, page = 1, limit = 20 } = req.query;

    // Construire le filtre
    const filter = {};
    if (product) filter.product = product;
    if (type && ['entry', 'exit'].includes(type)) filter.type = type;

    // Pagination sécurisée
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    // Requête avec populate (charger les noms du produit et de l'utilisateur)
    const movements = await StockMovement.find(filter)
      .populate('product', 'name sku')
      .populate('user', 'name')
      .sort({ createdAt: -1 })   // Les plus récents d'abord
      .skip(skip)
      .limit(limitNum);

    const total = await StockMovement.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: movements,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
      },
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'ID de produit invalide' });
    }
    console.error('Erreur getMovements:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// GET /api/inventory/low-stock — Alertes de stock bas
// ===========================================
// Retourne tous les produits dont la quantité est <= lowStockThreshold
// C'est une requête MongoDB avancée : on compare 2 champs du MÊME document
exports.getLowStock = async (req, res) => {
  try {
    // $expr permet de comparer deux champs du même document
    // Ici : quantity <= lowStockThreshold
    const products = await Product.find({
      $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
    })
      .populate('category', 'name')
      .sort({ quantity: 1 });   // Les plus critiques en premier (qty=0 en haut)

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error('Erreur getLowStock:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// GET /api/inventory/movements/:productId — Historique d'un produit
// ===========================================
// Raccourci pour voir tous les mouvements d'un produit spécifique
exports.getProductMovements = async (req, res) => {
  try {
    const movements = await StockMovement.find({ product: req.params.productId })
      .populate('product', 'name sku')
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: movements.length,
      data: movements,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'ID de produit invalide' });
    }
    console.error('Erreur getProductMovements:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};
