import React, { useState, useEffect, useCallback } from 'react';
import { db, storage, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Product, MultilingualText } from '../types';
import { Trash2, Edit2, Plus, X, Upload, Save, ChevronLeft, AlertCircle, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { GoogleGenAI, Type } from "@google/genai";
import BarcodeScanner from '../components/BarcodeScanner';
import { fetchProductByBarcode } from '../services/productService';
import { Loader2, ScanLine } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';

const AdminProducts = () => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isSmartLoading, setIsSmartLoading] = useState(false);
  const navigate = useNavigate();

  // Form State
  const [name, setName] = useState<MultilingualText>({ tr: '', de: '', en: '' });
  const [description, setDescription] = useState<MultilingualText>({ tr: '', de: '', en: '' });
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('bakery');
  const [imageUrl, setImageUrl] = useState('');
  const [isToday, setIsToday] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [barcode, setBarcode] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubProducts = onSnapshot(q, (snap) => {
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    });

    return () => {
      unsubProducts();
    };
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Basic validation
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File is too large (max 5MB)');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    try {
      const storageRef = ref(storage, `products/${Date.now()}_${file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(Math.round(progress));
        }, 
        (error) => {
          console.error('Upload error:', error);
          setUploadError(`Upload failed: ${error.message}. Please ensure Firebase Storage is enabled in your console.`);
          setUploading(false);
        }, 
        async () => {
          try {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            setImageUrl(url);
            setUploading(false);
            setUploadProgress(0);
          } catch (err) {
            console.error('Error getting download URL:', err);
            setUploadError('Failed to get image URL after upload.');
            setUploading(false);
          }
        }
      );
    } catch (err) {
      console.error('Unexpected upload error:', err);
      setUploadError('An unexpected error occurred.');
      setUploading(false);
    }
  };

  const suggestCategory = async () => {
    if (!name.tr && !name.de && !name.en) return;
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Suggest a category for this product: "${name.tr || name.de || name.en}". 
        Available categories: bakery, meat, dairy, fruitVeg, other.
        Return ONLY the category name as a JSON object like {"category": "bakery"}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                enum: ['bakery', 'meat', 'dairy', 'fruitVeg', 'other']
              }
            },
            required: ['category']
          }
        }
      });
      
      const result = JSON.parse(response.text || '{}');
      if (result.category) {
        setCategory(result.category);
      }
    } catch (error) {
      console.error('AI Suggestion error:', error);
    } finally {
      setIsAiLoading(false);
    }
  };

  const magicAiFill = async () => {
    if (!barcode && !name.tr && !name.de && !name.en) {
      alert('Please enter a barcode or product name first.');
      return;
    }
    
    setIsAiLoading(true);
    try {
      const data = await fetchProductByBarcode(barcode || name.tr || name.de || name.en);
      if (data) {
        setName(data.name);
        setDescription(data.description);
        setCategory(data.category);
        if (data.imageUrl && !imageUrl) setImageUrl(data.imageUrl);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const productData = {
      name,
      description,
      price: parseFloat(price),
      stock: parseInt(stock),
      category,
      imageUrl,
      isToday,
      isNew,
      barcode,
      createdAt: editingProduct?.createdAt || new Date().toISOString()
    };

    try {
      if (editingProduct) {
        await updateDoc(doc(db, 'products', editingProduct.id), productData);
      } else {
        await addDoc(collection(db, 'products'), productData);
      }
      closeModal();
    } catch (err) {
      console.error(err);
    }
  };

  const openModal = (product?: Product, initialData?: Partial<Product>) => {
    if (product) {
      setEditingProduct(product);
      setName(product.name);
      setDescription(product.description || { tr: '', de: '', en: '' });
      setPrice(product.price.toString());
      setStock(product.stock.toString());
      setCategory(product.category);
      setImageUrl(product.imageUrl);
      setIsToday(product.isToday);
      setIsNew(product.isNew);
      setBarcode(product.barcode || '');
    } else if (initialData) {
      setEditingProduct(null);
      setName(initialData.name || { tr: '', de: '', en: '' });
      setDescription(initialData.description || { tr: '', de: '', en: '' });
      setPrice(initialData.price?.toString() || '');
      setStock(initialData.stock?.toString() || '100');
      setCategory(initialData.category || 'bakery');
      setImageUrl(initialData.imageUrl || '');
      setIsToday(initialData.isToday || false);
      setIsNew(initialData.isNew || false);
      setBarcode(initialData.barcode || '');
    } else {
      setEditingProduct(null);
      setName({ tr: '', de: '', en: '' });
      setDescription({ tr: '', de: '', en: '' });
      setPrice('');
      setStock('100');
      setCategory('bakery');
      setImageUrl('');
      setIsToday(false);
      setIsNew(false);
      setBarcode('');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      await deleteDoc(doc(db, 'products', id));
    }
  };

  const handleSmartScan = useCallback(async (scannedBarcode: string) => {
    setIsScanning(false);
    // Open modal immediately with the barcode so user sees something is happening
    openModal(undefined, { barcode: scannedBarcode });
    
    setIsSmartLoading(true);
    try {
      const data = await fetchProductByBarcode(scannedBarcode);
      if (data) {
        setName(data.name);
        setDescription(data.description);
        setCategory(data.category);
        if (data.imageUrl) setImageUrl(data.imageUrl);
        if (data.price) setPrice(data.price.toString());
      }
    } catch (error) {
      console.error('Smart scan error:', error);
    } finally {
      setIsSmartLoading(false);
    }
  }, [language]);

  const handleCloseScanner = useCallback(() => {
    setIsScanning(false);
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div></div>;

  return (
    <div className="flex flex-col gap-8 pb-12">
      <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4">
        <div className="flex items-center gap-4">
          <Link to="/admin/dashboard" className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
            <ChevronLeft size={24} />
          </Link>
          <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.products}</h2>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsScanning(true)}
            disabled={isSmartLoading}
            className="bg-green-600 text-white px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {isSmartLoading ? <Loader2 size={16} className="animate-spin" /> : <ScanLine size={16} />}
            {t.scanBarcode}
          </button>
          <button 
            onClick={() => openModal()}
            className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-green-600 dark:hover:bg-green-500 transition-colors"
          >
            <Plus size={16} />
            {t.addProduct}
          </button>
        </div>
      </div>

      {isScanning && (
        <BarcodeScanner 
          onScan={handleSmartScan} 
          onClose={handleCloseScanner} 
        />
      )}

      <div className="grid grid-cols-1 gap-4">
        {products.map(p => (
          <div 
            key={p.id} 
            className={`bg-white dark:bg-gray-900 border ${p.stock < 5 ? 'border-red-200 bg-red-50/30 dark:border-red-900/50 dark:bg-red-900/10' : 'border-gray-100 dark:border-gray-800'} p-4 rounded-2xl flex gap-4 items-center group transition-all`}
          >
            <img 
              src={p.imageUrl || undefined} 
              alt={p.name[language]} 
              className="w-16 h-16 object-cover rounded-xl"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 flex flex-col gap-1">
              <h3 className="font-bold text-sm leading-tight dark:text-white">{p.name[language]}</h3>
              <div className="flex gap-2 items-center">
                <span className="text-green-600 dark:text-green-500 font-black text-sm">{p.price.toFixed(2)} €</span>
                <span className="text-[10px] font-bold text-gray-300 dark:text-gray-600 uppercase tracking-widest">{(t.categories as any)[p.category] || p.category}</span>
                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                  p.stock < 5 ? 'bg-red-100 dark:bg-red-900/30 text-red-600 animate-pulse' : 'bg-green-50 dark:bg-green-900/20 text-green-600'
                }`}>
                  {t.stock}: {p.stock}
                </span>
              </div>
            </div>
            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => openModal(p)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors">
                <Edit2 size={18} />
              </button>
              <button onClick={() => handleDelete(p.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors">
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
                {editingProduct ? t.edit : t.addProduct}
              </h3>
              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={magicAiFill}
                  disabled={isAiLoading}
                  className="bg-purple-600 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  Magic AI Fill
                </button>
                <button onClick={closeModal} className="text-gray-400 hover:text-black dark:hover:text-white">
                  <X size={24} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {isSmartLoading && (
                <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800 p-4 rounded-2xl flex items-center gap-3 animate-pulse">
                  <Loader2 size={20} className="text-purple-600 animate-spin" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-600">{t.aiWorking}</span>
                    <span className="text-[8px] font-bold text-purple-400 uppercase tracking-widest">{t.identifyingDetails}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Name (TR / DE / EN)</label>
                <input 
                  type="text" placeholder="Turkish" value={name.tr} 
                  onChange={e => setName({ ...name, tr: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                  required
                />
                <input 
                  type="text" placeholder="German" value={name.de} 
                  onChange={e => setName({ ...name, de: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                  required
                />
                <input 
                  type="text" placeholder="English" value={name.en} 
                  onChange={e => setName({ ...name, en: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                  required
                />
              </div>

              <div className="flex flex-col gap-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Description (TR / DE / EN)</label>
                <textarea 
                  placeholder="Turkish Description" value={description.tr} 
                  onChange={e => setDescription({ ...description, tr: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white min-h-[80px]"
                />
                <textarea 
                  placeholder="German Description" value={description.de} 
                  onChange={e => setDescription({ ...description, de: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white min-h-[80px]"
                />
                <textarea 
                  placeholder="English Description" value={description.en} 
                  onChange={e => setDescription({ ...description, en: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white min-h-[80px]"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Price (€)</label>
                  <input 
                    type="number" step="0.01" value={price} 
                    onChange={e => setPrice(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Stock</label>
                  <input 
                    type="number" value={stock} 
                    onChange={e => setStock(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Category</label>
                    <button 
                      type="button"
                      onClick={suggestCategory}
                      disabled={isAiLoading || (!name.tr && !name.de && !name.en)}
                      className="text-[10px] font-black uppercase text-green-600 flex items-center gap-1 hover:text-green-700 disabled:opacity-50"
                    >
                      <Sparkles size={12} className={isAiLoading ? 'animate-spin' : ''} />
                      AI Suggest
                    </button>
                  </div>
                  <select 
                    value={category} 
                    onChange={e => setCategory(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                  >
                    <option value="bakery">Bakery</option>
                    <option value="meat">Meat</option>
                    <option value="dairy">Dairy</option>
                    <option value="fruitVeg">Fruit & Veg</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Image</label>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-4 items-center">
                    {imageUrl ? (
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden group">
                        <img src={imageUrl || undefined} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <button 
                          type="button" onClick={() => setImageUrl('')}
                          className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <label className="w-20 h-20 bg-gray-50 dark:bg-gray-800 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl flex flex-col items-center justify-center text-gray-300 dark:text-gray-600 cursor-pointer hover:border-green-600 hover:text-green-600 transition-all">
                        <Upload size={20} />
                        <span className="text-[8px] font-black uppercase mt-1">Upload</span>
                        <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" disabled={uploading} />
                      </label>
                    )}
                    
                    {uploading && (
                      <div className="flex flex-col gap-2 flex-1">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black uppercase text-green-600 animate-pulse">Uploading...</span>
                          <span className="text-[10px] font-black text-green-600">{uploadProgress}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-green-600 transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {uploadError && (
                    <div className="flex items-center gap-2 text-red-500 bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-900/50">
                      <AlertCircle size={16} className="shrink-0" />
                      <span className="text-[10px] font-bold leading-tight">{uploadError}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="checkbox" checked={isToday} 
                    onChange={e => setIsToday(e.target.checked)}
                    className="w-5 h-5 rounded-md border-gray-200 dark:border-gray-700 text-green-600 focus:ring-green-600"
                  />
                  <span className="text-[10px] font-black uppercase tracking-widest group-hover:text-green-600 transition-colors dark:text-gray-300">Today's Special</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="checkbox" checked={isNew} 
                    onChange={e => setIsNew(e.target.checked)}
                    className="w-5 h-5 rounded-md border-gray-200 dark:border-gray-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-[10px] font-black uppercase tracking-widest group-hover:text-amber-500 transition-colors dark:text-gray-300">New Arrival</span>
                </label>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Barcode (Optional)</label>
                <input 
                  type="text" value={barcode} 
                  onChange={e => setBarcode(e.target.value)}
                  placeholder="Scan or enter barcode"
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-green-600 font-bold dark:text-white"
                />
              </div>

              <button 
                type="submit"
                disabled={uploading}
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-green-600 dark:hover:bg-green-500 transition-all active:scale-95 disabled:opacity-50"
              >
                <Save size={20} />
                {editingProduct ? 'Update Product' : 'Save Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
