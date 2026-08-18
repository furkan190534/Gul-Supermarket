import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';
import { Product, Review } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../i18n';
import { ChevronLeft, Star, ShoppingCart, Plus, Minus, Send, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ProductDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { addToCart, removeFromCart, cart } = useCart();
  const { user } = useAuth();
  const t = useTranslation(language);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchProduct = async () => {
      try {
        const docRef = doc(db, 'products', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProduct({ id: docSnap.id, ...docSnap.data() } as Product);
        }
      } catch (error) {
        console.error('Error fetching product:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const cartItem = cart.find(item => item.id === product?.id);
  const quantity = cartItem?.quantity || 0;
  const isOutOfStock = product ? product.stock <= 0 : true;

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product || !reviewComment) return;

    setIsSubmittingReview(true);
    try {
      const newReview: Review = {
        id: Date.now().toString(),
        userName: user.displayName || 'User',
        rating: reviewRating,
        comment: reviewComment,
        createdAt: new Date().toISOString()
      };

      const productRef = doc(db, 'products', product.id);
      await updateDoc(productRef, {
        reviews: arrayUnion(newReview)
      });

      setProduct(prev => prev ? {
        ...prev,
        reviews: [...(prev.reviews || []), newReview]
      } : null);
      setReviewComment('');
      setReviewRating(5);
    } catch (error) {
      console.error('Error adding review:', error);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div></div>;
  if (!product) return <div className="text-center py-20 dark:text-white">Product not found</div>;

  const averageRating = product.reviews?.length 
    ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length 
    : 0;

  return (
    <div className="flex flex-col gap-8 pb-32">
      <div className="flex items-center gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.productDetails}</h2>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-1/2 aspect-square rounded-[2rem] overflow-hidden bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
          <img 
            src={product.imageUrl} 
            alt={product.name[language]} 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="w-full md:w-1/2 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <h1 className="text-3xl font-black tracking-tighter dark:text-white">{product.name[language]}</h1>
              <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-900/20 px-3 py-1 rounded-full">
                <Star size={16} className="fill-amber-400 text-amber-400" />
                <span className="text-sm font-black dark:text-amber-400">{averageRating.toFixed(1)}</span>
              </div>
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{product.category}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-4xl font-black text-green-600 dark:text-green-500">{product.price.toFixed(2)} €</span>
            <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${isOutOfStock ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
              {isOutOfStock ? t.outOfStock : `${t.stock}: ${product.stock}`}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">{t.description}</h3>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
              {product.description?.[language] || (language === 'tr' ? 'Bu ürün için henüz bir açıklama girilmemiş.' : language === 'de' ? 'Für dieses Produkt wurde noch keine Beschreibung eingegeben.' : 'No description available for this product.')}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800">
            {quantity > 0 ? (
              <div className="flex items-center justify-between w-full">
                <button 
                  onClick={() => removeFromCart(product.id)}
                  className="w-12 h-12 flex items-center justify-center bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-gray-400 hover:text-red-500 transition-colors"
                >
                  <Minus size={20} />
                </button>
                <span className="text-xl font-black dark:text-white">{quantity}</span>
                <button 
                  onClick={() => !isOutOfStock && quantity < product.stock && addToCart(product)}
                  disabled={isOutOfStock || quantity >= product.stock}
                  className={`w-12 h-12 flex items-center justify-center rounded-2xl shadow-sm text-white transition-colors ${isOutOfStock || quantity >= product.stock ? 'bg-gray-300' : 'bg-green-600 hover:bg-green-700'}`}
                >
                  <Plus size={20} />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => !isOutOfStock && addToCart(product)}
                disabled={isOutOfStock}
                className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all active:scale-95 ${isOutOfStock ? 'bg-gray-300 text-gray-500' : 'bg-black dark:bg-white text-white dark:text-black hover:bg-green-600 dark:hover:bg-green-500'}`}
              >
                <ShoppingCart size={20} />
                {isOutOfStock ? t.outOfStock : t.addToCart}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="flex flex-col gap-8 mt-8">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
          <h3 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.reviews}</h3>
          <span className="bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full text-[10px] font-black dark:text-gray-400">
            {product.reviews?.length || 0}
          </span>
        </div>

        {/* Add Review Form */}
        {user ? (
          <form onSubmit={handleAddReview} className="bg-gray-50 dark:bg-gray-900/50 p-8 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex flex-col gap-6">
            <h4 className="text-sm font-black uppercase tracking-widest text-gray-400">{t.addReview}</h4>
            
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.rating}</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="transition-transform active:scale-125"
                  >
                    <Star 
                      size={24} 
                      className={star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-gray-200 dark:text-gray-700'} 
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.comment}</label>
              <textarea
                value={reviewComment}
                onChange={e => setReviewComment(e.target.value)}
                className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold text-sm min-h-[100px] dark:text-white"
                placeholder={language === 'tr' ? 'Ürün hakkındaki düşünceleriniz...' : 'Your thoughts about the product...'}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingReview || !reviewComment}
              className="bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-green-600 dark:hover:bg-green-500 transition-all active:scale-95 disabled:opacity-50"
            >
              {isSubmittingReview ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white dark:border-black"></div> : <><Send size={20} /> {t.addReview}</>}
            </button>
          </form>
        ) : (
          <div className="bg-amber-50 dark:bg-amber-900/20 p-6 rounded-2xl border border-amber-100 dark:border-amber-900/50 flex items-center gap-3 text-amber-600 dark:text-amber-400 text-xs font-bold">
            <AlertCircle size={18} />
            <span>{language === 'tr' ? 'Yorum yapmak için giriş yapmalısınız.' : 'You must log in to add a review.'}</span>
          </div>
        )}

        {/* Reviews List */}
        <div className="flex flex-col gap-4">
          {product.reviews && product.reviews.length > 0 ? (
            product.reviews.map(review => (
              <motion.div 
                key={review.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-2xl flex flex-col gap-3"
              >
                <div className="flex justify-between items-start">
                  <div className="flex flex-col">
                    <span className="font-black text-sm dark:text-white">{review.userName}</span>
                    <span className="text-[10px] text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star 
                        key={star} 
                        size={12} 
                        className={star <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-100 dark:text-gray-800'} 
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{review.comment}</p>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-10 text-gray-400 font-bold uppercase tracking-widest text-xs">
              {language === 'tr' ? 'Henüz yorum yapılmamış.' : 'No reviews yet.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
