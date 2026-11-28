// ===========================================
// pages/Products.jsx — Gestion des produits
// ===========================================
import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Paper,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, CircularProgress, Tooltip, Chip,
  TablePagination, MenuItem, InputAdornment, Grid,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Products = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // État principal
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Recherche et filtres
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Pagination
  const [page, setPage] = useState(0);           // MUI TablePagination commence à 0
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // Dialog formulaire
  const [openDialog, setOpenDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '', sku: '', description: '', price: '', quantity: '', lowStockThreshold: '10', category: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Dialog suppression
  const [deleteDialog, setDeleteDialog] = useState({ open: false, product: null });

  // --- Charger les produits ---
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: page + 1,     // L'API commence à 1, MUI à 0
        limit: rowsPerPage,
      };
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;

      const response = await api.get('/products', { params });
      setProducts(response.data.data);
      setTotalItems(response.data.pagination.totalItems);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, search, categoryFilter]);

  // --- Charger les catégories (pour le select) ---
  const fetchCategories = useCallback(async () => {
    try {
      const response = await api.get('/categories');
      setCategories(response.data.data);
    } catch {
      // Silencieux — les catégories ne sont pas critiques pour l'affichage
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // --- Recherche avec délai (debounce simple) ---
  const [searchInput, setSearchInput] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // --- Dialog formulaire ---
  const handleOpenDialog = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        sku: product.sku,
        description: product.description || '',
        price: String(product.price),
        quantity: String(product.quantity),
        lowStockThreshold: String(product.lowStockThreshold),
        category: product.category?._id || '',
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '', sku: '', description: '', price: '', quantity: '', lowStockThreshold: '10', category: '',
      });
    }
    setFormError('');
    setOpenDialog(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.sku.trim() || !formData.price || !formData.category) {
      setFormError('Nom, SKU, prix et catégorie sont obligatoires');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity || '0', 10),
        lowStockThreshold: parseInt(formData.lowStockThreshold || '10', 10),
      };
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
        setSuccess('Produit modifié avec succès');
      } else {
        await api.post('/products', payload);
        setSuccess('Produit créé avec succès');
      }
      setOpenDialog(false);
      fetchProducts();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  // --- Suppression ---
  const handleDelete = async () => {
    try {
      await api.delete(`/products/${deleteDialog.product._id}`);
      setSuccess('Produit supprimé avec succès');
      setDeleteDialog({ open: false, product: null });
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la suppression');
      setDeleteDialog({ open: false, product: null });
    }
  };

  // Effacer les messages
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => { setSuccess(''); setError(''); }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  // --- Helper : chip de stock ---
  const StockChip = ({ quantity, threshold }) => {
    if (quantity === 0) return <Chip label="Rupture" color="error" size="small" />;
    if (quantity <= threshold) return <Chip label="Stock bas" color="warning" size="small" />;
    return <Chip label="En stock" color="success" size="small" />;
  };

  return (
    <Box>
      {/* En-tête */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">Produits</Typography>
        {isAdmin && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
            Nouveau produit
          </Button>
        )}
      </Box>

      {/* Messages */}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {/* Barre de recherche et filtres */}
      <Paper sx={{ p: 2, mb: 2, borderRadius: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth size="small" placeholder="Rechercher par nom ou SKU..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start"><SearchIcon /></InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth size="small" select label="Catégorie"
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }}
            >
              <MenuItem value="">Toutes les catégories</MenuItem>
              {categories.map((cat) => (
                <MenuItem key={cat._id} value={cat._id}>{cat.name}</MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* Tableau */}
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
        ) : (
          <>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableCell><strong>Nom</strong></TableCell>
                  <TableCell><strong>SKU</strong></TableCell>
                  <TableCell><strong>Catégorie</strong></TableCell>
                  <TableCell align="right"><strong>Prix</strong></TableCell>
                  <TableCell align="right"><strong>Quantité</strong></TableCell>
                  <TableCell><strong>Statut</strong></TableCell>
                  {isAdmin && <TableCell align="right"><strong>Actions</strong></TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isAdmin ? 7 : 6} align="center" sx={{ py: 4 }}>
                      Aucun produit trouvé
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product) => (
                    <TableRow key={product._id} hover>
                      <TableCell>{product.name}</TableCell>
                      <TableCell><code>{product.sku}</code></TableCell>
                      <TableCell>{product.category?.name || '—'}</TableCell>
                      <TableCell align="right">{product.price.toFixed(2)} €</TableCell>
                      <TableCell align="right">{product.quantity}</TableCell>
                      <TableCell>
                        <StockChip quantity={product.quantity} threshold={product.lowStockThreshold} />
                      </TableCell>
                      {isAdmin && (
                        <TableCell align="right">
                          <Tooltip title="Modifier">
                            <IconButton color="primary" onClick={() => handleOpenDialog(product)}>
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Supprimer">
                            <IconButton color="error" onClick={() => setDeleteDialog({ open: true, product })}>
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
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

      {/* Dialog Ajout/Modification */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingProduct ? 'Modifier le produit' : 'Nouveau produit'}</DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={8}>
              <TextField fullWidth label="Nom du produit" required value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </Grid>
            <Grid size={4}>
              <TextField fullWidth label="SKU" required value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })} />
            </Grid>
            <Grid size={12}>
              <TextField fullWidth label="Description" multiline rows={2} value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </Grid>
            <Grid size={4}>
              <TextField fullWidth label="Prix (€)" type="number" required value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
            </Grid>
            <Grid size={4}>
              <TextField fullWidth label="Quantité" type="number" value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} />
            </Grid>
            <Grid size={4}>
              <TextField fullWidth label="Seuil alerte" type="number" value={formData.lowStockThreshold}
                onChange={(e) => setFormData({ ...formData, lowStockThreshold: e.target.value })} />
            </Grid>
            <Grid size={12}>
              <TextField fullWidth select label="Catégorie" required value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                <MenuItem value="">Sélectionner une catégorie</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat._id} value={cat._id}>{cat.name}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Annuler</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>
            {saving ? <CircularProgress size={20} /> : (editingProduct ? 'Modifier' : 'Créer')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog suppression */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, product: null })}>
        <DialogTitle>Confirmer la suppression</DialogTitle>
        <DialogContent>
          Voulez-vous vraiment supprimer <strong>{deleteDialog.product?.name}</strong> (SKU: {deleteDialog.product?.sku}) ?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, product: null })}>Annuler</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Supprimer</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Products;
