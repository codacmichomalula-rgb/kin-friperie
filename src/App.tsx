import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import CataloguePage from './pages/CataloguePage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import CompleteProfilePage from './pages/CompleteProfilePage';
import ProfilePage from './pages/ProfilePage';
import OrdersPage from './pages/OrdersPage';
import FavoritesPage from './pages/FavoritesPage';
import AddressesPage from './pages/AddressesPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';
import AboutPage from './pages/AboutPage';
import MessagesPage from './pages/MessagesPage';
import RulesPage from './pages/RulesPage';
import NotFoundPage from './pages/NotFoundPage';
import SupplierLayout from './components/SupplierLayout';
import SupplierDashboardPage from './pages/fournisseur/SupplierDashboardPage';
import SupplierProductsPage from './pages/fournisseur/SupplierProductsPage';
import SupplierProductFormPage from './pages/fournisseur/SupplierProductFormPage';
import SupplierCategoriesPage from './pages/fournisseur/SupplierCategoriesPage';
import SupplierOrdersPage from './pages/fournisseur/SupplierOrdersPage';
import SupplierCommunesPage from './pages/fournisseur/SupplierCommunesPage';
import SupplierOffersPage from './pages/fournisseur/SupplierOffersPage';
import SupplierDiscussionsPage from './pages/fournisseur/SupplierDiscussionsPage';
import SupplierStatsPage from './pages/fournisseur/SupplierStatsPage';
import SupplierMediasPage from './pages/fournisseur/SupplierMediasPage';
import SupplierNotificationsPage from './pages/fournisseur/SupplierNotificationsPage';
import SupplierProfilePage from './pages/fournisseur/SupplierProfilePage';
import SupplierSettingsPage from './pages/fournisseur/SupplierSettingsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/completer" element={<CompleteProfilePage />} />

      <Route path="/fournisseur" element={<SupplierLayout />}>
        <Route index element={<Navigate to="/fournisseur/dashboard" replace />} />
        <Route path="dashboard" element={<SupplierDashboardPage />} />
        <Route path="produits" element={<SupplierProductsPage />} />
        <Route path="produits/ajouter" element={<SupplierProductFormPage />} />
        <Route path="produits/:id" element={<SupplierProductFormPage />} />
        <Route path="categories" element={<SupplierCategoriesPage />} />
        <Route path="commandes" element={<SupplierOrdersPage />} />
        <Route path="communes" element={<SupplierCommunesPage />} />
        <Route path="offres" element={<SupplierOffersPage />} />
        <Route path="discussions" element={<SupplierDiscussionsPage />} />
        <Route path="statistiques" element={<SupplierStatsPage />} />
        <Route path="medias" element={<SupplierMediasPage />} />
        <Route path="notifications" element={<SupplierNotificationsPage />} />
        <Route path="profil" element={<SupplierProfilePage />} />
        <Route path="parametres" element={<SupplierSettingsPage />} />
      </Route>

      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="/catalogue" element={<CataloguePage />} />
        <Route path="/produit/:id" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/panier" element={<Navigate to="/cart" replace />} />
        <Route path="/a-propos" element={<AboutPage />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/commandes"
          element={
            <ProtectedRoute>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/favoris"
          element={
            <ProtectedRoute>
              <FavoritesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/adresses"
          element={
            <ProtectedRoute>
              <AddressesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route path="/regles" element={<RulesPage />} />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/parametres"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
