import { useNavigate } from 'react-router-dom';
import { StatCard } from '../components/StatCard';
import { OnlineToggle } from '../components/OnlineToggle';
import { DeliveryCard } from '../components/DeliveryCard';
import { 
  Bike, 
  DollarSign, 
  ClipboardCheck, 
  ArrowRight, 
  ShieldCheck, 
  MapPin, 
  Store, 
  Navigation,
  Sparkles,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import type { DeliveryBoy } from '../types';
import type { Order } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface HomeProps {
  profile: DeliveryBoy | null;
  myOrders: Order[];
  currency: string;
}

export default function Home({ profile, myOrders, currency }: HomeProps) {
  const navigate = useNavigate();

  if (!profile) return null;

  // Filter completed deliveries
  const completedDeliveries = myOrders.filter(o => o.status === 'delivered' || o.status === 'completed');
  
  // Calculate today's deliveries and earnings
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayDeliveries = completedDeliveries.filter(o => {
    const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
    return timeMs >= todayStart.getTime();
  });

  const todayEarningsVal = todayDeliveries.reduce((sum, o) => sum + (o.deliveryFee || 0), 0);

  // Active deliveries (assigned to this rider and not yet delivered/completed/cancelled)
  const activeDeliveries = myOrders.filter(o => 
    o.status === 'ready' || o.status === 'out_for_delivery'
  );

  const primaryActiveOrder = activeDeliveries[0];

  return (
    <div className="space-y-5 text-left select-none animate-fadeIn">
      {/* Welcome Greeting Banner */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-blue-400 font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Rider Dashboard</span>
          </div>
          <h2 className="text-xl font-black text-white mt-0.5 tracking-tight">
            Hi, {profile.name} 👋
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            {profile.isOnline 
              ? 'You are active & eligible for live deliveries.' 
              : 'You are currently offline. Switch on to accept runs.'}
          </p>
        </div>

        {/* Career Badge */}
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Rating</span>
          <div className="flex items-center gap-1 text-amber-400 font-black text-sm bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-lg shadow-sm">
            <span>★</span>
            <span>4.9</span>
          </div>
        </div>
      </div>

      {/* Hero Online Switch */}
      <OnlineToggle uid={profile.uid} isOnline={profile.isOnline} />

      {/* Active Task Spotlight (Hero Card when on an active run) */}
      {primaryActiveOrder && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900/40 via-slate-900 to-slate-950 border border-blue-500/40 p-4 sm:p-5 shadow-2xl shadow-blue-500/10 space-y-3.5">
          {/* Top Pill / Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500" />
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-300">
                {primaryActiveOrder.status === 'out_for_delivery' ? 'On The Way To Customer' : 'Ready for Pickup'}
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-400">
              #{primaryActiveOrder.dailyOrderId || primaryActiveOrder.id.slice(0, 6)}
            </span>
          </div>

          {/* Route Micro-Card */}
          <div className="space-y-2 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
            <div className="flex items-start gap-2.5">
              <Store className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Pickup From</span>
                <p className="text-xs font-bold text-white truncate">Restaurant Kitchen</p>
              </div>
            </div>

            <div className="border-l-2 border-dashed border-slate-700/60 ml-1.5 h-3" />

            <div className="flex items-start gap-2.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Deliver To</span>
                <p className="text-xs font-bold text-white truncate">{primaryActiveOrder.customerName || primaryActiveOrder.address?.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{primaryActiveOrder.address?.address || primaryActiveOrder.address?.town}</p>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex flex-col">
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Delivery Payout</span>
              <span className="text-base font-black text-emerald-400 font-mono">
                {formatCurrency(primaryActiveOrder.deliveryFee || 0, currency)}
              </span>
            </div>

            <button
              onClick={() => navigate(`/admin/rider/delivery/${primaryActiveOrder.id}`)}
              className="bg-blue-500 hover:bg-blue-600 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-lg shadow-blue-500/25 transition active:scale-95"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Resume Run</span>
              <ChevronRight className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          title="Today's Payout"
          value={formatCurrency(todayEarningsVal, currency)}
          description="Cleared & recorded"
          icon={<DollarSign className="w-5 h-5" />}
          color="green"
        />
        <StatCard
          title="Today's Jobs"
          value={todayDeliveries.length}
          description="Completed orders"
          icon={<ClipboardCheck className="w-5 h-5" />}
          color="blue"
        />
        <StatCard
          title="Active Runs"
          value={activeDeliveries.length}
          description={activeDeliveries.length > 0 ? "Requires action" : "All caught up"}
          icon={<Bike className="w-5 h-5" />}
          color={activeDeliveries.length > 0 ? "amber" : "gray"}
        />
        <StatCard
          title="Career Jobs"
          value={profile.totalDeliveries || completedDeliveries.length}
          description="Lifetime deliveries"
          icon={<ShieldCheck className="w-5 h-5" />}
          color="purple"
        />
      </div>

      {/* Quick Action Navigator Bar */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={() => navigate('/admin/rider/available')}
          className="bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/30 p-3.5 rounded-2xl flex items-center gap-2.5 transition group text-left active:scale-98"
        >
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-105 transition">
            <Bike className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-white block">Find Orders</span>
            <span className="text-[10px] text-slate-400">Available requests</span>
          </div>
        </button>

        <button
          onClick={() => navigate('/admin/rider/earnings')}
          className="bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/30 p-3.5 rounded-2xl flex items-center gap-2.5 transition group text-left active:scale-98"
        >
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:scale-105 transition">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-white block">Payouts</span>
            <span className="text-[10px] text-slate-400">Track earnings</span>
          </div>
        </button>
      </div>

      {/* Active Jobs List */}
      <div className="space-y-3 pt-1">
        <div className="flex justify-between items-center">
          <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
            Assigned Deliveries ({activeDeliveries.length})
          </h4>
          {profile.isOnline && (
            <button
              onClick={() => navigate('/admin/rider/available')}
              className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition"
            >
              <span>Explore nearby</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {activeDeliveries.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-full bg-slate-800/80 border border-slate-700/60 flex items-center justify-center mx-auto text-slate-400">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <p className="text-white font-bold text-xs">No active runs right now</p>
              <p className="text-slate-400 text-[11px] mt-0.5">
                {profile.isOnline 
                  ? 'Check "Available" deliveries to accept new customer requests.' 
                  : 'Toggle your status to ONLINE above to start receiving deliveries.'}
              </p>
            </div>
            {profile.isOnline && (
              <button
                onClick={() => navigate('/admin/rider/available')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3.5 py-1.5 rounded-xl hover:bg-blue-500/20 transition mt-1"
              >
                <span>View Available Deliveries</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            {activeDeliveries.map(order => (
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
    </div>
  );
}
