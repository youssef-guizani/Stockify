// ===========================================
// controllers/orderController.js — Gestion des commandes
// ===========================================
// Ce controller gère :
// 1. Lister les commandes (filtres par statut / recherche + pagination)
// 2. Voir le détail d'une commande
// 3. Créer une commande (calcul du total côté serveur + déduction du stock)
// 4. Changer le statut d'une commande (workflow validé + restauration stock si annulation)
// 5. Supprimer une commande en statut pending (avec restauration stock)

const Order = require('../models/Order');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');

// Transitions autorisées entre statuts (machine à états)
const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

// --- Helper : Générer le prochain numéro de commande (ex: ORD-00001) ---
const generateOrderNumber = async () => {
  const lastOrder = await Order.findOne().sort({ _id: -1 }).select('orderNumber');
  if (!lastOrder || !lastOrder.orderNumber) {
    return 'ORD-00001';
  }
  const match = lastOrder.orderNumber.match(/(\d+)$/);
  const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
  return `ORD-${String(nextNumber).padStart(5, '0')}`;
};

// --- Helper : Restaurer le stock d'une commande et tracer les mouvements ---
const restoreOrderStock = async (order, userId, reason) => {
  if (!order.stockDeducted) return;

  for (const item of order.items) {
    const updatedProduct = await Product.findByIdAndUpdate(
      item.product,
      { $inc: { quantity: item.quantity } },
      { new: true }
    );

    if (updatedProduct) {
      const stockAfter = updatedProduct.quantity;
      const stockBefore = stockAfter - item.quantity;

      await StockMovement.create({
        product: item.product,
        type: 'entry',
        quantity: item.quantity,
        reason,
        user: userId,
        stockBefore,
        stockAfter,
      });
    }
  }
};

// ===========================================
// GET /api/orders — Lister les commandes
// ===========================================
exports.getOrders = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (status && ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(status)) {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerEmail: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const orders = await Order.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Order.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
      },
    });
  } catch (error) {
    console.error('Erreur getOrders:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// GET /api/orders/:id — Voir une commande
// ===========================================
exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('items.product', 'name sku quantity');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Commande non trouvée' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'ID de commande invalide' });
    }
    console.error('Erreur getOrder:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// POST /api/orders — Créer une commande
// ===========================================
exports.createOrder = async (req, res) => {
  const deductedItems = [];

  try {
    const { customerName, customerEmail = '', notes = '', items } = req.body;

    if (!customerName || !String(customerName).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le nom du client est obligatoire',
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'La commande doit contenir au moins un produit',
      });
    }

    // 1. Fusionner les doublons éventuels et valider les quantités
    const mergedQuantities = new Map();
    for (const rawItem of items) {
      const productId = rawItem.product;
      const qty = Number(rawItem.quantity);

      if (!productId || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          success: false,
          message: 'Chaque article doit avoir un produit valide et une quantité entière >= 1',
        });
      }

      const key = String(productId);
      mergedQuantities.set(key, (mergedQuantities.get(key) || 0) + qty);
    }

    // 2. Charger les produits depuis la DB (on calcule les prix côté serveur, jamais côté client)
    const productIds = Array.from(mergedQuantities.keys());
    const dbProducts = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

    const orderItems = [];
    let totalAmount = 0;

    for (const [productId, qty] of mergedQuantities.entries()) {
      const product = productMap.get(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Produit introuvable : ${productId}`,
        });
      }

      if (product.quantity < qty) {
        return res.status(400).json({
          success: false,
          message: `Stock insuffisant pour "${product.name}". Disponible : ${product.quantity}, demandé : ${qty}`,
        });
      }

      orderItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity: qty,
        unitPrice: product.price,
      });

      totalAmount += product.price * qty;
    }

    // Arrondir à 2 décimales pour éviter les erreurs de virgule flottante
    totalAmount = Math.round(totalAmount * 100) / 100;

    // 3. Déduire le stock de manière atomique pour chaque article
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, quantity: { $gte: item.quantity } },
        { $inc: { quantity: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        // Annuler les déductions déjà effectuées si un stock a changé entre-temps
        for (const prev of deductedItems) {
          await Product.findByIdAndUpdate(prev.product, { $inc: { quantity: prev.quantity } });
        }
        return res.status(400).json({
          success: false,
          message: `Stock insuffisant pour "${item.productName}"`,
        });
      }

      deductedItems.push({
        product: item.product,
        quantity: item.quantity,
        stockAfter: updated.quantity,
        stockBefore: updated.quantity + item.quantity,
      });
    }

    // 4. Générer le numéro de commande et créer la commande
    const orderNumber = await generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail || '').trim(),
      notes: String(notes || '').trim(),
      items: orderItems,
      totalAmount,
      status: 'pending',
      stockDeducted: true,
      createdBy: req.user.id,
    });

    // 5. Enregistrer les mouvements de stock correspondants (journal d'audit)
    for (const d of deductedItems) {
      await StockMovement.create({
        product: d.product,
        type: 'exit',
        quantity: d.quantity,
        reason: `Commande ${orderNumber}`,
        user: req.user.id,
        stockBefore: d.stockBefore,
        stockAfter: d.stockAfter,
      });
    }

    await order.populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: `Commande ${orderNumber} créée avec succès`,
      data: order,
    });
  } catch (error) {
    // Si la création de commande échoue après déduction, restaurer le stock
    for (const prev of deductedItems) {
      await Product.findByIdAndUpdate(prev.product, { $inc: { quantity: prev.quantity } });
    }

    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'ID de produit invalide' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    console.error('Erreur createOrder:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// PUT /api/orders/:id/status — Changer le statut d'une commande
// ===========================================
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Commande non trouvée' });
    }

    const allowedNext = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Transition invalide : "${order.status}" → "${status}". Transitions possibles : ${allowedNext.join(', ') || 'aucune'}`,
      });
    }

    // Si on annule une commande dont le stock a été déduit, on restaure le stock
    if (status === 'cancelled' && order.stockDeducted) {
      await restoreOrderStock(order, req.user.id, `Annulation commande ${order.orderNumber}`);
      order.stockDeducted = false;
    }

    order.status = status;
    await order.save();
    await order.populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      message: `Statut mis à jour : ${status}`,
      data: order,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'ID de commande invalide' });
    }
    console.error('Erreur updateOrderStatus:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ===========================================
// DELETE /api/orders/:id — Supprimer une commande (si pending)
// ===========================================
exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Commande non trouvée' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Seules les commandes en attente (pending) peuvent être supprimées',
      });
    }

    // Restaurer le stock avant suppression
    await restoreOrderStock(order, req.user.id, `Suppression commande ${order.orderNumber}`);
    await Order.findByIdAndDelete(order._id);

    res.status(200).json({
      success: true,
      message: `Commande ${order.orderNumber} supprimée et stock restauré`,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'ID de commande invalide' });
    }
    console.error('Erreur deleteOrder:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};
