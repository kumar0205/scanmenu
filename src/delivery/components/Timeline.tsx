import { useState } from 'react';
import { CheckCircle2, Circle, ChevronDown, ChevronUp, History } from 'lucide-react';
import type { Order } from '../../types';

interface TimelineProps {
  order: Order;
}

export function Timeline({ order }: TimelineProps) {
  const [isOpen, setIsOpen] = useState(false);
  const t = (order.timeline || {}) as any;

  const steps = [
    { key: 'orderedAt', label: 'Order Placed', time: t.orderedAt },
    { key: 'acceptedAt', label: 'Accepted by Kitchen', time: t.acceptedAt },
    { key: 'preparingAt', label: 'Kitchen Preparing', time: t.preparingAt },
    { key: 'readyAt', label: 'Ready for Dispatch', time: t.readyAt },
    { key: 'pickedUpAt', label: 'Picked Up by Rider', time: t.pickedUpAt || (order.status === 'out_for_delivery' || order.status === 'delivered' ? order.updatedAt : null) },
    { key: 'deliveredAt', label: 'Delivered to Customer', time: t.deliveredAt || (order.status === 'delivered' ? order.updatedAt : null) },
  ];

  function formatTime(timestamp: any) {
    if (!timestamp) return '';
    const date = typeof timestamp.toMillis === 'function' ? new Date(timestamp.toMillis()) : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 text-left w-full space-y-3 shadow-lg select-none">
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left focus:outline-none"
      >
        <div className="flex items-center gap-2">
          <History className="w-3.5 h-3.5 text-blue-400" />
          <h4 className="text-white font-black text-xs uppercase tracking-wider">Full Delivery Timeline</h4>
        </div>
        <div className="p-1 rounded-lg bg-slate-800/80 text-slate-400">
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="relative pl-6 space-y-4 pt-2 animate-fadeIn border-t border-slate-800/80 mt-2">
          {/* Progress line */}
          <div className="absolute left-2.5 top-3 bottom-3 w-0.5 bg-slate-800" />

          {steps.map((step, idx) => {
            const isDone = !!step.time;
            return (
              <div key={idx} className="relative flex justify-between items-center text-xs">
                {/* Dot Icon */}
                <div className="absolute -left-6 top-1/2 -translate-y-1/2 flex items-center justify-center bg-slate-900 p-0.5 z-10">
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-600" />
                  )}
                </div>

                <div>
                  <p className={`font-bold ${isDone ? 'text-white' : 'text-slate-500'}`}>{step.label}</p>
                </div>

                {isDone && (
                  <span className="text-[10px] text-slate-400 font-mono font-bold">{formatTime(step.time)}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}