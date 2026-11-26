import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useRiderData } from '../hooks/useRiderData';
import Home from './Home';
import AvailableOrders from './AvailableOrders';
import MyDeliveries from './MyDeliveries';
import DeliveryDetails from './DeliveryDetails';
import Earnings from './Earnings';
import Profile from './Profile';
import { 
  Home as HomeIcon, 
  ClipboardList, 
  Truck, 
  DollarSign, 
  User, 
  Loader2,
  MapPin,
  ShieldCheck
} from 'lucide-react';

export default function RiderApp() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    profile,
    availableOrders,
    myOrders,
    loading
  } = useRiderData();

  const currency = '₹';

  if (loading) {
    return (
      <div className="min-h-screen bg-premium-bg flex items-center justify-center p-6 text-left">
        <div className="space-y-4 w-full max-w-sm text-center">
          <div className="relative w-14 h-14 mx-auto">
            <div className="absolute inset-0 rounded-2xl bg-blue-500/20 animate-ping" />
            <div className="relative w-14 h-14 rounded-2xl bg-slate-900 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-xl">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white tracking-wide">Connecting Rider Network</h3>
            <p className="text-xs text-slate-400">Syncing live dispatch & active tasks...</p>
          </div>
        </div>
      </div>
    );
  }

  // Count active tasks for footer badge
  const activeTasksCount = myOrders.filter(o => o.status === 'ready' || o.status === 'out_for_delivery').length;
  const availableCount = profile?.isOnline ? availableOrders.length : 0;
  const currentPath = location.pathname;

  const navItems = [
    { 
      path: '/admin/rider', 
      label: 'Home', 
      icon: <HomeIcon className="w-5 h-5" />,
      exact: true
    },
    { 
      path: '/admin/rider/available', 
      label: 'Available', 
      icon: <ClipboardList className="w-5 h-5" />, 
      badge: availableCount,
      badgeColor: 'bg-emerald-500 text-slate-950 font-black',
      pulse: availableCount > 0
    },
    { 
      path: '/admin/rider/my-deliveries', 
      label: 'Deliveries', 
      icon: <Truck className="w-5 h-5" />, 
      badge: activeTasksCount,
      badgeColor: 'bg-blue-500 text-white font-black',
      pulse: activeTasksCount > 0
    },
    { 
      path: '/admin/rider/earnings', 
      label: 'Earnings', 
      icon: <DollarSign className="w-5 h-5" /> 
    },
    { 
      path: '/admin/rider/profile', 
      label: 'Profile', 
      icon: <User className="w-5 h-5" /> 
    }
  ];

  return (
    <div className="bg-premium-bg min-h-screen text-premium-text font-sans flex flex-col items-center select-none pb-28">
      {/* Top Mobile Status Header */}
      <header className="w-full max-w-md sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black tracking-tight text-white">ScanMenu</span>
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-md bg-blue-500/20 text-blue-400 border border-blue-500/30">
                Rider
              </span>
            </div>
            {profile?.currentTown && (
              <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                <MapPin className="w-2.5 h-2.5 text-slate-400" />
                <span>{profile.currentTown}</span>
              </div>
            )}
          </div>
        </div>

        {/* Status Pill Indicator */}
        <div 
          onClick={() => navigate('/admin/rider/profile')}
          className="flex items-center gap-2 cursor-pointer py-1 px-2.5 rounded-full bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition"
        >
          <div className="relative flex items-center justify-center">
            {profile?.isOnline ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute" />
                <span className="w-2 h-2 rounded-full bg-emerald-400 relative" />
              </>
            ) : (
              <span className="w-2 h-2 rounded-full bg-slate-500" />
            )}
          </div>
          <span className="text-[10px] font-bold text-slate-300">
            {profile?.isOnline ? 'Online' : 'Offline'}
          </span>
          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-md p-4 sm:p-5 flex-1 flex flex-col justify-start">
        <Routes>
          <Route 
            index 
            element={
              <Home 
                profile={profile} 
                myOrders={myOrders} 
                currency={currency} 
              />
            } 
          />
          <Route 
            path="available" 
            element={
              <AvailableOrders 
                profile={profile} 
                availableOrders={availableOrders} 
                currency={currency} 
              />
            } 
          />
          <Route 
            path="my-deliveries" 
            element={
              <MyDeliveries 
                profile={profile} 
                myOrders={myOrders} 
                currency={currency} 
              />
            } 
          />
          <Route 
            path="delivery/:orderId" 
            element={
              <DeliveryDetails 
                profile={profile} 
                myOrders={myOrders} 
                currency={currency} 
              />
            } 
          />
          <Route 
            path="earnings" 
            element={
              <Earnings 
                profile={profile} 
                myOrders={myOrders} 
                currency={currency} 
              />
            } 
          />
          <Route 
            path="profile" 
            element={
              <Profile 
                profile={profile} 
              />
            } 
          />
        </Routes>
      </main>

      {/* Bottom Mobile Floating Navigation Bar */}
      <nav 
        aria-label="Rider Navigation" 
        className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/90 border-t border-slate-800/80 px-2 py-2 max-w-md mx-auto backdrop-blur-2xl shadow-2xl pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="flex justify-around items-center">
          {navItems.map((item, idx) => {
            const isActive = item.exact 
              ? currentPath === item.path 
              : currentPath === item.path || currentPath.startsWith(item.path + '/');

            return (
              <button
                key={idx}
                onClick={() => navigate(item.path)}
                className={`relative flex flex-col items-center gap-1 py-1.5 px-3 rounded-2xl transition-all duration-200 min-h-[48px] justify-center active:scale-95 ${
                  isActive 
                    ? 'text-blue-400 font-bold bg-blue-500/10 shadow-sm' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {/* Badge Counter */}
                  {!!item.badge && item.badge > 0 && (
                    <span className={`absolute -top-1.5 -right-2 text-[9px] px-1.5 py-0.2 rounded-full min-w-[16px] text-center shadow-lg ${item.badgeColor} ${item.pulse ? 'animate-bounce' : ''}`}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] tracking-wide uppercase font-bold select-none ${isActive ? 'text-blue-400' : 'text-slate-400'}`}>
                  {item.label}
                </span>

                {/* Active Indicator Underline Dot */}
                {isActive && (
                  <span className="w-1 h-1 rounded-full bg-blue-400 absolute bottom-1 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
