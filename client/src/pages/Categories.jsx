// ===========================================
// pages/Categories.jsx — Gestion des catégories
// ===========================================
import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Paper,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, CircularProgress, Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Categories = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // État
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog (formulaire modal)
  const [openDialog, setOpenDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Dialog de confirmation de suppression
  const [deleteDialog, setDeleteDialog] = useState({ open: false, category: null });

  // --- Charger les catégories ---
  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/categories');
      setCategories(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // --- Ouvrir le dialog pour ajouter/modifier ---
  const handleOpenDialog = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setFormData({ name: category.name, description: category.description || '' });
    } else {
      setEditingCategory(null);
      setFormData({ name: '', description: '' });
    }
    setFormError('');
    setOpenDialog(true);
  };

  // --- Sauvegarder (créer ou modifier) ---
  const handleSave = async () => {
    if (!formData.name.trim()) {
      setFormError('Le nom est obligatoire');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editingCategory) {
        await api.put(`/categories/${editingCategory._id}`, formData);
        setSuccess('Catégorie modifiée avec succès');
      } else {
        await api.post('/categories', formData);
        setSuccess('Catégorie créée avec succès');
      }
      setOpenDialog(false);
      fetchCategories();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  // --- Supprimer ---
  const handleDelete = async () => {
    try {
      await api.delete(`/categories/${deleteDialog.category._id}`);
      setSuccess('Catégorie supprimée avec succès');
      setDeleteDialog({ open: false, category: null });
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la suppression');
      setDeleteDialog({ open: false, category: null });
    }
  };

  // Effacer les messages après 3 secondes
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => { setSuccess(''); setError(''); }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* En-tête */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">Catégories</Typography>
        {isAdmin && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
            Nouvelle catégorie
          </Button>
        )}
      </Box>

      {/* Messages */}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {/* Tableau */}
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
              <TableCell><strong>Nom</strong></TableCell>
              <TableCell><strong>Description</strong></TableCell>
              <TableCell><strong>Date de création</strong></TableCell>
              {isAdmin && <TableCell align="right"><strong>Actions</strong></TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 4 : 3} align="center" sx={{ py: 4 }}>
                  Aucune catégorie trouvée
                </TableCell>
              </TableRow>
            ) : (
              categories.map((cat) => (
                <TableRow key={cat._id} hover>
                  <TableCell>{cat.name}</TableCell>
                  <TableCell>{cat.description || '—'}</TableCell>
                  <TableCell>{new Date(cat.createdAt).toLocaleDateString('fr-FR')}</TableCell>
                  {isAdmin && (
                    <TableCell align="right">
                      <Tooltip title="Modifier">
                        <IconButton color="primary" onClick={() => handleOpenDialog(cat)}>
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Supprimer">
                        <IconButton color="error" onClick={() => setDeleteDialog({ open: true, category: cat })}>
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
      </TableContainer>

      {/* Dialog Ajout/Modification */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingCategory ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
          <TextField
            fullWidth label="Nom" value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            fullWidth label="Description" value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            multiline rows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Annuler</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>
            {saving ? <CircularProgress size={20} /> : (editingCategory ? 'Modifier' : 'Créer')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de confirmation de suppression */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, category: null })}>
        <DialogTitle>Confirmer la suppression</DialogTitle>
        <DialogContent>
          Voulez-vous vraiment supprimer la catégorie <strong>{deleteDialog.category?.name}</strong> ?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, category: null })}>Annuler</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Supprimer</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Categories;
