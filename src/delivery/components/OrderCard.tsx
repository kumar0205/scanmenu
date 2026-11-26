import { useEffect, useState } from 'react';
import { getRestaurantDetails, acceptDeliveryOrder } from '../firebase/riderDb';
import type { Order } from '../../types';
import { formatTimeAgo, formatCurrency } from '../../utils/formatters';
import { MapPin, Store, Clock, Loader2, ArrowRight, Utensils } from 'lucide-react';
import toast from 'react-hot-toast';

interface OrderCardProps {
  order: Order & { restaurantId?: string };
  riderUid: string;
  onAccepted?: () => void;
  currency: string;
}

export function OrderCard({ order, riderUid, onAccepted, currency }: OrderCardProps) {
  const [restaurant, setRestaurant] = useState<any>(null);
  const [accepting, setAccepting] = useState(false);
  const restaurantId = order.restaurantId || '';

  useEffect(() => {
    if (!restaurantId) return;
    getRestaurantDetails(restaurantId)
      .then(res => {
        if (res) setRestaurant(res);
      })
      .catch(err => console.error('Error fetching restaurant details:', err));
  }, [restaurantId]);

  const itemsCount = order.items?.reduce((sum, item) => sum + item.qty, 0) || 0;
  const deliveryFee = order.deliveryFee || 0;
  const readyTime = order.timeline?.readyAt || order.createdAt;

  async function handleAccept() {
    if (!restaurantId) return;
    setAccepting(true);
    try {
      await acceptDeliveryOrder(restaurantId, order.id, riderUid);
      toast.success('Pickup accepted! Drive safely.');
      if (onAccepted) onAccepted();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to accept order');
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-4.5 flex flex-col gap-3.5 text-left transition duration-200 shadow-lg shadow-black/20 select-none">
      {/* Header: Order ID + Payout Badge */}
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-mono font-bold">
              #{order.dailyOrderId || order.id.slice(0, 6)}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
              <Clock className="w-3 h-3 text-emerald-400" />
              <span>Ready {formatTimeAgo(readyTime)}</span>
            </span>
          </div>
        </div>

        {/* Earning Payout Pill */}
        <div className="px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-extrabold text-xs flex items-center gap-1 font-mono">
          <span>+{formatCurrency(deliveryFee, currency)}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400/80">Payout</span>
        </div>
      </div>

      {/* Visual Route (Pickup -> Drop-off) */}
      <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3 relative">
        {/* Route Line */}
        <div className="absolute left-[23px] top-[26px] bottom-[26px] w-0.5 border-l border-dashed border-slate-700 pointer-events-none" />

        {/* 1. Pickup (Restaurant) */}
        <div className="flex items-start gap-3 relative z-10">
          <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
            <Store className="w-3 h-3" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Pickup Restaurant
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Bill: {formatCurrency(order.totalAmount, currency)}
              </span>
            </div>
            <h4 className="text-slate-100 font-bold text-sm truncate leading-tight mt-0.5">
              {restaurant?.name || 'Loading restaurant...'}
            </h4>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {restaurant?.address || 'Pickup location'}
            </p>
          </div>
        </div>

        {/* 2. Drop-off (Customer) */}
        <div className="flex items-start gap-3 relative z-10">
          <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/40 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
            <MapPin className="w-3 h-3" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block">
              Deliver To
            </span>
            <h4 className="text-slate-100 font-bold text-sm truncate leading-tight mt-0.5">
              {order.address?.name || order.customerName}
            </h4>
            <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
              {order.address ? `${order.address.address}, ${order.address.street || ''} (${order.address.town})` : 'Delivery address'}
            </p>
            {order.address?.landmark && (
              <p className="text-[10px] text-amber-400/90 italic mt-0.5">
                Near: {order.address.landmark}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Items Preview */}
      <div className="flex items-center justify-between text-xs px-1 text-slate-400">
        <div className="flex items-center gap-1.5 font-medium truncate max-w-[240px]">
          <Utensils className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">
            {order.items?.map(i => `${i.qty}x ${i.name}`).join(', ') || `${itemsCount} Items`}
          </span>
        </div>
        <span className="text-slate-400 font-semibold shrink-0">
          {itemsCount} items
        </span>
      </div>

      {/* Accept CTA Button */}
      <button
        onClick={handleAccept}
        disabled={accepting}
        className="w-full bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-50 text-slate-950 font-extrabold text-xs py-3 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow-md shadow-emerald-950/20 min-h-[44px]"
      >
        {accepting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
            <span>Accepting Task...</span>
          </>
        ) : (
          <>
            <span>Accept Delivery</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </div>
  );
}
