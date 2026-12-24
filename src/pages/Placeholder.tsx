import { Construction } from 'lucide-react';

export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-white">{title}</h2>
        <p className="text-sm text-gray-400 mt-1">Admin section</p>
      </div>
      <div className="gold-card p-8 flex flex-col items-center text-center gap-3">
        <Construction className="w-8 h-8 text-gold" />
        <p className="text-sm text-gray-400">
          This section is coming in a later phase.
        </p>
      </div>
    </div>
  );
}
