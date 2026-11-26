import { useState } from 'react';
import type { DeliveryBoy } from '../types';
import { 
  User, 
  Bike, 
  FileText, 
  MapPin, 
  CreditCard, 
  ShieldCheck, 
  Copy, 
  Check, 
  Award, 
  Clock 
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ProfileCardProps {
  profile: DeliveryBoy;
}

export default function ProfileCard({ profile }: ProfileCardProps) {
  const [copiedUpi, setCopiedUpi] = useState(false);

  function copyUpiId() {
    if (!profile.upiId) return;
    navigator.clipboard.writeText(profile.upiId);
    setCopiedUpi(true);
    toast.success('UPI ID copied to clipboard');
    setTimeout(() => setCopiedUpi(false), 2000);
  }

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 text-left space-y-4 w-full shadow-2xl select-none">
      {/* Top Profile Header */}
      <div className="flex items-center gap-4">
        <div className="relative">
          {profile.profileImage ? (
            <img 
              src={profile.profileImage} 
              alt={profile.name} 
              className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-700 shadow-lg"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-400/30 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <User className="w-8 h-8" />
            </div>
          )}
          {/* Online badge dot */}
          <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 flex items-center justify-center ${
            profile.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
          }`}>
            {profile.isOnline && <span className="w-2 h-2 rounded-full bg-white animate-ping opacity-75" />}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-white font-black text-base truncate">{profile.name}</h3>
            <span title="Verified Rider">
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {profile.uid.slice(0, 10)}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${
              profile.isOnline 
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' 
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${profile.isOnline ? 'bg-emerald-400' : 'bg-slate-400'}`} />
              <span>{profile.isOnline ? 'Active Online' : 'Offline'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Driver Performance Metrics Pill */}
      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 bg-slate-950/70 border border-slate-800/80 rounded-xl text-center">
        <div>
          <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Rating</span>
          <span className="text-xs font-black text-amber-400 flex items-center justify-center gap-0.5 mt-0.5">
            ★ 4.9
          </span>
        </div>
        <div className="border-x border-slate-800/80">
          <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">On-Time</span>
          <span className="text-xs font-black text-emerald-400 flex items-center justify-center gap-0.5 mt-0.5">
            <Clock className="w-3 h-3" /> 98%
          </span>
        </div>
        <div>
          <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Runs</span>
          <span className="text-xs font-black text-white flex items-center justify-center gap-0.5 mt-0.5">
            <Award className="w-3 h-3 text-blue-400" /> {profile.totalDeliveries || 0}
          </span>
        </div>
      </div>

      {/* Vehicle & License Info */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <div className="bg-slate-950/50 border border-slate-800 p-3 rounded-xl space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5 text-blue-400" /> Vehicle
          </span>
          <p className="text-xs text-white font-extrabold">{profile.vehicle || 'Bike'}</p>
        </div>
        <div className="bg-slate-950/50 border border-slate-800 p-3 rounded-xl space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-blue-400" /> Plate Number
          </span>
          <p className="text-xs text-white font-black font-mono tracking-wide">{profile.vehicleNumber || 'Unregistered'}</p>
        </div>
      </div>

      {/* Town & Base Zone */}
      {profile.currentTown && (
        <div className="bg-slate-950/50 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
            <div>
              <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider block">Assigned Town / Zone</span>
              <span className="text-xs text-white font-extrabold">{profile.currentTown}</span>
            </div>
          </div>
          <span className="text-[9px] font-bold uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
            Active Hub
          </span>
        </div>
      )}

      {/* UPI ID Card */}
      {profile.upiId ? (
        <div className="bg-slate-950/50 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
            <CreditCard className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider block">UPI ID (Doorstep Collections)</span>
              <span className="text-xs text-white font-mono font-bold truncate block">{profile.upiId}</span>
            </div>
          </div>
          <button
            onClick={copyUpiId}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 transition active:scale-95 shrink-0"
            title="Copy UPI ID"
          >
            {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      ) : (
        <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <span className="text-[10px] text-amber-400 font-bold block">No UPI ID set</span>
            <span className="text-[10px] text-slate-400">Add UPI in settings below to accept QR payments.</span>
          </div>
        </div>
      )}
    </div>
  );
}

export { ProfileCard };