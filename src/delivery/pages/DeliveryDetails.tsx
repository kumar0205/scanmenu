import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getRestaurantDetails, updateDeliveryStatus } from '../firebase/riderDb';
import { Timeline as OrderTimeline } from '../components/Timeline';
import type { Order } from '../../types';
import type { DeliveryBoy } from '../types';
import { formatCurrency } from '../../utils/formatters';
import { 
  ArrowLeft, 
  Phone, 
  CheckCircle, 
  Navigation, 
  Loader2, 
  ShoppingBag, 
  MessageSquare, 
  ExternalLink,
  Store,
  MapPin,
  Copy,
  Check,
  Bike,
  QrCode as QrIcon,
  Banknote,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import QRCode from 'qrcode';

interface DeliveryDetailsProps {
  profile: DeliveryBoy | null;
  myOrders: Order[];
  currency: string;
}

export default function DeliveryDetails({ profile, myOrders, currency }: DeliveryDetailsProps) {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const locationState = useLocation().state as { restaurantId?: string } | undefined;
  
  const [restaurant, setRestaurant] = useState<any>(null);
  const [updating, setUpdating] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi'>('cash');
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const order = myOrders.find(o => o.id === orderId);
  const restaurantId = orderId ? (order as any)?.restaurantId || (locationState?.restaurantId || '') : '';

  useEffect(() => {
    if (!restaurantId) return;
    getRestaurantDetails(restaurantId)
      .then(res => {
        if (res) setRestaurant(res);
      })
      .catch(err => console.error('Error fetching restaurant details:', err));
  }, [restaurantId]);

  useEffect(() => {
    if (!profile?.upiId || !order) {
      setQrCodeUrl('');
      return;
    }

    const cleanName = encodeURIComponent(profile.name || 'Rider');
    // Include amount and order note in UPI URI for 1-tap exact payment in GPay/PhonePe
    const upiLink = `upi://pay?pa=${profile.upiId}&pn=${cleanName}&am=${order.totalAmount}&cu=INR&tn=Order%20${encodeURIComponent(order.dailyOrderId || order.id.slice(0, 6))}`;

    QRCode.toDataURL(upiLink, { margin: 1, width: 220 })
      .then(url => setQrCodeUrl(url))
      .catch(err => console.error('Error generating Rider UPI QR code:', err));
  }, [profile, order]);

  if (!profile) return null;

  if (!order) {
    return (
      <div className="text-center py-20 text-slate-400 space-y-4 text-left">
        <p className="text-sm">Order details not found or you do not have permission to view it.</p>
        <button 
          onClick={() => navigate('/admin/rider')}
          className="text-xs font-bold text-blue-400 border border-blue-500/30 px-4 py-2 rounded-xl hover:bg-blue-500/10 transition"
        >
          Back to Rider Home
        </button>
      </div>
    );
  }

  const itemsCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  
  async function handleStatusTransition() {
    if (!restaurantId || !order || !profile) return;
    
    setUpdating(true);
    const nextStatus = order.status === 'ready' ? 'out_for_delivery' : 'delivered';
    
    try {
      await updateDeliveryStatus(
        restaurantId, 
        order.id, 
        nextStatus, 
        profile.uid, 
        order.deliveryFee || 0,
        nextStatus === 'delivered' ? paymentMode : undefined
      );
      toast.success(nextStatus === 'out_for_delivery' ? 'Status updated: Out for Delivery!' : 'Delivery completed successfully!');
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to update status');
    } finally {
      setUpdating(false);
    }
  }

  function handleCustomerMapsRedirect() {
    if (!order?.address) return;
    const q = `${order.address.address}, ${order.address.street || ''}, ${order.address.town}`;
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`, '_blank');
  }

  function handleRestaurantMapsRedirect() {
    if (!restaurant?.address) return;
    const q = `${restaurant.name || 'Restaurant'}, ${restaurant.address}`;
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`, '_blank');
  }

  function copyAddressToClipboard() {
    if (!order?.address) return;
    const full = `${order.address.name}, ${order.address.address}, ${order.address.street || ''}, ${order.address.town} (Ph: ${order.address.phone})`;
    navigator.clipboard.writeText(full);
    setCopiedAddress(true);
    toast.success('Address copied to clipboard');
    setTimeout(() => setCopiedAddress(false), 2000);
  }

  function copyUpiId() {
    if (!profile?.upiId) return;
    navigator.clipboard.writeText(profile.upiId);
    setCopiedUpi(true);
    toast.success('UPI ID copied');
    setTimeout(() => setCopiedUpi(false), 2000);
  }

  const isReady = order.status === 'ready';
  const isTransit = order.status === 'out_for_delivery';
  const isDelivered = order.status === 'delivered' || order.status === 'completed';

  return (
    <div className="space-y-4 text-left text-slate-100 select-none pb-12 animate-fadeIn">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(-1)}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 transition active:scale-95"
            aria-label="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-white">Order Details</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                #{order.dailyOrderId || order.id.slice(0, 6)}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono">ID: {order.id}</p>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center">
          {isReady && (
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
              Ready for Pickup
            </span>
          )}
          {isTransit && (
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
              In Transit
            </span>
          )}
          {isDelivered && (
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              Delivered
            </span>
          )}
        </div>
      </div>

      {/* 3-Step Live Delivery Visual Progress Tracker */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between relative">
          {/* Track line behind steps */}
          <div className="absolute left-6 right-6 top-3 h-0.5 bg-slate-800 z-0" />
          <div 
            className="absolute left-6 top-3 h-0.5 bg-gradient-to-r from-blue-500 to-emerald-500 z-0 transition-all duration-500"
            style={{ 
              width: isDelivered ? 'calc(100% - 3rem)' : isTransit ? '50%' : '0%' 
            }}
          />

          {/* Step 1: Ready */}
          <div className="flex flex-col items-center gap-1.5 z-10">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              isReady || isTransit || isDelivered 
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/40 ring-4 ring-slate-900' 
                : 'bg-slate-800 text-slate-500'
            }`}>
              <Store className="w-3.5 h-3.5" />
            </div>
            <span className={`text-[10px] font-bold ${isReady || isTransit || isDelivered ? 'text-white' : 'text-slate-500'}`}>
              Pickup
            </span>
          </div>

          {/* Step 2: In Transit */}
          <div className="flex flex-col items-center gap-1.5 z-10">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              isTransit || isDelivered 
                ? 'bg-blue-500 text-white shadow-md shadow-blue-500/40 ring-4 ring-slate-900' 
                : 'bg-slate-800 text-slate-500'
            }`}>
              <Bike className="w-3.5 h-3.5" />
            </div>
            <span className={`text-[10px] font-bold ${isTransit || isDelivered ? 'text-white' : 'text-slate-500'}`}>
              On Route
            </span>
          </div>

          {/* Step 3: Delivered */}
          <div className="flex flex-col items-center gap-1.5 z-10">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              isDelivered 
                ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/40 ring-4 ring-slate-900' 
                : 'bg-slate-800 text-slate-500'
            }`}>
              <Check className="w-3.5 h-3.5" />
            </div>
            <span className={`text-[10px] font-bold ${isDelivered ? 'text-emerald-400 font-extrabold' : 'text-slate-500'}`}>
              Delivered
            </span>
          </div>
        </div>
      </div>

      {/* Route Cards: Restaurant Pickup & Customer Drop-off */}
      <div className="space-y-3">
        {/* Pickup Restaurant Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-blue-400 text-xs font-bold uppercase tracking-wider">
              <Store className="w-3.5 h-3.5" />
              <span>Step 1: Pickup Location</span>
            </div>
            {restaurant?.phone && (
              <a 
                href={`tel:${restaurant.phone}`}
                className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500/20 transition active:scale-95"
                title="Call Restaurant"
              >
                <Phone className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div className="flex items-start gap-3">
            {restaurant?.logoUrl ? (
              <img 
                src={restaurant.logoUrl} 
                alt={restaurant.name} 
                className="w-12 h-12 rounded-xl object-cover border border-slate-700/60 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-slate-400 shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="text-white font-extrabold text-sm">{restaurant?.name || 'Restaurant'}</h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed mt-0.5">{restaurant?.address || 'Kitchen address'}</p>
              {restaurant?.phone && (
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">Ph: {restaurant.phone}</p>
              )}
            </div>
          </div>

          {restaurant?.address && (
            <button
              onClick={handleRestaurantMapsRedirect}
              className="w-full bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/60 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-98"
            >
              <Navigation className="w-3.5 h-3.5 text-blue-400" />
              <span>Navigate to Restaurant in Maps</span>
              <ExternalLink className="w-3 h-3 text-slate-400 ml-1" />
            </button>
          )}
        </div>

        {/* Drop-off Customer Card */}
        {order.address && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" />
                <span>Step 2: Customer Destination</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={copyAddressToClipboard}
                  className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 transition active:scale-95"
                  title="Copy Address"
                >
                  {copiedAddress ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <a 
                  href={`tel:${order.address.phone}`}
                  className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 transition active:scale-95"
                  title="Call Customer"
                >
                  <Phone className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="space-y-1">
              <h4 className="text-white font-black text-sm">{order.address.name}</h4>
              <p className="text-xs text-slate-300 font-medium leading-relaxed">
                {order.address.address}, {order.address.street}
              </p>
              {order.address.landmark && (
                <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-lg mt-1 font-semibold">
                  <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>Landmark: {order.address.landmark}</span>
                </div>
              )}
              <p className="text-xs text-slate-400 font-bold mt-1">{order.address.town}</p>
            </div>

            <button
              onClick={handleCustomerMapsRedirect}
              className="w-full bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-98"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Start Google Maps Navigation</span>
              <ExternalLink className="w-3 h-3 ml-1" />
            </button>
          </div>
        )}
      </div>

      {/* Special Delivery Note Alert */}
      {order.note && (
        <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5 text-xs flex gap-2.5 items-start">
          <MessageSquare className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-amber-400 font-black text-[11px] uppercase tracking-wider block">Customer Delivery Instruction</span>
            <p className="text-slate-200 font-medium leading-relaxed">{order.note}</p>
          </div>
        </div>
      )}

      {/* Order Items Breakdown */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <h4 className="text-xs font-black text-white uppercase tracking-wider">
            Order Items ({itemsCount})
          </h4>
          <span className="text-[10px] text-slate-400 font-medium">Verify before pickup</span>
        </div>

        <div className="space-y-2">
          {order.items.map((item, i) => (
            <div key={i} className="flex justify-between items-center text-xs py-1 border-b border-slate-800/40 last:border-0">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-sm shrink-0 ${item.isVeg ? 'bg-emerald-400' : 'bg-red-400'}`} />
                <span className="text-slate-200 font-bold">{item.qty} × {item.name}</span>
              </div>
              <span className="text-slate-400 font-bold font-mono">
                {currency}{item.price * item.qty}
              </span>
            </div>
          ))}
        </div>

        {/* Pricing Summary */}
        <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-400 font-medium">
            <span>Item Subtotal</span>
            <span className="font-mono">{currency}{order.subtotal ?? (order.totalAmount - (order.deliveryFee || 0) - (order.platformFee || 0) - (order.taxes || 0))}</span>
          </div>
          {order.deliveryFee !== undefined && order.deliveryFee > 0 && (
            <div className="flex justify-between text-slate-400 font-medium">
              <span>Delivery Fee</span>
              <span className="font-mono text-emerald-400 font-bold">{currency}{order.deliveryFee}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-black text-white pt-2 border-t border-slate-800">
            <span>Customer Grand Total</span>
            <span className="text-emerald-400 font-mono text-base">
              {formatCurrency(order.totalAmount, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Payment Collection Section (only when out_for_delivery) */}
      {isTransit && (
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-emerald-500/30 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5" />
                <span>Collect Payment at Doorstep</span>
              </span>
              <h3 className="text-sm font-black text-white mt-0.5">Payment Method</h3>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Amount Due</span>
              <span className="text-base font-black text-emerald-400 font-mono">
                {formatCurrency(order.totalAmount, currency)}
              </span>
            </div>
          </div>

          {/* Payment Method Switcher */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentMode('cash')}
              className={`p-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition active:scale-98 ${
                paymentMode === 'cash'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 font-black shadow-md shadow-emerald-500/10'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Cash on Hand</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMode('upi')}
              className={`p-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition active:scale-98 ${
                paymentMode === 'upi'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 font-black shadow-md shadow-emerald-500/10'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <QrIcon className="w-4 h-4" />
              <span>UPI / QR Scan</span>
            </button>
          </div>

          {/* UPI QR Display */}
          {paymentMode === 'upi' && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center gap-3 animate-fadeIn">
              {profile?.upiId ? (
                <>
                  <div className="bg-white p-3 rounded-2xl shadow-xl border border-slate-200">
                    {qrCodeUrl ? (
                      <img 
                        src={qrCodeUrl} 
                        alt="UPI Payment QR" 
                        className="w-[180px] h-[180px] object-contain rounded-lg" 
                      />
                    ) : (
                      <div className="w-[180px] h-[180px] flex items-center justify-center text-slate-400">
                        <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                      </div>
                    )}
                  </div>
                  
                  <div className="text-center space-y-1 w-full max-w-xs">
                    <span className="text-[10px] text-emerald-400 font-black tracking-wider uppercase block">
                      Scan with GPay • PhonePe • Paytm
                    </span>
                    <div className="flex items-center justify-center gap-1.5 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
                      <span className="text-xs font-bold text-slate-200 font-mono truncate">{profile.upiId}</span>
                      <button 
                        type="button"
                        onClick={copyUpiId}
                        className="text-slate-400 hover:text-white p-1"
                        title="Copy UPI ID"
                      >
                        {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400">Receiver: {profile.name}</p>
                  </div>
                </>
              ) : (
                <div className="text-center py-4 space-y-2">
                  <p className="text-amber-400 font-bold text-xs">UPI ID Not Configured</p>
                  <p className="text-[11px] text-slate-400 max-w-[240px] leading-relaxed mx-auto">
                    Add your UPI ID in Profile settings to enable instant customer QR payments.
                  </p>
                  <button
                    onClick={() => navigate('/admin/rider/profile')}
                    className="text-xs font-bold text-blue-400 underline"
                  >
                    Set UPI ID now
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Timeline Accordion */}
      <OrderTimeline order={order} />

      {/* Bottom Sticky Action Bar */}
      {!isDelivered && (
        <div className="sticky bottom-20 z-20 pt-2 pb-1">
          <button
            onClick={handleStatusTransition}
            disabled={updating}
            className={`w-full py-4 px-6 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-2xl transition active:scale-98 min-h-[52px] ${
              isReady 
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/30' 
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/30'
            }`}
          >
            {updating ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isReady ? (
              <>
                <Bike className="w-5 h-5" />
                <span>Confirm Pickup & Start Delivery ➔</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                <span>Payment Collected & Order Delivered ✓</span>
              </>
            )}
          </button>
        </div>
      )}

      {isDelivered && (
        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-4 text-center space-y-1">
          <div className="flex items-center justify-center gap-1.5 text-emerald-400 font-black text-sm">
            <CheckCircle className="w-4 h-4" />
            <span>Delivery Completed Successfully</span>
          </div>
          <p className="text-xs text-slate-400">
            Earnings of {formatCurrency(order.deliveryFee || 0, currency)} have been recorded to your account.
          </p>
        </div>
      )}
    </div>
  );
}