import React, { useState, useEffect } from 'react';
import { db, storage, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Banner, MultilingualText } from '../types';
import { Trash2, Plus, X, Upload, Save, ChevronLeft, AlertCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';

const AdminBanners = () => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Form State
  const [imageUrl, setImageUrl] = useState('');
  const [title, setTitle] = useState<MultilingualText>({ tr: '', de: '', en: '' });
  const [active, setActive] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'banners'));
    const unsubBanners = onSnapshot(q, (snap) => {
      setBanners(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Banner)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'banners');
    });

    return () => {
      unsubBanners();
    };
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File is too large (max 5MB)');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    const storageRef = ref(storage, `banners/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed', 
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(Math.round(progress));
      }, 
      (error) => {
        setUploadError(`Upload failed: ${error.message}`);
        setUploading(false);
      }, 
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        setImageUrl(url);
        setUploading(false);
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bannerData = { imageUrl, title, active };

    try {
      if (editingBanner) {
        await updateDoc(doc(db, 'banners', editingBanner.id), bannerData);
      } else {
        await addDoc(collection(db, 'banners'), bannerData);
      }
      closeModal();
    } catch (err) {
      console.error(err);
    }
  };

  const openModal = (banner?: Banner) => {
    if (banner) {
      setEditingBanner(banner);
      setImageUrl(banner.imageUrl);
      setTitle(banner.title || { tr: '', de: '', en: '' });
      setActive(banner.active);
    } else {
      setEditingBanner(null);
      setImageUrl('');
      setTitle({ tr: '', de: '', en: '' });
      setActive(true);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingBanner(null);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this banner?')) {
      await deleteDoc(doc(db, 'banners', id));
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
          <h2 className="text-xl font-black tracking-tight uppercase dark:text-white">{t.manageBanners}</h2>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-red-600 dark:hover:bg-red-500 transition-colors"
        >
          <Plus size={16} />
          {t.save}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {banners.map(b => (
          <div key={b.id} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-[2rem] flex gap-6 items-center group overflow-hidden">
            <img src={b.imageUrl} alt="" className="w-40 aspect-[21/9] object-cover rounded-2xl" referrerPolicy="no-referrer" />
            <div className="flex-1">
              <h3 className="font-black text-sm uppercase tracking-tight line-clamp-1 dark:text-white">{b.title?.tr || 'No Title'}</h3>
              <span className={`text-[10px] font-black uppercase tracking-widest ${b.active ? 'text-green-600 dark:text-green-500' : 'text-gray-300 dark:text-gray-600'}`}>
                {b.active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => openModal(b)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors">
                <Plus size={18} className="rotate-45" />
              </button>
              <button onClick={() => handleDelete(b.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors">
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2rem] p-8 flex flex-col gap-6 max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-gray-800">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black tracking-tight uppercase dark:text-white">
                {editingBanner ? t.edit : t.manageBanners}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-black dark:hover:text-white">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t.bannerImage}</label>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-4 items-center">
                    {imageUrl ? (
                      <div className="relative w-full aspect-[21/9] rounded-2xl overflow-hidden group">
                        <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <button 
                          type="button" onClick={() => setImageUrl('')}
                          className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={24} />
                        </button>
                      </div>
                    ) : (
                      <label className="w-full aspect-[21/9] bg-gray-50 dark:bg-gray-800 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl flex flex-col items-center justify-center text-gray-300 dark:text-gray-600 cursor-pointer hover:border-red-600 hover:text-red-600 transition-all">
                        <Upload size={32} />
                        <span className="text-[10px] font-black uppercase mt-2">{t.uploadBanner}</span>
                        <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" disabled={uploading} />
                      </label>
                    )}
                  </div>
                  {uploading && (
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-red-600 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  )}
                  {uploadError && <div className="text-red-500 text-[10px] font-bold">{uploadError}</div>}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Title (TR / DE / EN)</label>
                <input 
                  type="text" placeholder="Turkish" value={title.tr} 
                  onChange={e => setTitle({ ...title, tr: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-red-600 font-bold dark:text-white"
                />
                <input 
                  type="text" placeholder="German" value={title.de} 
                  onChange={e => setTitle({ ...title, de: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-red-600 font-bold dark:text-white"
                />
                <input 
                  type="text" placeholder="English" value={title.en} 
                  onChange={e => setTitle({ ...title, en: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-red-600 font-bold dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" checked={active} 
                  onChange={e => setActive(e.target.checked)}
                  className="w-5 h-5 rounded-md border-gray-200 dark:border-gray-700 text-red-600 focus:ring-red-600"
                />
                <span className="text-[10px] font-black uppercase tracking-widest group-hover:text-red-600 transition-colors dark:text-gray-300">Active</span>
              </label>

              <button 
                type="submit"
                disabled={uploading || !imageUrl}
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-red-600 dark:hover:bg-red-500 transition-all active:scale-95 disabled:opacity-50"
              >
                <Save size={20} />
                {editingBanner ? 'Update Banner' : 'Save Banner'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBanners;
