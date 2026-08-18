import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Camera, Zap, Edit2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../i18n';

interface BarcodeScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onScan, onClose }) => {
  const { language } = useLanguage();
  const t = useTranslation(language);
  const [isReady, setIsReady] = useState(false);
  const [hasFlash, setHasFlash] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    let isMounted = true;
    const html5QrCode = new Html5Qrcode("reader", {
      verbose: false,
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.QR_CODE,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_39
      ]
    });
    html5QrCodeRef.current = html5QrCode;

    const startScanner = async () => {
      try {
        // Ensure DOM is ready
        await new Promise(resolve => setTimeout(resolve, 200));
        
        if (!isMounted) return;

        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 20,
            qrbox: { width: 280, height: 180 },
            aspectRatio: 1.0
          },
          (decodedText) => {
            if (isMounted) {
              onScan(decodedText);
            }
          },
          () => {
            // Silently ignore frame-by-frame scan failures
          }
        );

        if (!isMounted) {
          await html5QrCode.stop();
          return;
        }

        setIsReady(true);
        
        // Flash detection often needs a small delay after start
        setTimeout(() => {
          if (!isMounted) return;
          try {
            const track = (html5QrCode as any).getRunningTrack ? (html5QrCode as any).getRunningTrack() : null;
            if (track && track.getCapabilities) {
              const capabilities = track.getCapabilities();
              if ((capabilities as any).torch) {
                setHasFlash(true);
              }
            }
          } catch (e) {
            console.warn("Flash detection failed", e);
          }
        }, 500);

      } catch (err) {
        console.error("Failed to start scanner:", err);
      }
    };

    startScanner();

    return () => {
      isMounted = false;
      if (html5QrCode.isScanning) {
        html5QrCode.stop().catch(err => console.error("Failed to stop scanner in cleanup:", err));
      }
    };
  }, [onScan]);

  const handleManualClose = async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (err) {
        console.error("Failed to stop scanner manually:", err);
      }
    }
    onClose();
  };

  const toggleFlash = async () => {
    if (!html5QrCodeRef.current || !hasFlash) return;
    try {
      const newState = !isFlashOn;
      await html5QrCodeRef.current.applyVideoConstraints({
        advanced: [{ torch: newState } as any]
      });
      setIsFlashOn(newState);
    } catch (err) {
      console.error("Failed to toggle flash:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-green-900/20">
            <Camera size={20} />
          </div>
          <span className="text-white font-black uppercase tracking-widest text-xs">{t.scanBarcode}</span>
        </div>
        <button 
          onClick={handleManualClose}
          className="text-white bg-white/10 p-3 rounded-full backdrop-blur-md hover:bg-white/20 transition-colors"
        >
          <X size={24} />
        </button>
      </div>
      
      {/* Scanner Viewport */}
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <div id="reader" className="w-full h-full object-cover"></div>
        
        {/* Overlay UI */}
        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
          {/* Scanning Box */}
          <div className="w-[280px] h-[180px] border-2 border-green-500 rounded-3xl relative shadow-[0_0_0_100vmax_rgba(0,0,0,0.7)]">
            {/* Corner Accents */}
            <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-xl"></div>
            <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-xl"></div>
            <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-xl"></div>
            <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-xl"></div>
            
            {/* Scanning Line Animation */}
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.8)] animate-scan"></div>
          </div>
          
          <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-12 text-center px-12">
            {t.alignBarcode}
          </p>
        </div>

        {/* Flash Toggle & Manual Input Toggle */}
        <div className="absolute bottom-12 flex gap-6 items-center z-20">
          {hasFlash && isReady && (
            <button 
              onClick={toggleFlash}
              className={`p-5 rounded-full backdrop-blur-md transition-all ${
                isFlashOn ? 'bg-amber-500 text-white shadow-lg shadow-amber-900/40' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Zap size={24} fill={isFlashOn ? "currentColor" : "none"} />
            </button>
          )}
          
          <button 
            onClick={() => setShowManualInput(!showManualInput)}
            className={`p-5 rounded-full backdrop-blur-md transition-all ${
              showManualInput ? 'bg-green-600 text-white shadow-lg shadow-green-900/40' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Edit2 size={24} />
          </button>
        </div>

        {/* Manual Input Overlay */}
        {showManualInput && (
          <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8">
            <div className="w-full max-w-xs flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-green-500">{t.manualEntry}</label>
                <input 
                  autoFocus
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder={t.enterBarcode}
                  className="w-full bg-white/10 border border-white/20 rounded-2xl p-5 text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-green-600"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && manualCode) onScan(manualCode);
                  }}
                />
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowManualInput(false)}
                  className="flex-1 bg-white/10 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white/20 transition-colors"
                >
                  {t.cancel}
                </button>
                <button 
                  onClick={() => manualCode && onScan(manualCode)}
                  disabled={!manualCode}
                  className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {t.submit}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes scan {
          0% { top: 0%; }
          100% { top: 100%; }
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
        #reader video {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
        }
      `}</style>
    </div>
  );
};

export default BarcodeScanner;
