import { Sparkles, Zap } from 'lucide-react';
import { GraphicsQuality } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  hasSave: boolean;
  graphicsQuality: GraphicsQuality;
  onToggleQuality: () => void;
  onStart: () => void;
  onReset: () => void;
}

export function TitleScreen({
  hasSave,
  graphicsQuality,
  onToggleQuality,
  onStart,
  onReset,
}: TitleScreenProps) {
  return (
    <div
      dir="rtl"
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-14"
      style={{
        background:
          'linear-gradient(265deg, rgba(16,19,14,0.80) 0%, rgba(16,19,14,0.40) 42%, rgba(16,19,14,0.06) 76%, rgba(16,19,14,0.22) 100%)',
      }}
    >
      {/* Calm top spacing */}
      <div />

      {/* Main Title Lockup over negative space */}
      <div className="pointer-events-auto max-w-md space-y-6">
        <div className="flex items-center gap-3">
          <svg
            width="44"
            height="44"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="24" cy="24" r="21" stroke="#e2a735" strokeWidth="1.5" strokeOpacity="0.65" />
            <path d="M24 37V12" stroke="#e2a735" strokeWidth="2.2" strokeLinecap="round" />
            <path
              d="M24 19C19.5 18.5 17 15.2 17 11C21.2 11.4 23.6 14.5 24 19Z"
              fill="#e2a735"
              fillOpacity="0.9"
            />
            <path
              d="M24 19C28.5 18.5 31 15.2 31 11C26.8 11.4 24.4 14.5 24 19Z"
              fill="#f3ce74"
            />
            <path
              d="M24 27C19 26.5 15.8 23.5 15.5 19C20 19.3 23.2 22.3 24 27Z"
              fill="#7ab362"
            />
            <path
              d="M24 27C29 26.5 32.2 23.5 32.5 19C28 19.3 24.8 22.3 24 27Z"
              fill="#7ab362"
              fillOpacity="0.82"
            />
            <path d="M16 34.5H32" stroke="#f4f1e8" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="text-xs tracking-wide text-[#d8ceb8]">
            واحة الريف الأصيل · Harvest Realms
          </span>
        </div>

        <div className="space-y-2.5">
          <h1
            className="font-display text-5xl font-bold leading-[1.12] text-[#f4f1e8] md:text-6xl"
            style={{ textWrap: 'balance' }}
          >
            عوالم الحصاد
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-[#d3ccbc]">
            ازرع المحاصيل التراثية، وربِّ الأبقار والأغنام والماعز والأرانب والدواجن وبرج الحمام وبركة الأسماك وإبل الواحة عبر 16 مرحلة حافلة بالخيرات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onStart}
            className="cursor-pointer rounded-md bg-[#e2a735] px-7 py-3 text-sm font-bold text-[#171812] transition-transform duration-150 hover:bg-[#eab64d] active:scale-[0.98]"
          >
            {hasSave ? 'متابعة المزرعة' : 'ابدأ الزراعة'}
          </button>
          {hasSave && (
            <button
              type="button"
              onClick={onReset}
              className="cursor-pointer rounded-md border border-[#f4f1e8]/20 bg-[#181b15]/85 px-5 py-3 text-sm font-medium text-[#e6e0d2] transition-colors hover:bg-[#23281f]"
            >
              مزرعة جديدة
            </button>
          )}
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleQuality}
            className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#f4f1e8]/20 bg-[#181b15]/85 px-4 py-3 text-xs font-medium text-[#e6e0d2] transition-colors hover:border-[#e2a735]/50 hover:bg-[#23281f]"
          >
            {graphicsQuality === 'fast' ? (
              <>
                <Zap className="h-3.5 w-3.5 text-[#e2a735]" />
                <span>الأداء: سريع (للتابلت)</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-[#87c36c]" />
                <span>الأداء: جودة عالية</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Flat single-line touch-first control hint */}
      <div className="text-xs text-[#cbc5b4]">
        المس المربع أو الحظيرة للزراعة والجمع · اسحب بإصبع واحد للتدوير · بإصبعين للتقريب والتحريك
      </div>
    </div>
  );
}
