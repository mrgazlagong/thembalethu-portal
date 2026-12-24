import { Cross, X } from 'lucide-react';
import { COMPANY } from '@/lib/supabase';

type Props = {
  items: string[];
  active: string;
  onSelect: (id: string) => void;
  open: boolean;
  onClose: () => void;
};

export default function Sidebar({ items, active, onSelect, open, onClose }: Props) {
  const content = (
    <div className="flex h-full flex-col bg-night-700 border-r border-gold/25">
      <div className="flex items-center gap-3 px-5 py-6 border-b border-gold/15">
        <div className="w-9 h-9 rounded-lg bg-gold/15 border border-gold/40 flex items-center justify-center">
          <Cross className="w-5 h-5 text-gold" />
        </div>
        <div className="leading-tight">
          <p className="font-display text-base text-white tracking-wide">THEMBALETHU</p>
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold">Admin</p>
        </div>
        <button onClick={onClose} className="ml-auto md:hidden p-1 text-gray-400" aria-label="Close menu">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((item) => (
          <button
            key={item}
            onClick={() => onSelect(item)}
            className={`w-full text-left px-4 py-2.5 rounded-lg text-sm transition-colors ${
              active === item
                ? 'bg-gold/15 text-gold border border-gold/40'
                : 'text-gray-400 hover:text-gold hover:bg-gold/5 border border-transparent'
            }`}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-gold/15 text-[11px] text-gray-500 leading-relaxed">
        <p className="text-gold/80">{COMPANY.tagline}</p>
        <p>Reg {COMPANY.registration}</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block w-60 shrink-0">{content}</aside>

      <div
        className={`fixed inset-0 z-40 md:hidden transition-opacity ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-black/60" onClick={onClose} />
        <div
          className={`absolute inset-y-0 left-0 w-64 transform transition-transform ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {content}
        </div>
      </div>
    </>
  );
}
