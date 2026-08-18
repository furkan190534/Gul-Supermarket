import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, LogOut, Plus, ChevronRight, ClipboardList, Bell, Image as ImageIcon } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const t = useTranslation(language);

  const handleLogout = async () => {
    await logout();
  };

  if (!user) return null;

  return (
    <div className="flex flex-col gap-8 pb-12">
      <div className="flex justify-between items-center border-b border-gray-100 pb-4">
        <div className="flex flex-col">
          <h2 className="text-xl font-black tracking-tight uppercase">{t.dashboard}</h2>
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{user.email}</span>
        </div>
        <button onClick={handleLogout} className="text-red-500 hover:text-red-700 transition-colors">
          <LogOut size={20} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <Link 
          to="/admin/orders"
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] flex justify-between items-center hover:shadow-xl hover:shadow-gray-100 dark:hover:shadow-black transition-all group"
        >
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/20 text-amber-600 rounded-3xl flex items-center justify-center">
              <ClipboardList size={32} />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter dark:text-white">{t.orders}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t.manageOrders}</span>
            </div>
          </div>
          <ChevronRight size={24} className="text-gray-200 dark:text-gray-700 group-hover:text-amber-600 transition-colors" />
        </Link>

        <Link 
          to="/admin/products"
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] flex justify-between items-center hover:shadow-xl hover:shadow-gray-100 dark:hover:shadow-black transition-all group"
        >
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-green-50 dark:bg-green-900/20 text-green-600 rounded-3xl flex items-center justify-center">
              <ShoppingBag size={32} />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter dark:text-white">{t.products}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t.manageInventory}</span>
            </div>
          </div>
          <ChevronRight size={24} className="text-gray-200 dark:text-gray-700 group-hover:text-green-600 transition-colors" />
        </Link>

        <Link 
          to="/admin/banners"
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] flex justify-between items-center hover:shadow-xl hover:shadow-gray-100 dark:hover:shadow-black transition-all group"
        >
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 text-red-600 rounded-3xl flex items-center justify-center">
              <ImageIcon size={32} />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter dark:text-white">Banners</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t.manageBanners}</span>
            </div>
          </div>
          <ChevronRight size={24} className="text-gray-200 dark:text-gray-700 group-hover:text-red-600 transition-colors" />
        </Link>

        <Link 
          to="/admin/bundles"
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] flex justify-between items-center hover:shadow-xl hover:shadow-gray-100 dark:hover:shadow-black transition-all group"
        >
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-3xl flex items-center justify-center">
              <Package size={32} />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter dark:text-white">{t.bundles}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t.manageBundles}</span>
            </div>
          </div>
          <ChevronRight size={24} className="text-gray-200 dark:text-gray-700 group-hover:text-blue-600 transition-colors" />
        </Link>

        <Link 
          to="/admin/notifications"
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] flex justify-between items-center hover:shadow-xl hover:shadow-gray-100 dark:hover:shadow-black transition-all group"
        >
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-purple-50 dark:bg-purple-900/20 text-purple-600 rounded-3xl flex items-center justify-center">
              <Bell size={32} />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter dark:text-white">{t.notifications}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t.sendPushAlerts}</span>
            </div>
          </div>
          <ChevronRight size={24} className="text-gray-200 dark:text-gray-700 group-hover:text-purple-600 transition-colors" />
        </Link>
      </div>

      <div className="mt-8 bg-black dark:bg-white text-white dark:text-black p-8 rounded-[2rem] flex flex-col gap-4">
        <h3 className="text-lg font-black tracking-tight uppercase">{t.quickActions}</h3>
        <div className="grid grid-cols-2 gap-4">
          <Link to="/admin/products?new=true" className="bg-gray-900 dark:bg-gray-100 p-4 rounded-2xl flex flex-col gap-2 hover:bg-green-600 dark:hover:bg-green-500 transition-colors">
            <Plus size={20} />
            <span className="text-[10px] font-black uppercase tracking-widest">{t.addProduct}</span>
          </Link>
          <Link to="/admin/bundles?new=true" className="bg-gray-900 dark:bg-gray-100 p-4 rounded-2xl flex flex-col gap-2 hover:bg-blue-600 dark:hover:bg-blue-500 transition-colors">
            <Plus size={20} />
            <span className="text-[10px] font-black uppercase tracking-widest">{t.addBundle}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
