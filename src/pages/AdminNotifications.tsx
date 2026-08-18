import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { Notification } from '../types';
import { ChevronLeft, Bell, Send, Clock, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';

const AdminNotifications = () => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState<'all' | 'segment'>('all');
  const [isSending, setIsSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
    const unsubNotifications = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    });

    return () => {
      unsubNotifications();
    };
  }, []);

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !message) return;

    setIsSending(true);
    try {
      await addDoc(collection(db, 'notifications'), {
        title,
        message,
        target,
        createdAt: serverTimestamp()
      });
      setTitle('');
      setMessage('');
      alert('Notification sent successfully!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'notifications');
    } finally {
      setIsSending(true);
      setTimeout(() => setIsSending(false), 1000);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div></div>;

  return (
    <div className="flex flex-col gap-8 pb-12">
      <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4">
        <div className="flex items-center gap-4">
          <Link to="/admin/dashboard" className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
            <ChevronLeft size={24} />
          </Link>
          <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.notifications}</h2>
        </div>
      </div>

      {/* Send Notification Form */}
      <div className="bg-black dark:bg-gray-900 text-white p-8 rounded-[2rem] flex flex-col gap-6 shadow-2xl shadow-purple-100 dark:shadow-none border border-transparent dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-600 rounded-2xl flex items-center justify-center">
            <Bell size={20} />
          </div>
          <h3 className="text-lg font-black tracking-tight uppercase">Send Push Alert</h3>
        </div>

        <form onSubmit={handleSendNotification} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Quick Templates</label>
            <div className="flex flex-wrap gap-2">
              {[
                { t: 'Fırından Taze!', m: 'Sıcak ekmek ve simitlerimiz fırından yeni çıktı! Hemen gelip alabilirsiniz.' },
                { t: 'Taze Et Geldi!', m: 'Kasap reyonumuza taze et çeşitlerimiz gelmiştir. Bekleriz!' },
                { t: 'İndirim Alarmı!', m: 'Günün seçili ürünlerinde %20 indirim başladı!' }
              ].map((tmp, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { setTitle(tmp.t); setMessage(tmp.m); }}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors"
                >
                  {tmp.t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.title}</label>
            <input 
              type="text" 
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Special Offer!"
              className="w-full bg-gray-900 dark:bg-gray-800 border border-gray-800 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-purple-600 font-bold text-sm text-white"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.message}</label>
            <textarea 
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="e.g. 20% discount on all bakery products today!"
              className="w-full bg-gray-900 dark:bg-gray-800 border border-gray-800 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-purple-600 font-bold text-sm min-h-[100px] text-white"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.targetAudience}</label>
            <div className="flex gap-4">
              <button 
                type="button"
                onClick={() => setTarget('all')}
                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                  target === 'all' ? 'bg-purple-600 border-purple-600 text-white' : 'bg-gray-900 dark:bg-gray-800 border-gray-800 dark:border-gray-700 text-gray-400'
                }`}
              >
                {t.allUsers}
              </button>
              <button 
                type="button"
                onClick={() => setTarget('segment')}
                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                  target === 'segment' ? 'bg-purple-600 border-purple-600 text-white' : 'bg-gray-900 dark:bg-gray-800 border-gray-800 dark:border-gray-700 text-gray-400'
                }`}
              >
                {t.segment}
              </button>
            </div>
          </div>

          <button 
            type="submit"
            disabled={isSending}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-50 mt-2"
          >
            {isSending ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <Send size={20} />
                Send to All
              </>
            )}
          </button>
        </form>
      </div>

      {/* History */}
      <div className="flex flex-col gap-6 mt-4">
        <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Notification History</h3>
        <div className="flex flex-col gap-4">
          <AnimatePresence>
            {notifications.map(n => (
              <motion.div 
                key={n.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] flex flex-col gap-3"
              >
                <div className="flex justify-between items-start">
                  <div className="flex flex-col gap-1">
                    <h4 className="font-black text-lg leading-tight dark:text-white">{n.title}</h4>
                    <div className="flex items-center gap-2 text-gray-400">
                      <Clock size={12} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">
                        {n.createdAt ? new Date((n.createdAt as any).seconds * 1000).toLocaleString() : 'Just now'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400">
                    {n.target}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{n.message}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AdminNotifications;
