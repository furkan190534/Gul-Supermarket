import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Bundle, Product, MultilingualText } from '../types';
import { Trash2, Edit2, Plus, X, Save, ChevronLeft, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';

const AdminBundles = () => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Form State
  const [name, setName] = useState<MultilingualText>({ tr: '', de: '', en: '' });
  const [price, setPrice] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  useEffect(() => {
    const unsubBundles = onSnapshot(collection(db, 'bundles'), (snap) => {
      setBundles(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Bundle)));
    });

    const unsubProducts = onSnapshot(collection(db, 'products'), (snap) => {
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
      setLoading(false);
    });

    return () => {
      unsubBundles();
      unsubProducts();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bundleData = {
      name,
      price: parseFloat(price),
      productIds: selectedProductIds
    };

    try {
      if (editingBundle) {
        await updateDoc(doc(db, 'bundles', editingBundle.id), bundleData);
      } else {
        await addDoc(collection(db, 'bundles'), bundleData);
      }
      closeModal();
    } catch (err) {
      console.error(err);
    }
  };

  const openModal = (bundle?: Bundle) => {
    if (bundle) {
      setEditingBundle(bundle);
      setName(bundle.name);
      setPrice(bundle.price.toString());
      setSelectedProductIds(bundle.productIds);
    } else {
      setEditingBundle(null);
      setName({ tr: '', de: '', en: '' });
      setPrice('');
      setSelectedProductIds([]);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingBundle(null);
  };

  const toggleProduct = (id: string) => {
    setSelectedProductIds(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this bundle?')) {
      await deleteDoc(doc(db, 'bundles', id));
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
          <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.bundles}</h2>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-blue-600 dark:hover:bg-blue-500 transition-colors"
        >
          <Plus size={16} />
          {t.addBundle}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {bundles.map(b => (
          <div key={b.id} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] flex justify-between items-center group">
            <div className="flex flex-col gap-1">
              <h3 className="font-black text-lg dark:text-white">{b.name[language]}</h3>
              <div className="flex gap-2">
                <span className="text-green-600 dark:text-green-500 font-black text-sm">{b.price.toFixed(2)} €</span>
                <span className="text-[10px] font-bold text-gray-300 dark:text-gray-600 uppercase tracking-widest">{b.productIds.length} {t.items}</span>
              </div>
            </div>
            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => openModal(b)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors">
                <Edit2 size={18} />
              </button>
              <button onClick={() => handleDelete(b.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors">
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2rem] p-8 flex flex-col gap-6 max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-gray-800">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black tracking-tight uppercase dark:text-white">
                {editingBundle ? t.edit : t.addBundle}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-black dark:hover:text-white">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Name (TR / DE / EN)</label>
                <input 
                  type="text" placeholder="Turkish" value={name.tr} 
                  onChange={e => setName({ ...name, tr: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold dark:text-white"
                  required
                />
                <input 
                  type="text" placeholder="German" value={name.de} 
                  onChange={e => setName({ ...name, de: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold dark:text-white"
                  required
                />
                <input 
                  type="text" placeholder="English" value={name.en} 
                  onChange={e => setName({ ...name, en: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold dark:text-white"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Price (€)</label>
                <input 
                  type="number" step="0.01" value={price} 
                  onChange={e => setPrice(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold dark:text-white"
                  required
                />
              </div>

              <div className="flex flex-col gap-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Select Products</label>
                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto p-2 border border-gray-100 dark:border-gray-800 rounded-xl">
                  {products.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProduct(p.id)}
                      className={`flex items-center justify-between p-3 rounded-xl transition-all ${
                        selectedProductIds.includes(p.id) ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900/50' : 'bg-gray-50 dark:bg-gray-800 border-transparent'
                      } border`}
                    >
                      <div className="flex items-center gap-3">
                        <img src={p.imageUrl || undefined} alt="" className="w-8 h-8 object-cover rounded-md" referrerPolicy="no-referrer" />
                        <span className="text-xs font-bold dark:text-white">{p.name.tr}</span>
                      </div>
                      {selectedProductIds.includes(p.id) && <Check size={16} className="text-blue-600 dark:text-blue-400" />}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-blue-600 dark:hover:bg-blue-500 transition-all active:scale-95"
              >
                <Save size={20} />
                {editingBundle ? 'Update Bundle' : 'Save Bundle'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBundles;
