import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Settings, LayoutDashboard, Package, LogIn, Heart } from 'lucide-react';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { CartProvider, useCart } from './contexts/CartContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useTranslation } from './i18n';
import { Sun, Moon, User as UserIcon } from 'lucide-react';

// Pages
import HomePage from './pages/HomePage';
import CartPage from './pages/CartPage';
import FavoritesPage from './pages/FavoritesPage';
import ProfilePage from './pages/ProfilePage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminProducts from './pages/AdminProducts';
import AdminBundles from './pages/AdminBundles';
import AdminOrders from './pages/AdminOrders';
import AdminNotifications from './pages/AdminNotifications';
import AdminBanners from './pages/AdminBanners';

const Navigation = () => {
  const { language, setLanguage } = useLanguage();
  const t = useTranslation(language);
  const { cart } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');

  if (isAdminPath) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 px-6 py-3 flex justify-between items-center z-50 transition-colors">
      <Link to="/" className="flex flex-col items-center gap-1">
        <Home size={24} className={location.pathname === '/' ? 'text-green-600' : 'text-gray-400'} />
        <span className="text-[10px] uppercase tracking-widest dark:text-gray-400">{t.home}</span>
      </Link>

      <Link to="/favorites" className="flex flex-col items-center gap-1">
        <Heart size={24} className={location.pathname === '/favorites' ? 'text-red-500' : 'text-gray-400'} />
        <span className="text-[10px] uppercase tracking-widest dark:text-gray-400">{t.favorites}</span>
      </Link>

      <Link to="/tracking" className="flex flex-col items-center gap-1">
        <Package size={24} className={location.pathname === '/tracking' ? 'text-green-600' : 'text-gray-400'} />
        <span className="text-[10px] uppercase tracking-widest dark:text-gray-400">{t.tracking}</span>
      </Link>
      
      <Link to="/cart" className="flex flex-col items-center gap-1 relative">
        <ShoppingCart size={24} className={location.pathname === '/cart' ? 'text-green-600' : 'text-gray-400'} />
        {cart.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[8px] w-4 h-4 rounded-full flex items-center justify-center">
            {cart.reduce((s, i) => s + i.quantity, 0)}
          </span>
        )}
        <span className="text-[10px] uppercase tracking-widest dark:text-gray-400">{t.cart}</span>
      </Link>

      <Link to="/profile" className="flex flex-col items-center gap-1">
        {user?.photoURL ? (
          <img src={user.photoURL} alt="" className={`w-6 h-6 rounded-full border ${location.pathname === '/profile' ? 'border-green-600' : 'border-transparent opacity-50'}`} referrerPolicy="no-referrer" />
        ) : (
          <UserIcon size={24} className={location.pathname === '/profile' ? 'text-green-600' : 'text-gray-400'} />
        )}
        <span className="text-[10px] uppercase tracking-widest dark:text-gray-400">{t.profile}</span>
      </Link>
    </nav>
  );
};

// Components
import NotificationHandler from './components/NotificationHandler';
import WhatsAppButton from './components/WhatsAppButton';

const ClientLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');

  return (
    <>
      {children}
      {!isAdminPath && <WhatsAppButton />}
    </>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <CartProvider>
          <FavoritesProvider>
            <ThemeProvider>
              <BrowserRouter>
                <NotificationHandler />
                <AppContent />
              </BrowserRouter>
            </ThemeProvider>
          </FavoritesProvider>
        </CartProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

import ProductDetailPage from './pages/ProductDetailPage';

import { Navigate } from 'react-router-dom';

const ProtectedAdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAdmin, loading } = useAuth();
  
  if (loading) return null;
  if (!isAdmin) return <Navigate to="/" replace />;
  
  return <>{children}</>;
};

const AppContent = () => {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const { isAdmin } = useAuth();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');
  
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 pb-24 font-sans text-gray-900 dark:text-gray-100 transition-colors duration-300">
      <ClientLayout>
        <header className="px-6 py-8 flex justify-between items-center">
          <Link to="/" className="text-2xl font-black tracking-tighter">
            GUL <span className="text-green-600">SUPERMARKET</span>
          </Link>
          <div className="flex items-center gap-4">
            {isAdmin && (
              <Link to="/admin/dashboard" className="bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1">
                <LayoutDashboard size={12} />
                Admin
              </Link>
            )}
            <div className="flex gap-1 mr-2">
              {(['tr', 'de', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`text-[8px] font-black uppercase w-5 h-5 rounded-full flex items-center justify-center border ${
                    language === lang ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white' : 'text-gray-300 border-gray-100 dark:border-gray-800'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <button 
              onClick={toggleTheme}
              className="p-2 text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
          </div>
        </header>

        <main className="px-6">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/tracking" element={<OrderTrackingPage />} />
            <Route path="/product/:id" element={<ProductDetailPage />} />
            
            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={<ProtectedAdminRoute><AdminDashboard /></ProtectedAdminRoute>} />
            <Route path="/admin/products" element={<ProtectedAdminRoute><AdminProducts /></ProtectedAdminRoute>} />
            <Route path="/admin/bundles" element={<ProtectedAdminRoute><AdminBundles /></ProtectedAdminRoute>} />
            <Route path="/admin/orders" element={<ProtectedAdminRoute><AdminOrders /></ProtectedAdminRoute>} />
            <Route path="/admin/notifications" element={<ProtectedAdminRoute><AdminNotifications /></ProtectedAdminRoute>} />
            <Route path="/admin/banners" element={<ProtectedAdminRoute><AdminBanners /></ProtectedAdminRoute>} />
            
            {/* Fallback */}
            <Route path="/admin" element={<Navigate to={isAdmin ? "/admin/dashboard" : "/"} replace />} />
          </Routes>
        </main>

        <Navigation />
      </ClientLayout>
    </div>
  );
};
