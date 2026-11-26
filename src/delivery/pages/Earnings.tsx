import { useState, useMemo } from 'react';
import { StatCard } from '../components/StatCard';
import { EarningsCard } from '../components/EarningsCard';
import type { Order } from '../../types';
import type { DeliveryBoy } from '../types';
import { DollarSign, Clock, TrendingUp, Sparkles, Calendar, Bike } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface EarningsProps {
  profile: DeliveryBoy | null;
  myOrders: Order[];
  currency: string;
}

export default function Earnings({ profile, myOrders, currency }: EarningsProps) {
  const [filter, setFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');

  if (!profile) return null;

  const completedDeliveries = myOrders.filter(o => o.status === 'delivered' || o.status === 'completed');
  
  const now = Date.now();
  const dayStart = new Date().setHours(0, 0, 0, 0);
  const weekStart = now - 7 * 24 * 3600 * 1000;
  const monthStart = now - 30 * 24 * 3600 * 1000;

  // Earnings calculations
  const todayEarnings = completedDeliveries
    .filter(o => {
      const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
      return timeMs >= dayStart;
    })
    .reduce((sum, o) => sum + (o.deliveryFee || 0), 0);

  const weeklyEarnings = completedDeliveries
    .filter(o => {
      const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
      return timeMs >= weekStart;
    })
    .reduce((sum, o) => sum + (o.deliveryFee || 0), 0);

  const monthlyEarnings = completedDeliveries
    .filter(o => {
      const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
      return timeMs >= monthStart;
    })
    .reduce((sum, o) => sum + (o.deliveryFee || 0), 0);

  const totalEarningsAllTime = completedDeliveries.reduce((sum, o) => sum + (o.deliveryFee || 0), 0);

  // Average Delivery Time
  let totalTimeMs = 0;
  let timedDeliveriesCount = 0;
  
  completedDeliveries.forEach(o => {
    const pickedUp = o.timeline?.pickedUpAt?.toMillis?.() || o.timeline?.acceptedAt?.toMillis?.();
    const delivered = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.();
    if (pickedUp && delivered && delivered > pickedUp) {
      totalTimeMs += (delivered - pickedUp);
      timedDeliveriesCount++;
    }
  });

  const averageTimeMin = timedDeliveriesCount > 0 
    ? Math.round(totalTimeMs / timedDeliveriesCount / 60000) 
    : 22; // Fallback to 22 mins avg

  // Filtered deliveries based on active tab
  const filteredDeliveries = useMemo(() => {
    if (filter === 'today') {
      return completedDeliveries.filter(o => {
        const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
        return timeMs >= dayStart;
      });
    }
    if (filter === 'week') {
      return completedDeliveries.filter(o => {
        const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
        return timeMs >= weekStart;
      });
    }
    if (filter === 'month') {
      return completedDeliveries.filter(o => {
        const timeMs = o.timeline?.deliveredAt?.toMillis?.() || o.updatedAt?.toMillis?.() || Date.now();
        return timeMs >= monthStart;
      });
    }
    return completedDeliveries;
  }, [completedDeliveries, filter, dayStart, weekStart, monthStart]);

  return (
    <div className="space-y-5 text-left text-white select-none animate-fadeIn">
      {/* Header */}
      <div>
        <div className="flex items-center gap-1.5 text-xs text-blue-400 font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Earnings & Settlements</span>
        </div>
        <h2 className="text-xl font-black text-white mt-0.5 tracking-tight">Financial Overview</h2>
        <p className="text-xs text-slate-400 font-medium">Track your completed delivery payouts & performance.</p>
      </div>

      {/* Hero Payout Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-950/60 via-slate-900 to-slate-950 border border-emerald-500/30 p-5 shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Lifetime Payout Recorded
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {completedDeliveries.length} Completed Runs
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-white font-mono tracking-tight">
            {formatCurrency(totalEarningsAllTime, currency)}
          </span>
          <span className="text-xs font-semibold text-emerald-400">Total earned</span>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-blue-400" />
            <span>Today's take: <strong className="text-white font-mono">{formatCurrency(todayEarnings, currency)}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>7-day take: <strong className="text-white font-mono">{formatCurrency(weeklyEarnings, currency)}</strong></span>
          </div>
        </div>
      </div>

      {/* Grid of stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          title="Today's Take"
          value={formatCurrency(todayEarnings, currency)}
          description="Settled today"
          icon={<DollarSign className="w-5 h-5" />}
          color="green"
        />
        <StatCard
          title="This Week"
          value={formatCurrency(weeklyEarnings, currency)}
          description="Last 7 rolling days"
          icon={<TrendingUp className="w-5 h-5" />}
          color="blue"
        />
        <StatCard
          title="This Month"
          value={formatCurrency(monthlyEarnings, currency)}
          description="Last 30 rolling days"
          icon={<DollarSign className="w-5 h-5" />}
          color="purple"
        />
        <StatCard
          title="Avg Speed"
          value={`${averageTimeMin} min`}
          description="Pickup to delivery"
          icon={<Clock className="w-5 h-5" />}
          color="amber"
        />
      </div>

      {/* Recent payouts section with filter pills */}
      <div className="space-y-3.5 pt-1">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">
            Delivery History ({filteredDeliveries.length})
          </h4>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: `All (${completedDeliveries.length})` },
            { id: 'today', label: "Today" },
            { id: 'week', label: "This Week" },
            { id: 'month', label: "This Month" },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition active:scale-95 ${
                filter === tab.id
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 border border-blue-500'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        
        {filteredDeliveries.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-slate-800/80 border border-slate-700/60 flex items-center justify-center mx-auto text-slate-400">
              <Bike className="w-5 h-5" />
            </div>
            <p className="text-white font-bold text-xs">No delivery payouts found</p>
            <p className="text-slate-400 text-[11px]">
              {filter === 'all' 
                ? 'Completed orders and their payouts will be listed here.'
                : 'No deliveries recorded for this selected time range.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 w-full">
            {filteredDeliveries.map(order => (
              <EarningsCard
                key={order.id}
                order={order}
                currency={currency}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}