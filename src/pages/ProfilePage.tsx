import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove, getDoc } from 'firebase/firestore';
import { Order, Address, UserProfile } from '../types';
import { LogOut, User, Package, Clock, CheckCircle, Truck, ChevronRight, LogIn, MapPin, Plus, Trash2, Edit2, X, Save, Phone, User as UserIcon, Home, Briefcase } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { useTranslation } from '../i18n';

const ProfilePage = () => {
  const { user, loginWithGoogle, logout, loading: authLoading } = useAuth();
  const { language } = useLanguage();
  const t = useTranslation(language);
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  // Address Form State
  const [addressForm, setAddressForm] = useState<Omit<Address, 'id'>>({
    title: '',
    fullName: '',
    phone: '',
    city: '',
    district: '',
    street: '',
    houseNumber: '',
    doorNumber: '',
    fullAddress: '',
    isDefault: false
  });

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setAddresses([]);
      setLoading(false);
      return;
    }

    // Fetch Orders
    const ordersQ = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubOrders = onSnapshot(ordersQ, (snap) => {
      setOrders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    });

    // Fetch User Profile (for addresses)
    const userRef = doc(db, 'users', user.uid);
    const unsubUser = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        setAddresses(doc.data().addresses || []);
      }
      setLoading(false);
    });

    return () => {
      unsubOrders();
      unsubUser();
    };
  }, [user]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const userRef = doc(db, 'users', user.uid);
      const newAddress: Address = {
        ...addressForm,
        id: editingAddress?.id || Date.now().toString()
      };

      if (editingAddress) {
        // Update existing address
        const updatedAddresses = addresses.map(a => a.id === editingAddress.id ? newAddress : a);
        await updateDoc(userRef, { addresses: updatedAddresses });
      } else {
        // Add new address
        await updateDoc(userRef, { addresses: arrayUnion(newAddress) });
      }

      closeAddressModal();
    } catch (error) {
      console.error('Error saving address:', error);
    }
  };

  const handleDeleteAddress = async (address: Address) => {
    if (!user || !window.confirm(t.confirmDeleteAddress)) return;

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, { addresses: arrayRemove(address) });
    } catch (error) {
      console.error('Error deleting address:', error);
    }
  };

  const openAddressModal = (address?: Address) => {
    if (address) {
      setEditingAddress(address);
      setAddressForm({ ...address });
    } else {
      setEditingAddress(null);
      setAddressForm({
        title: '',
        fullName: '',
        phone: '',
        city: '',
        district: '',
        street: '',
        houseNumber: '',
        doorNumber: '',
        fullAddress: '',
        isDefault: false
      });
    }
    setIsAddressModalOpen(true);
  };

  const closeAddressModal = () => {
    setIsAddressModalOpen(false);
    setEditingAddress(null);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="text-amber-500" size={16} />;
      case 'preparing': return <Package className="text-blue-500" size={16} />;
      case 'on-the-way': return <Truck className="text-purple-500" size={16} />;
      case 'completed': return <CheckCircle className="text-green-500" size={16} />;
      default: return null;
    }
  };

  const getStatusText = (status: string) => {
    const texts: any = {
      tr: { pending: 'Bekliyor', preparing: 'Hazırlanıyor', 'on-the-way': 'Yolda', completed: 'Tamamlandı' },
      de: { pending: 'Ausstehend', preparing: 'In Vorbereitung', 'on-the-way': 'Unterwegs', completed: 'Abgeschlossen' },
      en: { pending: 'Pending', preparing: 'Preparing', 'on-the-way': 'On the way', completed: 'Completed' }
    };
    return texts[language][status] || status;
  };

  if (authLoading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div></div>;

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-8 text-center">
        <div className="w-24 h-24 bg-gray-50 dark:bg-gray-900 rounded-full flex items-center justify-center text-gray-300 dark:text-gray-700">
          <UserIcon size={48} />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-black tracking-tight uppercase dark:text-white">
            {t.loginPrompt}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 font-bold max-w-xs">
            {t.loginDesc}
          </p>
        </div>
        <button 
          onClick={loginWithGoogle}
          className="bg-black dark:bg-white text-white dark:text-black px-8 py-4 rounded-2xl font-black uppercase tracking-widest flex items-center gap-3 shadow-xl shadow-black/10 transition-transform active:scale-95"
        >
          <LogIn size={20} />
          {t.login}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-32">
      {/* User Info Card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-8 flex flex-col gap-6 shadow-xl shadow-gray-100 dark:shadow-black">
        <div className="flex items-center gap-4">
          <img 
            src={user.photoURL || undefined} 
            alt={user.displayName || ''} 
            className="w-16 h-16 rounded-full border-2 border-green-600 p-0.5"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col">
            <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{user.displayName}</h2>
            <span className="text-xs text-gray-400 font-bold">{user.email}</span>
          </div>
        </div>
        
        <button 
          onClick={logout}
          className="flex items-center justify-center gap-2 text-red-500 font-black uppercase tracking-widest text-[10px] hover:bg-red-50 dark:hover:bg-red-900/20 py-3 rounded-xl transition-colors"
        >
          <LogOut size={16} />
          {t.logout}
        </button>
      </div>

      {/* Store Info Card */}
      <div className="bg-green-600 dark:bg-green-700 rounded-[2rem] p-8 text-white flex flex-col gap-6 shadow-xl shadow-green-100 dark:shadow-none">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-black uppercase tracking-tight">GUL SUPERMARKET</h3>
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Rankweil, Austria</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-[8px] font-black uppercase tracking-widest opacity-60">
              {t.openingHours}
            </span>
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] font-bold">
                <span>{t.mondayFriday}</span>
                <span>08:00 - 19:00</span>
              </div>
              <div className="flex justify-between text-[10px] font-bold">
                <span>{t.saturday}</span>
                <span>08:00 - 18:00</span>
              </div>
              <div className="flex justify-between text-[10px] font-bold">
                <span>{t.sundayAndHolidays}</span>
                <span>10:00 - 12:00</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-4 border-t border-white/10">
            <a href="tel:0552241491" className="flex items-center gap-3">
              <Phone size={16} />
              <span className="text-xs font-black">05522 414 91</span>
            </a>
            <a href="https://maps.google.com/?q=Stiegstrasse 65 / 6830 Rankweil" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
              <MapPin size={16} />
              <span className="text-xs font-black">Stiegstrasse 65 / 6830 Rankweil</span>
            </a>
          </div>
        </div>
      </div>

      {/* Addresses Section */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
          <h3 className="text-lg font-black tracking-tight uppercase dark:text-white">{t.addresses}</h3>
          <button 
            onClick={() => openAddressModal()}
            className="text-green-600 hover:text-green-700 flex items-center gap-1 text-[10px] font-black uppercase tracking-widest"
          >
            <Plus size={16} />
            {t.addAddress}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.length === 0 ? (
            <div className="col-span-full text-center py-10 bg-gray-50 dark:bg-gray-900/50 rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 text-gray-400 font-bold uppercase tracking-widest text-[10px]">
              {t.noAddresses}
            </div>
          ) : (
            addresses.map(address => (
              <div key={address.id} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-2xl flex flex-col gap-4 relative group">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    {address.title.toLowerCase().includes('ev') || address.title.toLowerCase().includes('home') ? <Home size={16} className="text-green-600" /> : address.title.toLowerCase().includes('iş') || address.title.toLowerCase().includes('work') || address.title.toLowerCase().includes('office') ? <Briefcase size={16} className="text-blue-600" /> : <MapPin size={16} className="text-red-500" />}
                    <h4 className="font-black text-sm uppercase tracking-tight dark:text-white">{address.title}</h4>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openAddressModal(address)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDeleteAddress(address)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold dark:text-gray-300">{address.fullName}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{address.phone}</span>
                    <p className="text-xs text-gray-400 leading-relaxed mt-2">
                      {address.street} No:{address.houseNumber} {address.doorNumber ? `D:${address.doorNumber}` : ''}
                      <br />
                      {address.district}/{address.city}
                      {address.fullAddress && <><br />{address.fullAddress}</>}
                    </p>
                  </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Order History */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
          <h3 className="text-lg font-black tracking-tight uppercase dark:text-white">{t.orderHistory}</h3>
          <span className="bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full text-[10px] font-black dark:text-gray-400">{orders.length}</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div></div>
        ) : orders.length === 0 ? (
          <div className="text-center py-10 text-gray-400 font-bold uppercase tracking-widest text-xs">
            {t.noOrders}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map(order => (
              <motion.div 
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-2xl flex flex-col gap-4 group"
              >
                <div className="flex justify-between items-center">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-gray-400">#{order.id.slice(-6)}</span>
                      <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                        {getStatusIcon(order.status)}
                        <span className="text-[8px] font-black uppercase tracking-widest dark:text-gray-400">{getStatusText(order.status)}</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400">
                      {order.createdAt ? new Date((order.createdAt as any).seconds * 1000).toLocaleDateString() : ''}
                    </span>
                  </div>
                  <span className="text-lg font-black text-green-600 dark:text-green-500">{order.total.toFixed(2)} €</span>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex-shrink-0 w-12 h-12 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-1">
                      <img src={item.imageUrl} alt="" className="w-full h-full object-cover rounded-lg" referrerPolicy="no-referrer" />
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Address Modal */}
      <AnimatePresence>
        {isAddressModalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-gray-950 w-full max-w-md rounded-[2rem] p-8 flex flex-col gap-6 max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-gray-800 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-black tracking-tight uppercase dark:text-white">
                  {editingAddress ? t.editAddress : t.addAddress}
                </h3>
                <button onClick={closeAddressModal} className="text-gray-400 hover:text-black dark:hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSaveAddress} className="flex flex-col gap-6">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.addressTitle}</label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input 
                        type="text" value={addressForm.title} 
                        onChange={e => setAddressForm({ ...addressForm, title: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 pl-12 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                        placeholder="Ev, İş, Yazlık..." required
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.fullName}</label>
                    <div className="relative">
                      <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input 
                        type="text" value={addressForm.fullName} 
                        onChange={e => setAddressForm({ ...addressForm, fullName: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 pl-12 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                        placeholder="Ad Soyad" required
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.phone}</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input 
                        type="text" value={addressForm.phone} 
                        onChange={e => setAddressForm({ ...addressForm, phone: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 pl-12 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                        placeholder="05xx xxx xx xx" required
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.street}</label>
                    <input 
                      type="text" value={addressForm.street} 
                      onChange={e => setAddressForm({ ...addressForm, street: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                      placeholder={t.street} required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.houseNumber}</label>
                      <input 
                        type="text" value={addressForm.houseNumber} 
                        onChange={e => setAddressForm({ ...addressForm, houseNumber: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                        placeholder="No" required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.doorNumber}</label>
                      <input 
                        type="text" value={addressForm.doorNumber} 
                        onChange={e => setAddressForm({ ...addressForm, doorNumber: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                        placeholder="Daire"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.city}</label>
                      <input 
                        type="text" value={addressForm.city} 
                        onChange={e => setAddressForm({ ...addressForm, city: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                        placeholder={t.city} required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.district}</label>
                      <input 
                        type="text" value={addressForm.district} 
                        onChange={e => setAddressForm({ ...addressForm, district: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                        placeholder={t.district} required
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.fullAddress}</label>
                    <textarea 
                      value={addressForm.fullAddress} 
                      onChange={e => setAddressForm({ ...addressForm, fullAddress: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white min-h-[80px]"
                      placeholder="Ek açıklamalar (Zil adı, kat vb.)"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-green-600 dark:hover:bg-green-500 transition-all active:scale-95"
                >
                  <Save size={20} />
                  {t.save}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProfilePage;
