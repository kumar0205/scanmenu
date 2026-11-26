import { useEffect, useState } from 'react';
import { getRestaurantDetails, updateDeliveryStatus } from '../firebase/riderDb';
import type { Order } from '../../types';
import { StatusBadge } from './StatusBadge';
import { formatCurrency } from '../../utils/formatters';
import { MapPin, Phone, Store, Navigation, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

interface DeliveryCardProps {
  order: Order & { restaurantId?: string };
  riderUid: string;
  currency: string;
}

export function DeliveryCard({ order, riderUid, currency }: DeliveryCardProps) {
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [updating, setUpdating] = useState(false);
  const restaurantId = order.restaurantId || '';

  useEffect(() => {
    if (!restaurantId) return;
    getRestaurantDetails(restaurantId)
      .then(res => {
        if (res) setRestaurant(res);
      })
      .catch(err => console.error('Error fetching restaurant details:', err));
  }, [restaurantId]);

  async function handleStatusTransition(e: React.MouseEvent) {
    e.stopPropagation();
    if (!restaurantId) return;
    
    setUpdating(true);
    const nextStatus = order.status === 'ready' ? 'out_for_delivery' : 'delivered';
    
    try {
      await updateDeliveryStatus(restaurantId, order.id, nextStatus, riderUid, order.deliveryFee || 0);
      toast.success(nextStatus === 'out_for_delivery' ? 'Status updated: Out for Delivery!' : 'Delivery completed successfully!');
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to update status');
    } finally {
      setUpdating(false);
    }
  }

  function handleButtonClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (order.status === 'ready') {
      handleStatusTransition(e);
    } else {
      navigate(`/admin/rider/delivery/${order.id}`, { state: { restaurantId } });
    }
  }

  const isDelivered = order.status === 'delivered' || order.status === 'completed';

  return (
    <div 
      onClick={() => navigate(`/admin/rider/delivery/${order.id}`, { state: { restaurantId } })}
      className="bg-slate-900/90 border border-slate-800 hover:border-slate-750 rounded-2xl p-4.5 flex flex-col gap-3.5 text-left transition duration-200 cursor-pointer group active:scale-[0.99] shadow-lg shadow-black/20 select-none"
    >
      {/* Top Header */}
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-mono font-bold">
              #{order.dailyOrderId || order.id.slice(0, 6)}
            </span>
            <StatusBadge status={order.status} />
          </div>
          <h4 className="text-slate-100 font-bold text-sm mt-1.5 flex items-center gap-1.5 truncate">
            <Store className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{restaurant?.name || 'Restaurant'}</span>
          </h4>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Payout</span>
          <span className="text-sm font-extrabold text-emerald-400 font-mono">
            +{formatCurrency(order.deliveryFee || 0, currency)}
          </span>
        </div>
      </div>

      {/* Customer Delivery Info */}
      {order.address && (
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-blue-400" />
              <span>{order.address.name || order.customerName}</span>
            </div>
            {order.address.phone && (
              <a 
                href={`tel:${order.address.phone}`}
                onClick={(e) => e.stopPropagation()} 
                className="flex items-center gap-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 text-[10px] font-extrabold px-2.5 py-1 rounded-lg"
              >
                <Phone className="w-3 h-3" /> Call
              </a>
            )}
          </div>
          <p className="text-slate-400 leading-tight">
            {order.address.address}, {order.address.street || ''} ({order.address.town})
          </p>
        </div>
      )}

      {/* Bottom CTA Action Button */}
      <div className="flex gap-2 items-center">
        {!isDelivered ? (
          <button
            onClick={handleButtonClick}
            disabled={updating}
            className={`flex-1 font-extrabold text-xs py-3 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow-sm min-h-[44px] ${
              order.status === 'ready'
                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-950/30'
            }`}
          >
            {updating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : order.status === 'ready' ? (
              <>
                <Navigation className="w-4 h-4" />
                <span>Pickup & Start Delivery</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Deliver Order & Collect Payment</span>
              </>
            )}
          </button>
        ) : (
          <div className="w-full py-2.5 px-3 rounded-xl bg-slate-950/50 border border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Delivered Successfully
            </span>
            <span className="text-slate-300 font-mono">Bill: {formatCurrency(order.totalAmount, currency)}</span>
          </div>
        )}

        <div className="p-3 rounded-xl bg-slate-800 text-slate-400 group-hover:text-slate-200 transition">
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}
