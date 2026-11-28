// ===========================================
// controllers/dashboardController.js — Statistiques et Graphiques
// ===========================================
// Ce controller utilise les pipelines d'agrégation MongoDB (.aggregate())
// pour calculer les KPIs et préparer les données de Recharts côté serveur.

const Product = require('../models/Product');
const Category = require('../models/Category');
const StockMovement = require('../models/StockMovement');
const Order = require('../models/Order');

// ===========================================
// GET /api/dashboard/stats — KPIs globaux
// ===========================================
exports.getStats = async (req, res) => {
  try {
    const [
      totalProducts,
      totalCategories,
      lowStockCount,
      outOfStockCount,
      inventoryAgg,
      totalOrders,
      pendingOrdersCount,
      revenueAgg,
    ] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      Product.countDocuments({ $expr: { $lte: ['$quantity', '$lowStockThreshold'] } }),
      Product.countDocuments({ quantity: 0 }),
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalUnits: { $sum: '$quantity' },
            totalStockValue: { $sum: { $multiply: ['$price', '$quantity'] } },
          },
        },
      ]),
      Order.countDocuments(),
      Order.countDocuments({ status: 'pending' }),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalAmount' },
          },
        },
      ]),
    ]);

    const inv = inventoryAgg[0] || { totalUnits: 0, totalStockValue: 0 };
    const rev = revenueAgg[0] || { totalRevenue: 0 };

    res.status(200).json({
      success: true,
      data: {
        totalProducts,
        totalCategories,
        lowStockCount,
        outOfStockCount,
        totalUnits: inv.totalUnits,
        totalStockValue: Math.round(inv.totalStockValue * 100) / 100,
        totalOrders,
        pendingOrdersCount,
        totalRevenue: Math.round(rev.totalRevenue * 100) / 100,
      },
    });
  } catch (error) {
    console.error('Erreur getStats:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// GET /api/dashboard/low-stock — Top produits critiques
// ===========================================
exports.getLowStock = async (req, res) => {
  try {
    const products = await Product.find({
      $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
    })
      .populate('category', 'name')
      .sort({ quantity: 1 })
      .limit(10);

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error('Erreur dashboard getLowStock:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// GET /api/dashboard/recent-movements — 10 derniers mouvements
// ===========================================
exports.getRecentMovements = async (req, res) => {
  try {
    const movements = await StockMovement.find()
      .populate('product', 'name sku')
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      count: movements.length,
      data: movements,
    });
  } catch (error) {
    console.error('Erreur getRecentMovements:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// GET /api/dashboard/charts — Données pour Recharts
// ===========================================
exports.getCharts = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

    const [productsByCategory, ordersByStatus, movementsRaw] = await Promise.all([
      // 1. Produits et valeur du stock par catégorie
      Product.aggregate([
        {
          $group: {
            _id: '$category',
            productCount: { $sum: 1 },
            totalUnits: { $sum: '$quantity' },
            stockValue: { $sum: { $multiply: ['$price', '$quantity'] } },
          },
        },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'categoryInfo',
          },
        },
        {
          $unwind: {
            path: '$categoryInfo',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            name: { $ifNull: ['$categoryInfo.name', 'Sans catégorie'] },
            productCount: 1,
            totalUnits: 1,
            stockValue: { $round: ['$stockValue', 2] },
          },
        },
        { $sort: { productCount: -1 } },
      ]),

      // 2. Commandes regroupées par statut
      Order.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        {
          $project: {
            _id: 0,
            status: '$_id',
            count: 1,
            revenue: { $round: ['$revenue', 2] },
          },
        },
      ]),

      // 3. Mouvements des 7 derniers jours (entrées vs sorties)
      StockMovement.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            entries: {
              $sum: { $cond: [{ $eq: ['$type', 'entry'] }, '$quantity', 0] },
            },
            exits: {
              $sum: { $cond: [{ $eq: ['$type', 'exit'] }, '$quantity', 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Remplir les 7 jours (en UTC pour correspondre à $dateToString)
    const movementMap = new Map(movementsRaw.map((m) => [m._id, m]));
    const movementsTimeline = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(sevenDaysAgo);
      d.setUTCDate(sevenDaysAgo.getUTCDate() + i);
      const isoDate = d.toISOString().slice(0, 10);
      const found = movementMap.get(isoDate);
      movementsTimeline.push({
        date: d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' }),
        entries: found ? found.entries : 0,
        exits: found ? found.exits : 0,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        productsByCategory,
        ordersByStatus,
        movementsTimeline,
      },
    });
  } catch (error) {
    console.error('Erreur getCharts:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};
