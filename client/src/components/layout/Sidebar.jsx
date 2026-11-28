// ===========================================
// components/layout/Sidebar.jsx — Menu de navigation latéral
// ===========================================
// La sidebar affiche les liens de navigation de l'application.
// Sur mobile, elle se replie et s'ouvre avec le bouton hamburger.
// Sur desktop, elle est toujours visible.

import { useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Divider,
  Box,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Inventory as InventoryIcon,
  Category as CategoryIcon,
  SwapVert as SwapVertIcon,
  ShoppingCart as ShoppingCartIcon,
} from '@mui/icons-material';

// Définir les éléments du menu
// On centralise ici pour pouvoir facilement ajouter/modifier des pages
const menuItems = [
  { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
  { text: 'Produits', icon: <InventoryIcon />, path: '/products' },
  { text: 'Catégories', icon: <CategoryIcon />, path: '/categories' },
  { text: 'Inventaire', icon: <SwapVertIcon />, path: '/inventory' },
  { text: 'Commandes', icon: <ShoppingCartIcon />, path: '/orders' },
];

const Sidebar = ({ drawerWidth, mobileOpen, onDrawerToggle }) => {
  const location = useLocation();   // Pour savoir sur quelle page on est
  const navigate = useNavigate();   // Pour naviguer vers une autre page

  // Le contenu de la sidebar (réutilisé pour mobile et desktop)
  const drawerContent = (
    <Box>
      {/* En-tête de la sidebar */}
      <Toolbar>
        <Typography variant="h6" fontWeight="bold" color="primary">
          📦 Stockify
        </Typography>
      </Toolbar>
      <Divider />

      {/* Liste des liens de navigation */}
      <List>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              onClick={() => {
                navigate(item.path);
                // Fermer la sidebar mobile après un clic
                if (mobileOpen) onDrawerToggle();
              }}
              // Mettre en surbrillance le lien actif
              selected={location.pathname === item.path}
              sx={{
                mx: 1,
                borderRadius: 2,
                '&.Mui-selected': {
                  backgroundColor: 'primary.main',
                  color: 'white',
                  '&:hover': { backgroundColor: 'primary.dark' },
                  '& .MuiListItemIcon-root': { color: 'white' },
                },
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box
      component="nav"
      sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
    >
      {/* Sidebar mobile (s'ouvre et se ferme) */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onDrawerToggle}
        ModalProps={{ keepMounted: true }} // Meilleure performance sur mobile
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
          },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Sidebar desktop (toujours visible) */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
          },
        }}
        open
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
};

export default Sidebar;
