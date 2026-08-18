import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, query, orderBy, updateDoc, doc } from 'firebase/firestore';
import { Order } from '../types';
import { ChevronLeft, Clock, CheckCircle2, Package, User, MapPin, Calendar, Truck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';

const AdminOrders = () => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    });

    return () => {
      unsubOrders();
    };
  }, []);

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const statuses = [
    { id: 'pending', label: t.pending, color: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400', icon: <Clock size={14} /> },
    { id: 'preparing', label: t.preparing, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400', icon: <Package size={14} /> },
    { id: 'ready', label: t.ready, color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400', icon: <CheckCircle2 size={14} /> },
    { id: 'completed', label: t.completed, color: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400', icon: <CheckCircle2 size={14} /> },
  ];

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div></div>;

  return (
    <div className="flex flex-col gap-8 pb-12">
      <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4">
        <div className="flex items-center gap-4">
          <Link to="/admin/dashboard" className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
            <ChevronLeft size={24} />
          </Link>
          <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.orders}</h2>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <AnimatePresence>
          {orders.map(order => (
            <motion.div 
              key={order.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-6 flex flex-col gap-6 shadow-sm"
            >
              <div className="flex justify-between items-start">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-gray-300 dark:text-gray-600 uppercase tracking-widest">#{order.id.slice(-6)}</span>
                    {statuses.find(s => s.id === order.status) && (
                      <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${statuses.find(s => s.id === order.status)?.color}`}>
                        {statuses.find(s => s.id === order.status)?.label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-gray-400">
                    <Calendar size={14} />
                    <span className="text-xs font-bold">
                      {order.createdAt ? new Date((order.createdAt as any).seconds * 1000).toLocaleString() : 'Just now'}
                    </span>
                  </div>
                </div>
                <span className="text-2xl font-black tracking-tighter text-green-600 dark:text-green-500">{order.total.toFixed(2)} €</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 dark:bg-gray-800/50 p-6 rounded-2xl">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <User size={18} className="text-gray-300 dark:text-gray-600" />
                    <span className="font-bold text-sm dark:text-gray-200">{order.name}</span>
                  </div>
                  {order.pickupTime && (
                    <div className="flex items-center gap-3">
                      <Clock size={18} className="text-gray-300 dark:text-gray-600" />
                      <span className="font-bold text-sm text-indigo-600 dark:text-indigo-400">{t.pickupTime}: {order.pickupTime}</span>
                    </div>
                  )}
                  {order.address && (
                    <div className="flex items-start gap-3">
                      <MapPin size={18} className="text-gray-300 dark:text-gray-600 mt-1" />
                      <span className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{order.address}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.items}</span>
                  <div className="flex flex-col gap-1">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-xs font-bold dark:text-gray-300">
                        <span>{item.quantity}x {item.name[language]}</span>
                        <span className="text-gray-400 dark:text-gray-500">{(item.price * item.quantity).toFixed(2)} €</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {order.note && (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.note}</span>
                  <p className="text-sm italic text-gray-500 dark:text-gray-400">"{order.note}"</p>
                </div>
              )}

              <div className="flex flex-col gap-3 mt-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.status}</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {statuses.map(s => (
                    <button 
                      key={s.id}
                      onClick={() => updateStatus(order.id, s.id)}
                      className={`py-2 px-3 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all ${
                        order.status === s.id 
                          ? 'bg-black dark:bg-white text-white dark:text-black' 
                          : 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AdminOrders;
