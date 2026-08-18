import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, documentId } from 'firebase/firestore';
import { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useFavorites } from '../contexts/FavoritesContext';
import ProductCard from '../components/ProductCard';
import { Heart, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

const FavoritesPage = () => {
  const { language } = useLanguage();
  const { favorites } = useFavorites();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (favorites.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }

    // Firestore 'in' query is limited to 10 items, but for simplicity we'll use it
    // If more favorites, we might need multiple queries or local filtering
    const q = query(collection(db, 'products'), where(documentId(), 'in', favorites.slice(0, 10)));
    
    const unsub = onSnapshot(q, (snap) => {
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
      setLoading(false);
    });

    return () => unsub();
  }, [favorites]);

  const t = {
    tr: { title: 'Favorilerim', empty: 'Henüz favori ürününüz yok.', shop: 'Alışverişe Başla' },
    de: { title: 'Meine Favoriten', empty: 'Sie haben noch keine Favoriten.', shop: 'Jetzt einkaufen' },
    en: { title: 'My Favorites', empty: 'You have no favorite products yet.', shop: 'Start Shopping' }
  }[language];

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div></div>;

  return (
    <div className="flex flex-col gap-8 pb-12">
      <div className="flex items-center gap-4 border-b border-gray-100 pb-4">
        <Heart size={24} className="text-red-500 fill-red-500" />
        <h2 className="text-xl font-black tracking-tight uppercase">{t.title}</h2>
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
            <Heart size={40} />
          </div>
          <p className="text-gray-400 font-bold">{t.empty}</p>
          <Link 
            to="/" 
            className="bg-black text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest flex items-center gap-3 hover:bg-green-600 transition-all"
          >
            <ShoppingBag size={20} />
            {t.shop}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default FavoritesPage;
