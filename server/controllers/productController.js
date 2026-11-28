// ===========================================
// controllers/productController.js — CRUD Produits
// ===========================================
// Inclut la recherche, le filtrage par catégorie et la pagination.

const Product = require('../models/Product');

// GET /api/products — Lister les produits (avec recherche, filtres, pagination)
exports.getProducts = async (req, res) => {
  try {
    // --- Paramètres de requête (query string) ---
    // Exemple : GET /api/products?search=iPhone&category=abc123&page=2&limit=10
    const {
      search,     // Recherche par nom ou SKU
      category,   // Filtrer par catégorie (ID)
      page = 1,   // Page actuelle (défaut : 1)
      limit = 10, // Nombre de produits par page (défaut : 10)
    } = req.query;

    // Construire le filtre MongoDB
    const filter = {};

    // Recherche textuelle (nom ou SKU)
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },  // 'i' = insensible à la casse
        { sku: { $regex: search, $options: 'i' } },
      ];
    }

    // Filtre par catégorie
    if (category) {
      filter.category = category;
    }

    // --- Pagination ---
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum; // Nombre de documents à sauter

    // Exécuter la requête
    const products = await Product.find(filter)
      .populate('category', 'name')   // Remplace l'ID catégorie par son nom
      .sort({ createdAt: -1 })        // Les plus récents d'abord
      .skip(skip)
      .limit(limitNum);

    // Compter le total pour la pagination
    const total = await Product.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: products,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
      },
    });
  } catch (error) {
    console.error('Erreur getProducts:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// GET /api/products/:id — Voir un produit
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé',
      });
    }

    res.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error('Erreur getProduct:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// POST /api/products — Créer un produit
exports.createProduct = async (req, res) => {
  try {
    const { name, sku, description, price, quantity, lowStockThreshold, category } = req.body;

    const product = await Product.create({
      name, sku, description, price, quantity, lowStockThreshold, category,
    });

    // Populate pour renvoyer le nom de la catégorie
    await product.populate('category', 'name');

    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès',
      data: product,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Un produit avec ce SKU existe déjà',
      });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    console.error('Erreur createProduct:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// PUT /api/products/:id — Modifier un produit
exports.updateProduct = async (req, res) => {
  try {
    const { name, sku, description, price, quantity, lowStockThreshold, category } = req.body;

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { name, sku, description, price, quantity, lowStockThreshold, category },
      { new: true, runValidators: true }
    ).populate('category', 'name');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Produit modifié avec succès',
      data: product,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Un produit avec ce SKU existe déjà',
      });
    }
    console.error('Erreur updateProduct:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// DELETE /api/products/:id — Supprimer un produit
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Produit supprimé avec succès',
    });
  } catch (error) {
    console.error('Erreur deleteProduct:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};
