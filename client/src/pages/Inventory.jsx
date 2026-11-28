// ===========================================
// pages/Inventory.jsx — Gestion d'inventaire
// ===========================================
// Cette page permet de :
// 1. Enregistrer des mouvements de stock (entrées/sorties)
// 2. Voir l'historique des mouvements
// 3. Voir les alertes de stock bas
import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Paper,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, CircularProgress, Chip, MenuItem,
  TablePagination, Tabs, Tab, Grid,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';
import api from '../api/axios';

const Inventory = () => {
  // --- Onglet actif ---
  // 0 = Historique des mouvements, 1 = Alertes stock bas
  const [tab, setTab] = useState(0);

  // --- État historique ---
  const [movements, setMovements] = useState([]);
  const [loadingMovements, setLoadingMovements] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [typeFilter, setTypeFilter] = useState('');

  // --- État alertes ---
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  // --- État commun ---
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // --- Dialog mouvement ---
  const [openDialog, setOpenDialog] = useState(false);
  const [movementType, setMovementType] = useState('entry'); // 'entry' ou 'exit'
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState({
    productId: '', quantity: '', reason: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // --- Charger l'historique des mouvements ---
  const fetchMovements = useCallback(async () => {
    try {
      setLoadingMovements(true);
      const params = {
        page: page + 1,
        limit: rowsPerPage,
      };
      if (typeFilter) params.type = typeFilter;

      const response = await api.get('/inventory/movements', { params });
      setMovements(response.data.data);
      setTotalItems(response.data.pagination.totalItems);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoadingMovements(false);
    }
  }, [page, rowsPerPage, typeFilter]);

  // --- Charger les alertes stock bas ---
  const fetchLowStock = useCallback(async () => {
    try {
      setLoadingAlerts(true);
      const response = await api.get('/inventory/low-stock');
      setLowStockProducts(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoadingAlerts(false);
    }
  }, []);

  // --- Charger les produits (pour le select du formulaire) ---
  const fetchProducts = useCallback(async () => {
    try {
      const response = await api.get('/products', { params: { limit: 100 } });
      setProducts(response.data.data);
    } catch {
      // Silencieux
    }
  }, []);

  // --- Effets ---
  useEffect(() => {
    fetchProducts();
    fetchLowStock(); // Charger dès le début pour afficher le badge d'alerte
  }, [fetchProducts, fetchLowStock]);

  useEffect(() => {
    if (tab === 0) fetchMovements();
  }, [tab, fetchMovements]);

  useEffect(() => {
    if (tab === 1) fetchLowStock();
  }, [tab, fetchLowStock]);

  // --- Ouvrir le dialog ---
  const handleOpenDialog = (type) => {
    setMovementType(type);
    setFormData({ productId: '', quantity: '', reason: '' });
    setFormError('');
    setOpenDialog(true);
  };

  // --- Sauvegarder le mouvement ---
  const handleSave = async () => {
    if (!formData.productId || !formData.quantity || !formData.reason.trim()) {
      setFormError('Tous les champs sont obligatoires');
      return;
    }
    if (parseInt(formData.quantity, 10) < 1) {
      setFormError('La quantité doit être au moins 1');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const response = await api.post('/inventory/movement', {
        productId: formData.productId,
        type: movementType,
        quantity: parseInt(formData.quantity, 10),
        reason: formData.reason.trim(),
      });
      setSuccess(response.data.message);
      setOpenDialog(false);
      fetchMovements();      // Recharger l'historique
      fetchProducts();       // Recharger les produits (quantités mises à jour)
      fetchLowStock();       // Mettre à jour le badge et la liste des alertes
    } catch (err) {
      setFormError(err.response?.data?.message || 'Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  // Effacer les messages après 4 secondes
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => { setSuccess(''); setError(''); }, 4000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  return (
    <Box>
      {/* En-tête avec boutons Entrée / Sortie */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h4" fontWeight="bold">Inventaire</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained" color="success"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog('entry')}
          >
            Entrée de stock
          </Button>
          <Button
            variant="contained" color="error"
            startIcon={<RemoveIcon />}
            onClick={() => handleOpenDialog('exit')}
          >
            Sortie de stock
          </Button>
        </Box>
      </Box>

      {/* Messages */}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {/* Onglets : Historique / Alertes */}
      <Paper sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)}>
          <Tab label="Historique des mouvements" />
          <Tab
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <WarningIcon fontSize="small" color="warning" />
                Alertes stock bas
                {lowStockProducts.length > 0 && (
                  <Chip label={lowStockProducts.length} size="small" color="warning" />
                )}
              </Box>
            }
          />
        </Tabs>
      </Paper>

      {/* --- Onglet 0 : Historique --- */}
      {tab === 0 && (
        <>
          {/* Filtre par type */}
          <Paper sx={{ p: 2, mb: 2, borderRadius: 2 }}>
            <TextField
              size="small" select label="Filtrer par type"
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">Tous les mouvements</MenuItem>
              <MenuItem value="entry">Entrées seulement</MenuItem>
              <MenuItem value="exit">Sorties seulement</MenuItem>
            </TextField>
          </Paper>

          <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
            {loadingMovements ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
            ) : (
              <>
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                      <TableCell><strong>Date</strong></TableCell>
                      <TableCell><strong>Type</strong></TableCell>
                      <TableCell><strong>Produit</strong></TableCell>
                      <TableCell align="right"><strong>Quantité</strong></TableCell>
                      <TableCell><strong>Stock avant → après</strong></TableCell>
                      <TableCell><strong>Motif</strong></TableCell>
                      <TableCell><strong>Par</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {movements.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                          Aucun mouvement enregistré
                        </TableCell>
                      </TableRow>
                    ) : (
                      movements.map((m) => (
                        <TableRow key={m._id} hover>
                          <TableCell>
                            {new Date(m.createdAt).toLocaleDateString('fr-FR', {
                              day: '2-digit', month: '2-digit', year: 'numeric',
                              hour: '2-digit', minute: '2-digit',
                            })}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={m.type === 'entry' ? '📥 Entrée' : '📤 Sortie'}
                              color={m.type === 'entry' ? 'success' : 'error'}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            {m.product?.name || '—'}
                            {m.product?.sku && (
                              <Typography variant="caption" display="block" color="text.secondary">
                                {m.product.sku}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell align="right">
                            <strong>{m.type === 'entry' ? '+' : '-'}{m.quantity}</strong>
                          </TableCell>
                          <TableCell>
                            {m.stockBefore} → {m.stockAfter}
                          </TableCell>
                          <TableCell>{m.reason}</TableCell>
                          <TableCell>{m.user?.name || '—'}</TableCell>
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
                  rowsPerPageOptions={[10, 20, 50]}
                  labelRowsPerPage="Lignes par page :"
                  labelDisplayedRows={({ from, to, count }) => `${from}-${to} sur ${count}`}
                />
              </>
            )}
          </TableContainer>
        </>
      )}

      {/* --- Onglet 1 : Alertes stock bas --- */}
      {tab === 1 && (
        <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
          {loadingAlerts ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
          ) : (
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#fff3e0' }}>
                  <TableCell><strong>Produit</strong></TableCell>
                  <TableCell><strong>SKU</strong></TableCell>
                  <TableCell><strong>Catégorie</strong></TableCell>
                  <TableCell align="right"><strong>Stock actuel</strong></TableCell>
                  <TableCell align="right"><strong>Seuil alerte</strong></TableCell>
                  <TableCell><strong>Statut</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lowStockProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      ✅ Aucune alerte — Tous les produits sont en stock
                    </TableCell>
                  </TableRow>
                ) : (
                  lowStockProducts.map((p) => (
                    <TableRow key={p._id} hover sx={{ backgroundColor: p.quantity === 0 ? '#ffebee' : 'inherit' }}>
                      <TableCell><strong>{p.name}</strong></TableCell>
                      <TableCell><code>{p.sku}</code></TableCell>
                      <TableCell>{p.category?.name || '—'}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color={p.quantity === 0 ? 'error' : 'warning.main'}>
                          {p.quantity}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{p.lowStockThreshold}</TableCell>
                      <TableCell>
                        {p.quantity === 0 ? (
                          <Chip label="🚨 Rupture" color="error" size="small" />
                        ) : (
                          <Chip label="⚠️ Stock bas" color="warning" size="small" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </TableContainer>
      )}

      {/* --- Dialog Mouvement --- */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {movementType === 'entry' ? '📥 Entrée de stock' : '📤 Sortie de stock'}
        </DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={12}>
              <TextField
                fullWidth select label="Produit" required
                value={formData.productId}
                onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
              >
                <MenuItem value="">Sélectionner un produit</MenuItem>
                {products.map((p) => (
                  <MenuItem key={p._id} value={p._id}>
                    {p.name} — Stock: {p.quantity} ({p.sku})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={6}>
              <TextField
                fullWidth label="Quantité" type="number" required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Grid>
            <Grid size={6}>
              <TextField
                fullWidth label="Type" value={movementType === 'entry' ? 'Entrée' : 'Sortie'}
                disabled
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth label="Motif" required multiline rows={2}
                placeholder={movementType === 'entry' ? 'Ex: Réception commande fournisseur #123' : 'Ex: Vente client, Produit endommagé...'}
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Annuler</Button>
          <Button
            onClick={handleSave} variant="contained" disabled={saving}
            color={movementType === 'entry' ? 'success' : 'error'}
          >
            {saving ? <CircularProgress size={20} /> : 'Enregistrer'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Inventory;
