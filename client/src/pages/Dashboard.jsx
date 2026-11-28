// ===========================================
// pages/Dashboard.jsx — Tableau de bord principal
// ===========================================
// Affiche :
// - 4 cartes KPIs (produits, valeur du stock, alertes, commandes/revenus)
// - 2 graphiques Recharts (mouvements 7 jours + répartition par catégorie)
// - 2 tableaux rapides (alertes stock bas + mouvements récents)

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, Alert, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Button,
} from '@mui/material';
import {
  Inventory as InventoryIcon,
  Euro as EuroIcon,
  Warning as WarningIcon,
  ShoppingCart as ShoppingCartIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StatCard from '../components/dashboard/StatCard';

// Palette cohérente pour le graphique circulaire
const PIE_COLORS = ['#1976d2', '#2e7d32', '#ed6c02', '#9c27b0', '#0288d1', '#d32f2f'];

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState({
    productsByCategory: [],
    ordersByStatus: [],
    movementsTimeline: [],
  });
  const [lowStock, setLowStock] = useState([]);
  const [recentMovements, setRecentMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Charger toutes les données du dashboard en parallèle
  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsRes, chartsRes, lowStockRes, movementsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/charts'),
        api.get('/dashboard/low-stock'),
        api.get('/dashboard/recent-movements'),
      ]);

      setStats(statsRes.data.data);
      setCharts(chartsRes.data.data);
      setLowStock(lowStockRes.data.data);
      setRecentMovements(movementsRes.data.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement du dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) await fetchDashboardData();
    };
    load();
    return () => { active = false; };
  }, [fetchDashboardData]);

  const handleRefresh = () => {
    setLoading(true);
    fetchDashboardData();
  };

  if (loading && !stats) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* En-tête */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h4" fontWeight="bold">
            Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Bienvenue, {user?.name} ({user?.role})
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRefresh} disabled={loading}>
          Actualiser
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Cartes KPIs */}
      {stats && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard
              title="Produits en catalogue"
              value={stats.totalProducts}
              subtitle={`${stats.totalUnits} unités en stock`}
              icon={<InventoryIcon fontSize="large" />}
              color="#1976d2"
              onClick={() => navigate('/products')}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard
              title="Valeur du stock"
              value={`${stats.totalStockValue.toFixed(2)} €`}
              subtitle={`${stats.totalCategories} catégories`}
              icon={<EuroIcon fontSize="large" />}
              color="#2e7d32"
              onClick={() => navigate('/categories')}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard
              title="Alertes stock bas"
              value={stats.lowStockCount}
              subtitle={`${stats.outOfStockCount} produit(s) en rupture`}
              icon={<WarningIcon fontSize="large" />}
              color="#ed6c02"
              onClick={() => navigate('/inventory')}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard
              title="Revenus commandes"
              value={`${stats.totalRevenue.toFixed(2)} €`}
              subtitle={`${stats.totalOrders} commandes (${stats.pendingOrdersCount} en attente)`}
              icon={<ShoppingCartIcon fontSize="large" />}
              color="#9c27b0"
              onClick={() => navigate('/orders')}
            />
          </Grid>
        </Grid>
      )}

      {/* Graphiques Recharts */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {/* Graphique 1 : Entrées vs Sorties sur 7 jours */}
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: 2.5, borderRadius: 2, height: '100%' }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Mouvements de stock (7 derniers jours)
            </Typography>
            <Box sx={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={charts.movementsTimeline}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="entries" name="Entrées" fill="#2e7d32" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="exits" name="Sorties" fill="#d32f2f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Graphique 2 : Stock par catégorie */}
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: 2.5, borderRadius: 2, height: '100%' }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Stock par catégorie (unités)
            </Typography>
            {charts.productsByCategory.length === 0 ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 280 }}>
                <Typography color="text.secondary">Aucune donnée disponible</Typography>
              </Box>
            ) : (
              <Box sx={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={charts.productsByCategory}
                      dataKey="totalUnits"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {charts.productsByCategory.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => [`${val} unités`, 'Stock']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Tableaux récapitulatifs */}
      <Grid container spacing={2.5}>
        {/* Alertes stock bas */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5, borderRadius: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="h6" fontWeight="bold">
                ⚠️ Produits en stock critique
              </Typography>
              <Button size="small" onClick={() => navigate('/inventory')}>
                Voir inventaire
              </Button>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                    <TableCell><strong>Produit</strong></TableCell>
                    <TableCell align="right"><strong>Stock</strong></TableCell>
                    <TableCell align="right"><strong>Seuil</strong></TableCell>
                    <TableCell><strong>État</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lowStock.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                        ✅ Tous les stocks sont suffisants
                      </TableCell>
                    </TableRow>
                  ) : (
                    lowStock.map((p) => (
                      <TableRow key={p._id} hover>
                        <TableCell>
                          {p.name}
                          <Typography variant="caption" display="block" color="text.secondary">
                            {p.sku}
                          </Typography>
                        </TableCell>
                        <TableCell align="right"><strong>{p.quantity}</strong></TableCell>
                        <TableCell align="right">{p.lowStockThreshold}</TableCell>
                        <TableCell>
                          <Chip
                            label={p.quantity === 0 ? 'Rupture' : 'Stock bas'}
                            color={p.quantity === 0 ? 'error' : 'warning'}
                            size="small"
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Mouvements récents */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5, borderRadius: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="h6" fontWeight="bold">
                🔄 Mouvements récents
              </Typography>
              <Button size="small" onClick={() => navigate('/inventory')}>
                Historique complet
              </Button>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                    <TableCell><strong>Produit</strong></TableCell>
                    <TableCell><strong>Type</strong></TableCell>
                    <TableCell align="right"><strong>Qté</strong></TableCell>
                    <TableCell><strong>Motif</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentMovements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                        Aucun mouvement récent
                      </TableCell>
                    </TableRow>
                  ) : (
                    recentMovements.map((m) => (
                      <TableRow key={m._id} hover>
                        <TableCell>{m.product?.name || '—'}</TableCell>
                        <TableCell>
                          <Chip
                            label={m.type === 'entry' ? 'Entrée' : 'Sortie'}
                            color={m.type === 'entry' ? 'success' : 'error'}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell align="right">
                          <strong>{m.type === 'entry' ? '+' : '-'}{m.quantity}</strong>
                        </TableCell>
                        <TableCell>{m.reason}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
