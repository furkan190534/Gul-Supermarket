import React, { useState, useEffect, Suspense } from 'react';
import { collection, onSnapshot, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Product, Bundle, Banner } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';
import ProductCard from '../components/ProductCard';
import BannerCarousel from '../components/BannerCarousel';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Package, Clock, TrendingUp, Search, Filter, Beef, Milk, Carrot, Croissant, MoreHorizontal, Phone, MapPin, ScanBarcode } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import BarcodeScanner from '../components/BarcodeScanner';

const HomePage = () => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    // Fetch all products once and filter locally for better performance
    const qProducts = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const qBundles = query(collection(db, 'bundles'), limit(4));
    const qBanners = query(collection(db, 'banners'), where('active', '==', true));

    const unsubProducts = onSnapshot(qProducts, (snap) => {
      const prods = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setAllProducts(prods);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'products');
      setLoading(false);
    });

    const unsubBundles = onSnapshot(qBundles, (snap) => {
      setBundles(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Bundle)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'bundles');
    });

    const unsubBanners = onSnapshot(qBanners, (snap) => {
      setBanners(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Banner)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'banners');
    });

    return () => {
      unsubProducts();
      unsubBundles();
      unsubBanners();
    };
  }, []);

  useEffect(() => {
    let filtered = allProducts;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.category === selectedCategory);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p => 
        p.name.tr.toLowerCase().includes(query) ||
        p.name.de.toLowerCase().includes(query) ||
        p.name.en.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    }

    setFilteredProducts(filtered);
  }, [searchQuery, selectedCategory, allProducts]);

  const handleBarcodeScan = (barcode: string) => {
    setSearchQuery(barcode);
    setIsScannerOpen(false);
    
    // Check if product exists with this barcode
    const foundProduct = allProducts.find(p => p.barcode === barcode);
    if (foundProduct) {
      // We could navigate to detail or just let the filter show it
      // For now, the filter will show it because we set the searchQuery
    }
  };

  const categories = [
    { id: 'all', icon: <Filter size={16} /> },
    { id: 'bakery', icon: <Croissant size={16} /> },
    { id: 'meat', icon: <Beef size={16} /> },
    { id: 'dairy', icon: <Milk size={16} /> },
    { id: 'fruitVeg', icon: <Carrot size={16} /> },
    { id: 'other', icon: <MoreHorizontal size={16} /> }
  ];

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div></div>;

  const todayProducts = allProducts.filter(p => p.isToday).slice(0, 6);
  const newArrivals = allProducts.filter(p => p.isNew).slice(0, 6);
  const topSelling = [...allProducts].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0)).slice(0, 6);

  const isFiltering = searchQuery !== '' || selectedCategory !== 'all';

  const popularSearches = language === 'tr' 
    ? ['Ekmek', 'Süt', 'Yumurta', 'Domates', 'Peynir']
    : language === 'de'
    ? ['Brot', 'Milch', 'Eier', 'Tomaten', 'Käse']
    : ['Bread', 'Milk', 'Eggs', 'Tomato', 'Cheese'];

  return (
    <div className="flex flex-col gap-8 pb-12">
      {isScannerOpen && (
        <BarcodeScanner 
          onScan={handleBarcodeScan} 
          onClose={() => setIsScannerOpen(false)} 
        />
      )}
      {/* Search Bar */}
      <div className="relative sticky top-0 z-10 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md py-2">
        <div className="relative flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text"
              placeholder={t.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
              className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-green-600 transition-all font-bold text-sm dark:text-white"
            />
          </div>
          <button 
            onClick={() => setIsScannerOpen(true)}
            className="bg-green-600 text-white p-4 rounded-2xl shadow-lg shadow-green-600/20 active:scale-95 transition-transform"
          >
            <ScanBarcode size={20} />
          </button>
        </div>
        
        {/* Popular Searches Dropdown */}
        <AnimatePresence>
          {isSearchFocused && !searchQuery && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full left-0 right-0 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl mt-2 p-4 shadow-xl z-20"
            >
              <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">
                {t.popularSearches}
              </h4>
              <div className="flex flex-wrap gap-2">
                {popularSearches.map(s => (
                  <button 
                    key={s}
                    onClick={() => setSearchQuery(s)}
                    className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-full text-xs font-bold transition-colors dark:text-gray-300"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!isFiltering && banners.length > 0 && (
        <BannerCarousel banners={banners} />
      )}

      {/* Categories */}
      <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-full whitespace-nowrap transition-all font-black uppercase tracking-widest text-[10px] border ${
              selectedCategory === cat.id 
                ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white shadow-lg shadow-black/20' 
                : 'bg-white dark:bg-gray-900 text-gray-400 border-gray-100 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            {cat.icon}
            {(t.categories as any)[cat.id]}
          </button>
        ))}
      </div>

      {isFiltering ? (
        <section className="flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
            <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">
              {filteredProducts.length} {t.products}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {filteredProducts.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
          {filteredProducts.length === 0 && (
            <div className="text-center py-20 text-gray-400 dark:text-gray-600 font-bold uppercase tracking-widest text-xs">
              No products found
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Today's Products */}
          {todayProducts.length > 0 && (
            <section className="flex flex-col gap-6">
              <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-4">
                <Clock size={20} className="text-green-600 dark:text-green-500" />
                <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.todaysProducts}</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {todayProducts.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          )}

          {/* Bundles */}
          {bundles.length > 0 && (
            <section className="flex flex-col gap-6">
              <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-4">
                <Package size={20} className="text-blue-500 dark:text-blue-400" />
                <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.bundles}</h2>
              </div>
              <div className="flex flex-col gap-4">
                {bundles.map(b => (
                  <motion.div 
                    key={b.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-6 flex justify-between items-center border border-gray-100 dark:border-gray-800"
                  >
                    <div className="flex flex-col gap-1">
                      <h3 className="font-black text-lg dark:text-white">{b.name[language]}</h3>
                      <span className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest">{b.productIds.length} items</span>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xl font-black text-green-600 dark:text-green-500">{b.price.toFixed(2)} €</span>
                      <button className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black text-[10px] font-black uppercase rounded-full">
                        {t.addToCart}
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>
          )}

          {/* Top Selling */}
          {topSelling.length > 0 && (
            <section className="flex flex-col gap-6">
              <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-4">
                <TrendingUp size={20} className="text-red-500 dark:text-red-400" />
                <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.topSelling}</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {topSelling.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          )}

          {/* New Arrivals */}
          {newArrivals.length > 0 && (
            <section className="flex flex-col gap-6">
              <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-4">
                <Sparkles size={20} className="text-amber-500 dark:text-amber-400" />
                <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.newArrivals}</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {newArrivals.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          )}

          {/* All Products */}
          <section className="flex flex-col gap-6">
            <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-4">
              <Filter size={20} className="text-gray-400 dark:text-gray-600" />
              <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.allProducts}</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {allProducts.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>

          {/* Store Info Footer */}
          <section className="mt-12 bg-gray-50 dark:bg-gray-900/50 rounded-[2.5rem] p-8 border border-gray-100 dark:border-gray-800 flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-green-600 dark:text-green-500">
                {t.openingHours}
              </h3>
              <div className="grid grid-cols-1 gap-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold dark:text-gray-300">{t.mondayFriday}</span>
                  <span className="text-xs font-black dark:text-white">08:00 - 19:00</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold dark:text-gray-300">{t.saturday}</span>
                  <span className="text-xs font-black dark:text-white">08:00 - 18:00</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold dark:text-gray-300">{t.sundayAndHolidays}</span>
                  <span className="text-xs font-black dark:text-white">10:00 - 12:00</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 pt-8 border-t border-gray-200 dark:border-gray-800">
              <h3 className="text-sm font-black uppercase tracking-widest text-green-600 dark:text-green-500">
                {t.contact}
              </h3>
              <div className="flex flex-col gap-4">
                <a href="tel:0552241491" className="flex items-center gap-4 group">
                  <div className="w-10 h-10 bg-white dark:bg-gray-800 rounded-xl flex items-center justify-center shadow-sm border border-gray-100 dark:border-gray-700 group-hover:scale-110 transition-transform">
                    <Phone size={18} className="text-green-600" />
                  </div>
                  <span className="text-sm font-black dark:text-white">05522 414 91</span>
                </a>
                <a href="https://maps.google.com/?q=Stiegstrasse 65 / 6830 Rankweil" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 group">
                  <div className="w-10 h-10 bg-white dark:bg-gray-800 rounded-xl flex items-center justify-center shadow-sm border border-gray-100 dark:border-gray-700 group-hover:scale-110 transition-transform">
                    <MapPin size={18} className="text-red-500" />
                  </div>
                  <span className="text-sm font-black dark:text-white leading-tight">Stiegstrasse 65 / 6830 Rankweil</span>
                </a>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default HomePage;
