import type { Order } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Calendar, ChevronRight, CheckCircle2, Banknote, QrCode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface EarningsCardProps {
  order: Order;
  currency: string;
}

export function EarningsCard({ order, currency }: EarningsCardProps) {
  const navigate = useNavigate();
  const deliveryFee = order.deliveryFee || 0;
  const completedAt = order.timeline?.deliveredAt || order.updatedAt;

  function formatDate(timestamp: any) {
    if (!timestamp) return 'Recently';
    const date = typeof timestamp.toMillis === 'function' ? new Date(timestamp.toMillis()) : new Date(timestamp);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  const paymentMode = (order as any).paymentMode || (order as any).paymentMethod || 'cash';

  return (
    <div 
      onClick={() => navigate(`/admin/rider/delivery/${order.id}`)}
      className="bg-slate-900/90 border border-slate-800 hover:border-blue-500/30 rounded-2xl p-4 flex justify-between items-center text-left transition-all duration-200 cursor-pointer active:scale-98 w-full shadow-lg group select-none"
    >
      <div className="space-y-1.5 min-w-0 flex-1 pr-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
            <Calendar className="w-3 h-3 text-blue-400" />
            <span>{formatDate(completedAt)}</span>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
            #{order.dailyOrderId || order.id.slice(0, 6)}
          </span>
        </div>

        <div>
          <h4 className="text-white font-extrabold text-xs truncate">
            {order.customerName || order.address?.name || 'Customer'}
          </h4>
          <p className="text-[11px] text-slate-400 truncate">
            {order.address?.town || 'Local Town'}
          </p>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-2.5 h-2.5" />
            <span>Settled</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400">
            {paymentMode === 'upi' ? <QrCode className="w-2.5 h-2.5" /> : <Banknote className="w-2.5 h-2.5" />}
            <span>{paymentMode === 'upi' ? 'UPI' : 'Cash'}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="text-right">
          <span className="text-[9px] text-slate-400 block uppercase font-bold tracking-wider">Payout</span>
          <span className="text-base font-black text-emerald-400 font-mono">
            +{formatCurrency(deliveryFee, currency)}
          </span>
        </div>
        <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-slate-400 group-hover:text-blue-400 group-hover:border-blue-500/30 transition">
          <ChevronRight className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}