import { useState, useEffect } from 'react';
import { FilterBar, type SortType } from '../components/FilterBar';
import { OrderCard } from '../components/OrderCard';
import { getRestaurantDetails, updateRiderOnlineStatus } from '../firebase/riderDb';
import type { Order } from '../../types';
import type { DeliveryBoy } from '../types';
import { Power, RotateCcw, Radio } from 'lucide-react';
import toast from 'react-hot-toast';

interface AvailableOrdersProps {
  profile: DeliveryBoy | null;
  availableOrders: Order[];
  currency: string;
}

export default function AvailableOrders({ profile, availableOrders, currency }: AvailableOrdersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTown, setSelectedTown] = useState('');
  const [sortBy, setSortBy] = useState<SortType>('newest');
  const [restaurantCache, setRestaurantCache] = useState<Record<string, any>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Simple tick to trigger re-renders for hybrid dispatch timers
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(timer);
  }, []);

  // Fetch and cache restaurant configs to filter by delivery configuration
  useEffect(() => {
    const uniqueIds = Array.from(new Set(availableOrders.map(o => (o as any).restaurantId).filter(Boolean)));
    
    uniqueIds.forEach(id => {
      if (restaurantCache[id] !== undefined) return;
      
      getRestaurantDetails(id)
        .then(res => {
          setRestaurantCache(prev => ({ ...prev, [id]: res || null }));
        })
        .catch(err => {
          console.error('Error caching restaurant details:', err);
          setRestaurantCache(prev => ({ ...prev, [id]: null }));
        });
    });
  }, [availableOrders]);

  if (!profile) return null;

  async function handleGoOnline() {
    if (!profile) return;
    try {
      await updateRiderOnlineStatus(profile.uid, true);
      toast.success('You are now ONLINE and ready for deliveries!');
    } catch {
      toast.error('Failed to update online status');
    }
  }

  function handleManualRefresh() {
    setIsRefreshing(true);
    setTick(t => t + 1);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success('Deliveries refreshed');
    }, 600);
  }

  if (!profile.isOnline) {
    return (
      <div className="space-y-4 text-left">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 tracking-tight">Available Deliveries</h2>
          <p className="text-xs text-slate-400 mt-0.5">Find nearby ready deliveries to dispatch.</p>
        </div>

        <div className="text-center py-12 px-6 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4 shadow-lg shadow-black/20">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto">
            <Power className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-slate-100 font-extrabold text-base">You are currently Offline</h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed mt-1">
              Switch your status to <strong className="text-emerald-400 font-bold">ONLINE</strong> to search, view, and accept nearby delivery tasks.
            </p>
          </div>
          <button
            onClick={handleGoOnline}
            className="bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-extrabold text-xs px-6 py-3 rounded-xl transition shadow-md shadow-emerald-950/20 inline-flex items-center gap-2"
          >
            <Radio className="w-4 h-4 animate-pulse" />
            Go Online Now
          </button>
        </div>
      </div>
    );
  }

  // Filter orders by restaurant delivery setting & search query & town
  const validOrders = availableOrders.filter(order => {
    // Exclude stale orders older than 24 hours
    const orderTime = order.createdAt?.toMillis?.() || order.timeline?.orderedAt?.toMillis?.() || Date.now();
    if (Date.now() - orderTime > 24 * 60 * 60 * 1000) {
      return false;
    }

    const restaurantId = (order as any).restaurantId || '';
    const restaurant = restaurantCache[restaurantId];
    
    if (restaurant === null) return false;
    if (restaurant) {
      const deliveryEnabled = restaurant.settings?.ordering?.delivery !== false;
      if (!deliveryEnabled) return false;

      // Reconcile manual / hybrid assignment modes
      const isManual = restaurant.settings?.ordering?.manualRiderAssignment;
      let mode = restaurant.settings?.ordering?.assignmentMode || 'self';
      if (isManual === false && mode === 'owner') {
        mode = 'self';
      }

      if (mode === 'owner') {
        if ((order as any).broadcastRiderClaim === true) {
          // Allowed immediately
        } else {
          // If unassigned & ready for > 60 seconds, allow riders to self-claim
          const readyAt = order.timeline?.readyAt?.toMillis?.() || order.createdAt?.toMillis?.() || Date.now();
          const secondsElapsed = (Date.now() - readyAt) / 1000;
          if (secondsElapsed < 60) {
            return false;
          }
        }
      }
      if (mode === 'hybrid') {
        if ((order as any).broadcastRiderClaim === true) {
          // Allowed immediately
        } else {
          const readyAt = order.timeline?.readyAt?.toMillis?.() || order.createdAt?.toMillis?.() || Date.now();
          const secondsElapsed = (Date.now() - readyAt) / 1000;
          if (secondsElapsed < 30) {
            return false;
          }
        }
      }
    }

    // Search query matches restaurant name, customer name, town, or order ID
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const restName = restaurant?.name?.toLowerCase() || '';
      const orderId = order.id.toLowerCase();
      const dailyId = String(order.dailyOrderId || '');
      const custName = order.customerName?.toLowerCase() || order.address?.name?.toLowerCase() || '';
      const town = order.address?.town?.toLowerCase() || '';
      if (!restName.includes(q) && !orderId.includes(q) && !dailyId.includes(q) && !custName.includes(q) && !town.includes(q)) {
        return false;
      }
    }

    // Town filter
    if (selectedTown && order.address?.town !== selectedTown) {
      return false;
    }

    return true;
  });

  // Extract unique towns for filter list
  const towns = Array.from(
    new Set(
      availableOrders
        .map(o => o.address?.town)
        .filter(Boolean)
    )
  ) as string[];

  // Sort orders
  const sortedOrders = [...validOrders].sort((a, b) => {
    const timeA = a.timeline?.readyAt?.toMillis?.() || a.createdAt?.toMillis?.() || Date.now();
    const timeB = b.timeline?.readyAt?.toMillis?.() || b.createdAt?.toMillis?.() || Date.now();

    if (sortBy === 'oldest_ready') {
      return timeA - timeB;
    }
    if (sortBy === 'highest_value') {
      return b.totalAmount - a.totalAmount;
    }
    if (sortBy === 'nearest') {
      return timeB - timeA;
    }
    return timeB - timeA;
  });

  return (
    <div className="space-y-4 text-left">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-100 tracking-tight">Available Deliveries</h2>
            {sortedOrders.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-extrabold font-mono">
                {sortedOrders.length} READY
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Find nearby ready deliveries to dispatch.</p>
        </div>

        <button
          onClick={handleManualRefresh}
          disabled={isRefreshing}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 transition"
          title="Refresh orders"
          aria-label="Refresh orders"
        >
          <RotateCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
        </button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedTown={selectedTown}
        onTownChange={setSelectedTown}
        towns={towns}
        sortBy={sortBy}
        onSortChange={setSortBy}
      />

      {/* Empty State vs List */}
      {sortedOrders.length === 0 ? (
        <div className="text-center py-16 px-6 bg-slate-900/60 border border-slate-800/80 rounded-2xl space-y-3.5 shadow-sm">
          <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping opacity-60" />
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700/80 flex items-center justify-center text-emerald-400 shadow-inner">
              <Radio className="w-7 h-7 animate-pulse" />
            </div>
          </div>
          <div>
            <h4 className="text-slate-100 font-extrabold text-sm tracking-tight">
              {searchQuery || selectedTown ? 'No matching deliveries' : 'Searching for ready orders...'}
            </h4>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
              {searchQuery || selectedTown 
                ? 'Try clearing your search query or town filter.' 
                : 'New delivery orders will appear here automatically as soon as kitchen chefs mark them ready.'}
            </p>
          </div>
          {(searchQuery || selectedTown) && (
            <button
              onClick={() => { setSearchQuery(''); setSelectedTown(''); }}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 hover:bg-slate-750 transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {sortedOrders.map(order => (
            <OrderCard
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
