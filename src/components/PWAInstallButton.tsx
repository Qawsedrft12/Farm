import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#7ab362]/55 bg-[#1e261a] font-semibold text-[#cde7bd] transition-colors hover:bg-[#273222] ${
          compact ? 'w-full px-4 py-2.5 text-sm' : 'px-5 py-3 text-sm'
        }`}
      >
        <Download className="h-4 w-4" />
        <span>تثبيت اللعبة (بدون إنترنت)</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#7ab362]/55 bg-[#1e261a] font-semibold text-[#cde7bd] transition-colors hover:bg-[#273222] ${
            compact ? 'w-full px-4 py-2.5 text-sm' : 'px-5 py-3 text-sm'
          }`}
        >
          <Share className="h-4 w-4" />
          <span>تثبيت على آيباد / آيفون</span>
        </button>

        {showIOSGuide && (
          <div
            dir="rtl"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0d100c]/80 p-4"
          >
            <div className="w-full max-w-sm rounded-lg border border-[#e2a735]/40 bg-[#171b14] p-6 text-right shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[#f4f1e8]">
                  تثبيت اللعبة على الشاشة الرئيسية
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="cursor-pointer rounded p-1 text-[#b5b0a0] hover:bg-[#f4f1e8]/10 hover:text-[#f4f1e8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 list-inside list-decimal space-y-2.5 text-sm leading-relaxed text-[#d3ccbc]">
                <li>
                  اضغط على زر <strong>المشاركة</strong> في شريط متصفح Safari.
                </li>
                <li>
                  مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong>.
                </li>
                <li>
                  اضغط <strong>إضافة</strong>، وبعدها ستعمل اللعبة بدون إنترنت من الأيقونة مباشرة.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full cursor-pointer rounded-md bg-[#e2a735] py-2.5 text-sm font-bold text-[#171812] hover:bg-[#eab64d]"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
