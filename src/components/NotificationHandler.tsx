import React, { useEffect, useState } from 'react';
import { messaging, db, auth } from '../firebase';
import { getToken, onMessage } from 'firebase/messaging';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Bell, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const NotificationHandler = () => {
  const [showBanner, setShowBanner] = useState(false);
  const [notification, setNotification] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    const setupMessaging = async () => {
      const m = await messaging();
      if (!m) return;

      // Listen for foreground messages
      onMessage(m, (payload) => {
        setNotification({
          title: payload.notification?.title || 'New Notification',
          body: payload.notification?.body || ''
        });
        setShowBanner(true);
        setTimeout(() => setShowBanner(false), 5000);
      });

      // Request permission and get token when user is logged in
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          try {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
              const token = await getToken(m, {
                vapidKey: 'YOUR_VAPID_KEY' // User would need to provide this from Firebase Console
              });
              if (token) {
                await setDoc(doc(db, 'users', user.uid), {
                  fcmToken: token,
                  updatedAt: serverTimestamp()
                }, { merge: true });
              }
            }
          } catch (err) {
            console.error('Messaging setup failed:', err);
          }
        }
      });
    };

    setupMessaging();
  }, []);

  return (
    <AnimatePresence>
      {showBanner && notification && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          className="fixed top-6 left-6 right-6 z-[100] bg-black text-white p-6 rounded-[2rem] shadow-2xl flex items-center gap-4"
        >
          <div className="w-10 h-10 bg-purple-600 rounded-2xl flex items-center justify-center shrink-0">
            <Bell size={20} />
          </div>
          <div className="flex-1 flex flex-col gap-1">
            <h4 className="font-black text-sm uppercase tracking-tight">{notification.title}</h4>
            <p className="text-xs text-gray-400 font-bold">{notification.body}</p>
          </div>
          <button onClick={() => setShowBanner(false)} className="text-gray-500 hover:text-white">
            <X size={20} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default NotificationHandler;
