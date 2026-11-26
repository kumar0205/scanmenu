import type { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  description?: string;
  className?: string;
  color?: 'green' | 'amber' | 'blue' | 'pink' | 'purple' | 'gray';
}

export function StatCard({ title, value, icon, description, className = '', color = 'gray' }: StatCardProps) {
  const colorConfigs = {
    green: {
      border: 'border-emerald-500/25',
      iconBg: 'bg-emerald-500/15 text-emerald-400',
      glow: 'shadow-lg shadow-emerald-500/5'
    },
    amber: {
      border: 'border-amber-500/25',
      iconBg: 'bg-amber-500/15 text-amber-400',
      glow: 'shadow-lg shadow-amber-500/5'
    },
    blue: {
      border: 'border-blue-500/25',
      iconBg: 'bg-blue-500/15 text-blue-400',
      glow: 'shadow-lg shadow-blue-500/5'
    },
    pink: {
      border: 'border-pink-500/25',
      iconBg: 'bg-pink-500/15 text-pink-400',
      glow: 'shadow-lg shadow-pink-500/5'
    },
    purple: {
      border: 'border-purple-500/25',
      iconBg: 'bg-purple-500/15 text-purple-400',
      glow: 'shadow-lg shadow-purple-500/5'
    },
    gray: {
      border: 'border-slate-800',
      iconBg: 'bg-slate-800 text-slate-400',
      glow: ''
    }
  };

  const style = colorConfigs[color];

  return (
    <div className={`bg-slate-900/90 border ${style.border} rounded-2xl p-4 flex items-start gap-3 transition-all duration-300 hover:scale-[1.01] ${style.glow} ${className} shadow-lg select-none`}>
      <div className={`p-2.5 rounded-xl shrink-0 ${style.iconBg}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">{title}</p>
        <h3 className="text-xl font-black text-white mt-1 leading-none tracking-tight">{value}</h3>
        {description && (
          <p className="text-[10px] text-slate-400 mt-1 font-medium truncate">{description}</p>
        )}
      </div>
    </div>
  );
}