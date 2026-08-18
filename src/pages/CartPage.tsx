import React, { useState, useEffect } from 'react';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../i18n';
import { Trash2, Plus, Minus, Send, ShoppingCart, User, MapPin, FileText, CheckCircle2, Copy, ExternalLink, ChevronDown, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Link } from 'react-router-dom';
import { Address } from '../types';

const CartPage = () => {
  const { cart, addToCart, removeFromCart, total, clearCart } = useCart();
  const { language } = useLanguage();
  const { user } = useAuth();
  const t = useTranslation(language);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [note, setNote] = useState('');
  const [isOrdering, setIsOrdering] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<{ id: string; whatsappUrl: string } | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [showAddressDropdown, setShowAddressDropdown] = useState(false);

  useEffect(() => {
    if (user?.displayName) {
      setName(user.displayName);
    }
    
    if (user) {
      const fetchAddresses = async () => {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setSavedAddresses(userSnap.data().addresses || []);
        }
      };
      fetchAddresses();
    }
  }, [user]);

  const handleSelectAddress = (addr: Address) => {
    const formattedAddress = `${addr.street} No:${addr.houseNumber}${addr.doorNumber ? ` D:${addr.doorNumber}` : ''}, ${addr.district}/${addr.city}${addr.fullAddress ? ` (${addr.fullAddress})` : ''}`;
    setAddress(formattedAddress);
    setShowAddressDropdown(false);
  };

  const handleSendOrder = async () => {
    if (!name || (!address && !pickupTime)) {
      alert(language === 'tr' ? 'Lütfen isim ve (adres veya varış saati) giriniz.' : 'Please enter name and (address or pickup time).');
      return;
    }

    setIsOrdering(true);
    try {
      // 1. Save order to Firestore
      const orderData = {
        userId: user?.uid || null,
        items: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        })),
        total,
        name,
        address: address || null,
        pickupTime: pickupTime || null,
        note,
        status: 'pending',
        createdAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'orders'), orderData);

      // 2. Generate WhatsApp text
      let orderText = `${t.orderText}\n`;
      orderText += `Order ID: ${docRef.id}\n`;
      orderText += `${t.name}: ${name}\n`;
      if (pickupTime) orderText += `${t.pickupTime}: ${pickupTime}\n`;
      if (address) orderText += `${t.address}: ${address}\n`;
      if (note) orderText += `${t.note}: ${note}\n\n`;
      
      cart.forEach(item => {
        orderText += `- ${item.quantity}x ${item.name[language]}\n`;
      });
      orderText += `\n${t.total}: ${total.toFixed(2)} €`;

      const phoneNumber = "436601234567"; // Replace with real number
      const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(orderText)}`;
      
      // 3. Set success state
      setOrderSuccess({ id: docRef.id, whatsappUrl });
      clearCart();
    } catch (err) {
      console.error('Order failed:', err);
      alert('Order failed. Please try again.');
    } finally {
      setIsOrdering(false);
    }
  };

  if (orderSuccess) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-12 gap-8 text-center"
      >
        <div className="w-24 h-24 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600">
          <CheckCircle2 size={48} />
        </div>
        
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-black tracking-tight uppercase dark:text-white">
            {t.orderReceived}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 font-bold">
            {t.trackWithId}
          </p>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 flex flex-col gap-4 w-full max-w-sm">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Order ID</span>
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono text-lg font-black text-green-600">{orderSuccess.id}</span>
              <button 
                onClick={() => navigator.clipboard.writeText(orderSuccess.id)}
                className="p-2 text-gray-400 hover:text-black dark:hover:text-white"
              >
                <Copy size={16} />
              </button>
            </div>
          </div>
          
          <Link 
            to="/tracking" 
            className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest text-green-600 hover:underline"
          >
            {t.trackOrder}
            <ExternalLink size={14} />
          </Link>
        </div>

        <div className="flex flex-col gap-4 w-full max-w-sm">
          <a 
            href={orderSuccess.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#25D366] text-white py-5 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 shadow-lg shadow-green-100 dark:shadow-black/20"
          >
            <ExternalLink size={20} />
            {t.confirmWhatsApp}
          </a>
          
          <Link 
            to="/" 
            className="text-gray-400 font-black uppercase tracking-widest text-xs hover:text-black dark:hover:text-white"
          >
            {t.backToHome}
          </Link>
        </div>
      </motion.div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-20 h-20 bg-gray-50 dark:bg-gray-900 rounded-full flex items-center justify-center text-gray-300 dark:text-gray-700">
          <ShoppingCart size={40} />
        </div>
        <p className="text-gray-400 font-bold uppercase tracking-widest text-sm">{t.emptyCart}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-32">
      <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4">
        <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.cart}</h2>
        <button onClick={clearCart} className="text-red-500 hover:text-red-700 transition-colors">
          <Trash2 size={20} />
        </button>
      </div>

      {/* Cart Items */}
      <div className="flex flex-col gap-4">
        <AnimatePresence>
          {cart.map(item => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex gap-4 items-center bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl"
            >
              <img 
                src={item.imageUrl || undefined} 
                alt={item.name[language]} 
                className="w-16 h-16 object-cover rounded-xl"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 flex flex-col gap-1">
                <h3 className="font-bold text-sm leading-tight dark:text-white">{item.name[language]}</h3>
                <span className="text-green-600 dark:text-green-500 font-black text-sm">{item.price.toFixed(2)} €</span>
              </div>
              <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-full p-1">
                <button 
                  onClick={() => removeFromCart(item.id)}
                  className="w-8 h-8 flex items-center justify-center bg-white dark:bg-gray-700 rounded-full shadow-sm text-gray-400"
                >
                  <Minus size={16} />
                </button>
                <span className="text-xs font-bold w-4 text-center dark:text-white">{item.quantity}</span>
                <button 
                  onClick={() => addToCart(item)}
                  className="w-8 h-8 flex items-center justify-center bg-green-600 rounded-full shadow-sm text-white"
                >
                  <Plus size={16} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Order Details Form */}
      <div className="flex flex-col gap-4 bg-gray-50 dark:bg-gray-900/50 p-6 rounded-[2rem]">
        <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-2">Gel-Al Bilgileri</h3>
        
        <div className="relative">
          <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 dark:text-gray-700" size={18} />
          <input
            type="text"
            placeholder={t.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-green-600 transition-all font-bold text-sm dark:text-white"
          />
        </div>

        <div className="relative">
          <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 dark:text-gray-700" size={18} />
          <input
            type="text"
            placeholder={t.pickupTime}
            value={pickupTime}
            onChange={(e) => setPickupTime(e.target.value)}
            className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-green-600 transition-all font-bold text-sm dark:text-white"
          />
        </div>

        <div className="relative">
          <MapPin className="absolute left-4 top-4 text-gray-300 dark:text-gray-700" size={18} />
          {savedAddresses.length > 0 && (
            <button 
              onClick={() => setShowAddressDropdown(!showAddressDropdown)}
              className="absolute right-4 top-4 text-green-600 hover:text-green-700 transition-colors"
            >
              <ChevronDown size={18} className={`transition-transform ${showAddressDropdown ? 'rotate-180' : ''}`} />
            </button>
          )}
          <textarea
            placeholder={t.address}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl py-4 pl-12 pr-12 focus:outline-none focus:ring-2 focus:ring-green-600 transition-all font-bold text-sm min-h-[100px] dark:text-white"
          />
          <AnimatePresence>
            {showAddressDropdown && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-2xl z-50 overflow-hidden"
              >
                {savedAddresses.map(addr => (
                  <button
                    key={addr.id}
                    onClick={() => handleSelectAddress(addr)}
                    className="w-full p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800 border-b border-gray-50 dark:border-gray-800 last:border-0 transition-colors"
                  >
                    <span className="block text-[10px] font-black uppercase tracking-widest text-green-600">{addr.title}</span>
                    <span className="block text-xs font-bold dark:text-white">{addr.fullName}</span>
                    <span className="block text-[10px] text-gray-400 line-clamp-1">{addr.fullAddress}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative">
          <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 dark:text-gray-700" size={18} />
          <input
            type="text"
            placeholder={t.note}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-green-600 transition-all font-bold text-sm dark:text-white"
          />
        </div>
      </div>

      {/* Sticky Bottom Order Bar */}
      <div className="fixed bottom-20 left-0 right-0 px-6 pb-6 pointer-events-none z-40">
        <motion.div 
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="bg-black dark:bg-white text-white dark:text-black p-6 rounded-[2rem] shadow-2xl pointer-events-auto flex items-center justify-between gap-4"
        >
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t.total}</span>
            <span className="text-2xl font-black tracking-tighter">{total.toFixed(2)} €</span>
          </div>
          
          <button 
            onClick={handleSendOrder}
            disabled={isOrdering}
            className={`flex-1 bg-green-600 hover:bg-green-700 dark:hover:bg-green-500 text-white dark:text-white py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-50`}
          >
            {isOrdering ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <Send size={20} />
                {t.sendOrder}
              </>
            )}
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default CartPage;
