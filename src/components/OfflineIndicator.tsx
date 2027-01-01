import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      dir="rtl"
      className="pointer-events-none fixed bottom-3 left-3 z-40 flex items-center gap-1.5 rounded-md border border-[#e2a735]/45 bg-[#262115]/95 px-3 py-1.5 text-[11px] font-medium text-[#f4d78b] shadow-md"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>وضع بدون إنترنت — تعمل محلياً بالكامل</span>
    </div>
  );
}
