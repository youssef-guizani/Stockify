// ===========================================
// pages/Orders.jsx — Gestion des commandes
// ===========================================
// Cette page permet de :
// 1. Lister les commandes avec recherche, filtre par statut et pagination
// 2. Créer une nouvelle commande multi-produits (vérification de stock + calcul total serveur)
// 3. Consulter le détail d'une commande
// 4. Faire évoluer le statut (Admin) : pending → confirmed → shipped → delivered (ou cancelled)
// 5. Supprimer une commande en attente (Admin) avec restauration du stock

import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Paper,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, CircularProgress, Tooltip, Chip, MenuItem,
  TablePagination, InputAdornment, Grid, Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Search as SearchIcon,
  Remove as RemoveRowIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

// Configuration uniforme des statuts (label + couleur MUI)
const STATUS_CONFIG = {
  pending: { label: 'En attente', color: 'warning' },
  confirmed: { label: 'Confirmée', color: 'info' },
  shipped: { label: 'Expédiée', color: 'primary' },
  delivered: { label: 'Livrée', color: 'success' },
  cancelled: { label: 'Annulée', color: 'error' },
};

// Transitions autorisées (doit correspondre à la machine à états du backend)
const STATUS_TRANSITIONS = {
  pending: [
    { status: 'confirmed', label: 'Confirmer', color: 'info' },
    { status: 'cancelled', label: 'Annuler la commande', color: 'error' },
  ],
  confirmed: [
    { status: 'shipped', label: 'Expédier', color: 'primary' },
    { status: 'cancelled', label: 'Annuler la commande', color: 'error' },
  ],
  shipped: [
    { status: 'delivered', label: 'Marquer livrée', color: 'success' },
  ],
  delivered: [],
  cancelled: [],
};

const Orders = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // --- Liste et filtres ---
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // --- Pagination ---
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // --- Notifications ---
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // --- Dialog création commande ---
  const [openCreate, setOpenCreate] = useState(false);
  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    notes: '',
    items: [{ product: '', quantity: 1 }],
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // --- Dialog détails commande ---
  const [detailOrder, setDetailOrder] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // --- Dialog suppression ---
  const [deleteDialog, setDeleteDialog] = useState({ open: false, order: null });

  // --- Charger les commandes ---
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: page + 1,
        limit: rowsPerPage,
      };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const response = await api.get('/orders', { params });
      setOrders(response.data.data);
      setTotalItems(response.data.pagination.totalItems);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement des commandes');
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, search, statusFilter]);

  // --- Charger les produits disponibles ---
  const fetchProducts = useCallback(async () => {
    try {
      const response = await api.get('/products', { params: { limit: 100 } });
      setProducts(response.data.data);
    } catch {
      // Silencieux
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Debounce recherche (400ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Effacer messages après 4 secondes
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => { setSuccess(''); setError(''); }, 4000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  // --- Gestion du formulaire de création ---
  const handleOpenCreate = () => {
    setFormData({
      customerName: '',
      customerEmail: '',
      notes: '',
      items: [{ product: '', quantity: 1 }],
    });
    setFormError('');
    setOpenCreate(true);
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = formData.items.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    setFormData({ ...formData, items: updatedItems });
  };

  const handleAddItemRow = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { product: '', quantity: 1 }],
    });
  };

  const handleRemoveItemRow = (index) => {
    if (formData.items.length === 1) return;
    setFormData({
      ...formData,
      items: formData.items.filter((_, idx) => idx !== index),
    });
  };

  // Calcul d'aperçu côté client (le vrai calcul reste fait côté serveur)
  const estimatedTotal = formData.items.reduce((sum, item) => {
    const prod = products.find((p) => p._id === item.product);
    const qty = parseInt(item.quantity, 10) || 0;
    return sum + (prod ? prod.price * qty : 0);
  }, 0);

  const handleCreateOrder = async () => {
    if (!formData.customerName.trim()) {
      setFormError('Le nom du client est obligatoire');
      return;
    }

    const validItems = formData.items.map((item) => ({
      product: item.product,
      quantity: parseInt(item.quantity, 10),
    }));

    if (validItems.some((item) => !item.product || !item.quantity || item.quantity < 1)) {
      setFormError('Chaque ligne doit contenir un produit et une quantité >= 1');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const response = await api.post('/orders', {
        customerName: formData.customerName.trim(),
        customerEmail: formData.customerEmail.trim(),
        notes: formData.notes.trim(),
        items: validItems,
      });
      setSuccess(response.data.message);
      setOpenCreate(false);
      fetchOrders();
      fetchProducts(); // Rafraîchir les stocks affichés
    } catch (err) {
      setFormError(err.response?.data?.message || 'Erreur lors de la création de la commande');
    } finally {
      setSaving(false);
    }
  };

  // --- Changer le statut d'une commande (Admin) ---
  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingStatus(true);
    try {
      const response = await api.put(`/orders/${orderId}/status`, { status: newStatus });
      setSuccess(response.data.message);
      setDetailOrder(response.data.data);
      fetchOrders();
      if (newStatus === 'cancelled') fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour du statut');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // --- Supprimer une commande pending (Admin) ---
  const handleDeleteOrder = async () => {
    try {
      const response = await api.delete(`/orders/${deleteDialog.order._id}`);
      setSuccess(response.data.message);
      setDeleteDialog({ open: false, order: null });
      fetchOrders();
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la suppression');
      setDeleteDialog({ open: false, order: null });
    }
  };

  return (
    <Box>
      {/* En-tête */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h4" fontWeight="bold">Commandes</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
          Nouvelle commande
        </Button>
      </Box>

      {/* Messages */}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {/* Recherche et filtre par statut */}
      <Paper sx={{ p: 2, mb: 2, borderRadius: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth size="small"
              placeholder="Rechercher par N° commande ou client..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start"><SearchIcon /></InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth size="small" select label="Statut"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
            >
              <MenuItem value="">Tous les statuts</MenuItem>
              {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                <MenuItem key={key} value={key}>{cfg.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* Tableau des commandes */}
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
        ) : (
          <>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableCell><strong>N° Commande</strong></TableCell>
                  <TableCell><strong>Client</strong></TableCell>
                  <TableCell align="center"><strong>Articles</strong></TableCell>
                  <TableCell align="right"><strong>Total</strong></TableCell>
                  <TableCell><strong>Statut</strong></TableCell>
                  <TableCell><strong>Date</strong></TableCell>
                  <TableCell align="right"><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      Aucune commande trouvée
                    </TableCell>
                  </TableRow>
                ) : (
                  orders.map((order) => {
                    const statusInfo = STATUS_CONFIG[order.status] || { label: order.status, color: 'default' };
                    const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
                    return (
                      <TableRow key={order._id} hover>
                        <TableCell><code><strong>{order.orderNumber}</strong></code></TableCell>
                        <TableCell>
                          {order.customerName}
                          {order.customerEmail && (
                            <Typography variant="caption" display="block" color="text.secondary">
                              {order.customerEmail}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          {order.items.length} réf. ({totalUnits} u.)
                        </TableCell>
                        <TableCell align="right">
                          <strong>{order.totalAmount.toFixed(2)} €</strong>
                        </TableCell>
                        <TableCell>
                          <Chip label={statusInfo.label} color={statusInfo.color} size="small" />
                        </TableCell>
                        <TableCell>
                          {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                          })}
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Voir détails / Gérer statut">
                            <IconButton color="primary" onClick={() => setDetailOrder(order)}>
                              <VisibilityIcon />
                            </IconButton>
                          </Tooltip>
                          {isAdmin && order.status === 'pending' && (
                            <Tooltip title="Supprimer (en attente uniquement)">
                              <IconButton color="error" onClick={() => setDeleteDialog({ open: true, order })}>
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={totalItems}
              page={page}
              onPageChange={(e, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
              rowsPerPageOptions={[5, 10, 25]}
              labelRowsPerPage="Lignes par page :"
              labelDisplayedRows={({ from, to, count }) => `${from}-${to} sur ${count}`}
            />
          </>
        )}
      </TableContainer>

      {/* Dialog Création de commande */}
      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} maxWidth="md" fullWidth>
        <DialogTitle>🛒 Nouvelle commande</DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth label="Nom du client" required
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth label="Email du client (optionnel)" type="email"
                value={formData.customerEmail}
                onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth label="Notes (optionnel)"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight="bold">Articles de la commande</Typography>
            <Button size="small" startIcon={<AddIcon />} onClick={handleAddItemRow}>
              Ajouter un article
            </Button>
          </Box>

          {formData.items.map((item, index) => {
            const selectedProd = products.find((p) => p._id === item.product);
            const subtotal = selectedProd ? selectedProd.price * (parseInt(item.quantity, 10) || 0) : 0;

            return (
              <Grid container spacing={1.5} alignItems="center" key={index} sx={{ mb: 1.5 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth size="small" select label="Produit" required
                    value={item.product}
                    onChange={(e) => handleItemChange(index, 'product', e.target.value)}
                  >
                    <MenuItem value="">Sélectionner un produit</MenuItem>
                    {products.map((p) => (
                      <MenuItem key={p._id} value={p._id} disabled={p.quantity === 0}>
                        {p.name} — {p.price.toFixed(2)} € (Stock : {p.quantity})
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 5, sm: 2.5 }}>
                  <TextField
                    fullWidth size="small" label="Quantité" type="number" required
                    value={item.quantity}
                    onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                    slotProps={{ htmlInput: { min: 1, max: selectedProd?.quantity || undefined } }}
                  />
                </Grid>
                <Grid size={{ xs: 5, sm: 2.5 }}>
                  <Typography variant="body2" fontWeight="bold" align="right">
                    {subtotal.toFixed(2)} €
                  </Typography>
                </Grid>
                <Grid size={{ xs: 2, sm: 1 }} sx={{ textAlign: 'right' }}>
                  <IconButton
                    color="error" size="small"
                    disabled={formData.items.length === 1}
                    onClick={() => handleRemoveItemRow(index)}
                  >
                    <RemoveRowIcon />
                  </IconButton>
                </Grid>
              </Grid>
            );
          })}

          <Divider sx={{ my: 2 }} />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Typography variant="h6" fontWeight="bold">
              Total estimé : {estimatedTotal.toFixed(2)} €
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreate(false)}>Annuler</Button>
          <Button onClick={handleCreateOrder} variant="contained" disabled={saving}>
            {saving ? <CircularProgress size={20} /> : 'Créer la commande'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Détails & Changement de statut */}
      <Dialog open={Boolean(detailOrder)} onClose={() => setDetailOrder(null)} maxWidth="md" fullWidth>
        {detailOrder && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Commande {detailOrder.orderNumber}</span>
              <Chip
                label={STATUS_CONFIG[detailOrder.status]?.label || detailOrder.status}
                color={STATUS_CONFIG[detailOrder.status]?.color || 'default'}
              />
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Client</Typography>
                  <Typography variant="body1" fontWeight="bold">{detailOrder.customerName}</Typography>
                  {detailOrder.customerEmail && (
                    <Typography variant="body2">{detailOrder.customerEmail}</Typography>
                  )}
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">Créée par</Typography>
                  <Typography variant="body1">{detailOrder.createdBy?.name || '—'}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(detailOrder.createdAt).toLocaleString('fr-FR')}
                  </Typography>
                </Grid>
                {detailOrder.notes && (
                  <Grid size={12}>
                    <Typography variant="body2" color="text.secondary">Notes</Typography>
                    <Typography variant="body2">{detailOrder.notes}</Typography>
                  </Grid>
                )}
              </Grid>

              <Table size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                    <TableCell><strong>Produit</strong></TableCell>
                    <TableCell><strong>SKU</strong></TableCell>
                    <TableCell align="right"><strong>Prix unitaire</strong></TableCell>
                    <TableCell align="right"><strong>Quantité</strong></TableCell>
                    <TableCell align="right"><strong>Sous-total</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detailOrder.items.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.productName}</TableCell>
                      <TableCell><code>{item.sku}</code></TableCell>
                      <TableCell align="right">{item.unitPrice.toFixed(2)} €</TableCell>
                      <TableCell align="right">{item.quantity}</TableCell>
                      <TableCell align="right">
                        <strong>{(item.unitPrice * item.quantity).toFixed(2)} €</strong>
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={4} align="right"><strong>Total commande</strong></TableCell>
                    <TableCell align="right">
                      <Typography variant="subtitle1" fontWeight="bold" color="primary">
                        {detailOrder.totalAmount.toFixed(2)} €
                      </Typography>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              {isAdmin && (STATUS_TRANSITIONS[detailOrder.status]?.length > 0) && (
                <Box sx={{ mt: 3, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Typography variant="body2" fontWeight="bold" sx={{ mr: 1 }}>
                    Changer le statut :
                  </Typography>
                  {STATUS_TRANSITIONS[detailOrder.status].map((action) => (
                    <Button
                      key={action.status}
                      variant={action.status === 'cancelled' ? 'outlined' : 'contained'}
                      color={action.color}
                      size="small"
                      disabled={updatingStatus}
                      onClick={() => handleStatusChange(detailOrder._id, action.status)}
                    >
                      {action.label}
                    </Button>
                  ))}
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDetailOrder(null)}>Fermer</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Dialog Confirmation Suppression */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, order: null })}>
        <DialogTitle>Confirmer la suppression</DialogTitle>
        <DialogContent>
          Voulez-vous vraiment supprimer la commande <strong>{deleteDialog.order?.orderNumber}</strong> ?
          Le stock des articles sera automatiquement restauré.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, order: null })}>Annuler</Button>
          <Button onClick={handleDeleteOrder} color="error" variant="contained">Supprimer</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Orders;
