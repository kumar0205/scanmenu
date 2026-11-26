import { useState } from 'react';
import { DeliveryCard } from '../components/DeliveryCard';
import type { Order } from '../../types';
import type { DeliveryBoy } from '../types';
import { ShoppingBag, Truck, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface MyDeliveriesProps {
  profile: DeliveryBoy | null;
  myOrders: Order[];
  currency: string;
}

export default function MyDeliveries({ profile, myOrders, currency }: MyDeliveriesProps) {
  const [subTab, setSubTab] = useState<'transit' | 'completed'>('transit');

  if (!profile) return null;

  // Filter orders by sub-section
  const transitOrders = myOrders.filter(o => o.status === 'ready' || o.status === 'out_for_delivery');
  
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const completedTodayOrders = myOrders.filter(o => {
    const isCompleted = o.status === 'delivered' || o.status === 'completed';
    if (!isCompleted) return false;
    const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
    return timeMs >= todayStart.getTime();
  });

  const counts = {
    transit: transitOrders.length,
    completed: completedTodayOrders.length
  };

  const activeOrders = subTab === 'transit' ? transitOrders : completedTodayOrders;

  return (
    <div className="space-y-4 text-left select-none">
      <div>
        <h2 className="text-xl font-extrabold text-slate-100 tracking-tight">My Deliveries</h2>
        <p className="text-xs text-slate-400 mt-0.5">Manage your assigned and completed tasks.</p>
      </div>

      {/* Segmented Sub Tabs */}
      <div className="flex gap-1.5 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl shadow-sm">
        <button
          onClick={() => setSubTab('transit')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-extrabold text-xs transition flex items-center justify-center gap-2 ${
            subTab === 'transit'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>In Transit</span>
          {counts.transit > 0 && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black font-mono ${
                subTab === 'transit' ? 'bg-slate-950 text-emerald-400' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {counts.transit}
            </span>
          )}
        </button>

        <button
          onClick={() => setSubTab('completed')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-extrabold text-xs transition flex items-center justify-center gap-2 ${
            subTab === 'completed'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Completed Today</span>
          {counts.completed > 0 && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black font-mono ${
                subTab === 'completed' ? 'bg-slate-950 text-emerald-400' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {counts.completed}
            </span>
          )}
        </button>
      </div>

      {/* Orders List vs Empty State */}
      {activeOrders.length === 0 ? (
        <div className="text-center py-16 px-6 bg-slate-900/60 border border-slate-800/80 rounded-2xl space-y-3.5 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700/80 flex items-center justify-center mx-auto text-slate-500">
            {subTab === 'transit' ? (
              <Truck className="w-7 h-7" />
            ) : (
              <ShoppingBag className="w-7 h-7" />
            )}
          </div>
          <div>
            <h4 className="text-slate-100 font-extrabold text-sm tracking-tight">
              {subTab === 'transit' ? 'No active deliveries in transit' : 'No deliveries completed yet today'}
            </h4>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
              {subTab === 'transit' 
                ? 'Check the Available Deliveries tab to pick up and accept orders.' 
                : 'Delivered orders will appear here along with your earnings summary.'}
            </p>
          </div>
          {subTab === 'transit' && (
            <Link
              to="/admin/rider/available"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition shadow-sm"
            >
              Find Available Orders →
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {activeOrders.map(order => (
            <DeliveryCard
              key={order.id}
              order={order}
              riderUid={profile.uid}
              currency={currency}
            />
          ))}
        </div>
      )}
    </div>
  );
}
