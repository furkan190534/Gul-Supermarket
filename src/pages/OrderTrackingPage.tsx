import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';
import { Search, Package, CheckCircle, Clock, Truck, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const OrderTrackingPage = () => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [orderId, setOrderId] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) return;

    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const docRef = doc(db, 'orders', orderId.trim());
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setOrder({ id: docSnap.id, ...docSnap.data() } as Order);
      } else {
        setError(t.orderNotFound);
      }
    } catch (err) {
      setError('An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="text-amber-500" />;
      case 'preparing': return <Package className="text-blue-500" />;
      case 'on-the-way': return <Truck className="text-purple-500" />;
      case 'completed': return <CheckCircle className="text-green-500" />;
      default: return <AlertCircle className="text-gray-400" />;
    }
  };

  const getStatusText = (status: string) => {
    const texts: any = {
      pending: t.pending,
      preparing: t.preparing,
      'on-the-way': t.onTheWay,
      completed: t.completed
    };
    return texts[status] || status;
  };

  return (
    <div className="flex flex-col gap-8 pb-12">
      <div className="flex items-center gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
        <Search size={24} className="text-green-600" />
        <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.orderTracking}</h2>
      </div>

      <form onSubmit={handleTrack} className="flex flex-col gap-4">
        <div className="relative">
          <input 
            type="text"
            placeholder={t.enterOrderId}
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl py-4 px-6 focus:outline-none focus:ring-2 focus:ring-green-600 transition-all font-bold text-sm dark:text-white"
          />
          <button 
            type="submit"
            disabled={loading}
            className="absolute right-2 top-2 bottom-2 bg-black dark:bg-white text-white dark:text-black px-6 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-green-600 dark:hover:bg-green-500 transition-all disabled:opacity-50"
          >
            {loading ? '...' : t.track}
          </button>
        </div>
      </form>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-red-50 dark:bg-red-900/20 text-red-600 p-4 rounded-2xl text-center font-bold text-sm"
          >
            {error}
          </motion.div>
        )}

        {order && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-8 flex flex-col gap-6 shadow-xl shadow-gray-100 dark:shadow-black"
          >
            <div className="flex justify-between items-start">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Order ID</span>
                <span className="font-mono text-xs font-bold">#{order.id}</span>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 rounded-full flex items-center gap-2">
                {getStatusIcon(order.status)}
                <span className="text-[10px] font-black uppercase tracking-widest">{getStatusText(order.status)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-gray-50 dark:border-gray-800 pt-6">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.date}</span>
                <span className="font-bold text-sm">{order.createdAt ? new Date((order.createdAt as any).seconds * 1000).toLocaleDateString() : ''}</span>
              </div>
              <div className="flex flex-col gap-1 text-right">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.total}</span>
                <span className="font-black text-green-600 text-lg">{order.total.toFixed(2)} €</span>
              </div>
            </div>

            <div className="flex flex-col gap-4 border-t border-gray-50 dark:border-gray-800 pt-6">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.items}</span>
              <div className="flex flex-col gap-3">
                {order.items.map((item: any, i: number) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <span className="font-bold text-gray-600 dark:text-gray-300">
                      {item.quantity}x {item.name[language]}
                    </span>
                    <span className="font-black">{(item.price * item.quantity).toFixed(2)} €</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default OrderTrackingPage;
