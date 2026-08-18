import React from 'react';
import { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { useTranslation } from '../i18n';
import { Plus, Minus, Star, Heart } from 'lucide-react';
import { motion } from 'motion/react';

import { Link } from 'react-router-dom';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { language } = useLanguage();
  const { addToCart, removeFromCart, cart } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();
  const t = useTranslation(language);
  
  const cartItem = cart.find(item => item.id === product.id);
  const quantity = cartItem?.quantity || 0;
  const isOutOfStock = product.stock <= 0;
  const favorite = isFavorite(product.id);

  const averageRating = product.reviews?.length 
    ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length 
    : 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`group relative bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 flex flex-col gap-3 hover:shadow-xl hover:shadow-gray-100 dark:hover:shadow-black transition-all duration-300 ${isOutOfStock ? 'opacity-60' : ''}`}
    >
      <Link to={`/product/${product.id}`} className="aspect-square w-full overflow-hidden rounded-xl bg-gray-50 dark:bg-gray-800 relative">
        <img 
          src={product.imageUrl || undefined} 
          alt={product.name[language]} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="text-white text-[10px] font-black uppercase tracking-widest bg-red-600 px-3 py-1 rounded-full">
              {t.outOfStock}
            </span>
          </div>
        )}
        {averageRating > 0 && (
          <div className="absolute top-2 right-2 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm border border-gray-100 dark:border-gray-800">
            <Star size={10} className="fill-amber-400 text-amber-400" />
            <span className="text-[10px] font-black dark:text-white">{averageRating.toFixed(1)}</span>
          </div>
        )}
      </Link>
      <button 
        onClick={(e) => {
          e.preventDefault();
          toggleFavorite(product.id);
        }}
        className={`absolute top-6 left-6 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all z-10 ${
          favorite ? 'bg-red-500 text-white' : 'bg-white/80 dark:bg-gray-900/80 text-gray-400 hover:text-red-500'
        }`}
      >
        <Heart size={16} className={favorite ? 'fill-current' : ''} />
      </button>
      
      <div className="flex flex-col gap-1">
        <Link to={`/product/${product.id}`}>
          <h3 className="font-bold text-sm leading-tight line-clamp-2 min-h-[2.5rem] dark:text-gray-100 hover:text-green-600 transition-colors">
            {product.name[language]}
          </h3>
        </Link>
        
        {/* Reviews Preview */}
        {product.reviews && product.reviews.length > 0 && (
          <div className="flex flex-col gap-1 mt-1 border-t border-gray-50 dark:border-gray-800 pt-2">
            <div className="flex items-center gap-1">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star 
                    key={s} 
                    size={8} 
                    className={s <= Math.round(averageRating) ? 'fill-amber-400 text-amber-400' : 'text-gray-200 dark:text-gray-700'} 
                  />
                ))}
              </div>
              <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">
                ({product.reviews.length})
              </span>
            </div>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 italic line-clamp-1">
              "{product.reviews[0].comment}"
            </p>
          </div>
        )}

        <div className="flex justify-between items-end mt-1">
          <span className="text-lg font-black text-green-600 dark:text-green-500">
            {product.price.toFixed(2)} €
          </span>
          
          <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 rounded-full p-1">
            {quantity > 0 ? (
              <>
                <button 
                  onClick={() => removeFromCart(product.id)}
                  className="w-8 h-8 flex items-center justify-center bg-white dark:bg-gray-700 rounded-full shadow-sm text-gray-400 hover:text-red-500 transition-colors"
                >
                  <Minus size={16} />
                </button>
                <span className="text-xs font-bold w-4 text-center dark:text-white">{quantity}</span>
                <button 
                  onClick={() => !isOutOfStock && quantity < product.stock && addToCart(product)}
                  disabled={isOutOfStock || quantity >= product.stock}
                  className={`w-8 h-8 flex items-center justify-center rounded-full shadow-sm text-white transition-colors ${isOutOfStock || quantity >= product.stock ? 'bg-gray-300 dark:bg-gray-700' : 'bg-green-600 hover:bg-green-700'}`}
                >
                  <Plus size={16} />
                </button>
              </>
            ) : (
              <button 
                onClick={() => !isOutOfStock && addToCart(product)}
                disabled={isOutOfStock}
                className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-full transition-colors ${isOutOfStock ? 'bg-gray-300 dark:bg-gray-700 text-gray-500' : 'bg-black dark:bg-white text-white dark:text-black hover:bg-green-600 dark:hover:bg-green-500'}`}
              >
                {isOutOfStock ? t.outOfStock : t.addToCart}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
