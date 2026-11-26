import { useState } from 'react';
import { updateRiderOnlineStatus } from '../firebase/riderDb';
import toast from 'react-hot-toast';
import { Loader2, Power, Radio } from 'lucide-react';

interface OnlineToggleProps {
  uid: string;
  isOnline: boolean;
}

export function OnlineToggle({ uid, isOnline }: OnlineToggleProps) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    try {
      await updateRiderOnlineStatus(uid, !isOnline);
      toast.success(isOnline ? 'You are now OFFLINE' : 'You are now ONLINE and ready for deliveries!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to change online status');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`w-full p-4 rounded-2xl flex items-center justify-between border transition-all duration-200 text-left relative overflow-hidden select-none active:scale-[0.99] ${
        isOnline
          ? 'bg-gradient-to-r from-emerald-950/40 via-emerald-900/20 to-slate-900/60 border-emerald-500/40 shadow-lg shadow-emerald-950/30'
          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-400'
      }`}
    >
      <div className="flex items-center gap-3.5 z-10">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            isOnline
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'bg-slate-800 text-slate-400 border border-slate-700/60'
          }`}
        >
          {isOnline ? (
            <Radio className="w-5 h-5 animate-pulse" />
          ) : (
            <Power className="w-5 h-5" />
          )}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isOnline ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-500'
              }`}
            />
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
              Rider Status
            </span>
          </div>
          <h3
            className={`text-base font-extrabold tracking-tight mt-0.5 ${
              isOnline ? 'text-emerald-400' : 'text-slate-200'
            }`}
          >
            {isOnline ? 'ONLINE & ACTIVE' : 'OFFLINE'}
          </h3>
          <p className="text-[11px] text-slate-400 font-medium">
            {isOnline ? 'Ready to accept nearby deliveries' : 'Tap to go online & receive orders'}
          </p>
        </div>
      </div>

      <div className="z-10 pl-2">
        {loading ? (
          <div className="w-12 h-7 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
          </div>
        ) : (
          <div
            className={`w-12 h-7 rounded-full p-0.5 transition-colors duration-200 flex items-center ${
              isOnline ? 'bg-emerald-500 justify-end' : 'bg-slate-800 border border-slate-700 justify-start'
            }`}
          >
            <div className="w-6 h-6 rounded-full bg-white shadow-md transform transition-transform" />
          </div>
        )}
      </div>
    </button>
  );
}
