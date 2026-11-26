import { useState, useEffect } from 'react';
import { updateRiderProfile } from '../firebase/riderDb';
import { ProfileCard } from '../components/ProfileCard';
import type { DeliveryBoy } from '../types';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase/config';
import { 
  LogOut, 
  Save, 
  User, 
  Phone, 
  Bike, 
  FileText, 
  MapPin, 
  Loader2, 
  CreditCard,
  Edit3,
  X,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ProfileProps {
  profile: DeliveryBoy | null;
}

export default function Profile({ profile }: ProfileProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('Bike');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [currentTown, setCurrentTown] = useState('');
  const [upiId, setUpiId] = useState('');

  // Sync state if profile changes
  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setVehicle(profile.vehicle || 'Bike');
      setVehicleNumber(profile.vehicleNumber || '');
      setCurrentTown(profile.currentTown || '');
      setUpiId(profile.upiId || '');
    }
  }, [profile]);

  if (!profile) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !profile.uid) return;
    
    setSaving(true);
    try {
      await updateRiderProfile(profile.uid, {
        name: name.trim(),
        phone: phone.trim(),
        vehicle,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        currentTown: currentTown.trim(),
        upiId: upiId.trim()
      });
      toast.success('Rider profile updated!');
      setEditing(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      toast.success('Logged out successfully');
      window.location.href = '/login';
    } catch (err) {
      console.error(err);
      toast.error('Failed to log out');
    }
  }

  return (
    <div className="space-y-5 text-left text-white select-none animate-fadeIn">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-1.5 text-xs text-blue-400 font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Rider Credentials</span>
        </div>
        <h2 className="text-xl font-black text-white mt-0.5 tracking-tight">Driver Identity</h2>
        <p className="text-xs text-slate-400 font-medium">Manage your delivery vehicle, hub town & QR payments.</p>
      </div>

      {/* Digital Rider Badge */}
      <ProfileCard profile={profile} />

      {/* Form or Action Buttons */}
      {editing ? (
        <form onSubmit={handleSave} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
              <Edit3 className="w-3.5 h-3.5 text-blue-400" />
              <span>Update Configuration</span>
            </h3>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-3.5">
            {/* Name */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-400" /> Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            {/* Phone */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-400" /> Contact Phone
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            {/* Vehicle & Plate in 2 cols */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Bike className="w-3.5 h-3.5 text-blue-400" /> Vehicle
                </label>
                <select
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-blue-500 cursor-pointer transition"
                >
                  <option value="Bike">Motorcycle</option>
                  <option value="Scooter">Scooter</option>
                  <option value="Bicycle">Bicycle</option>
                  <option value="Car">Car / Van</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-400" /> Plate Number
                </label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="e.g. AP39 DD 1234"
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-semibold uppercase font-mono focus:outline-none focus:border-blue-500 transition"
                />
              </div>
            </div>

            {/* Hub Town */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-400" /> Base Delivery Town
              </label>
              <input
                type="text"
                value={currentTown}
                onChange={(e) => setCurrentTown(e.target.value)}
                placeholder="e.g. Jammalamadugu"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-blue-500 transition"
              />
              <p className="text-[10px] text-slate-500">Orders from this town will be prioritized in your search feed.</p>
            </div>

            {/* UPI ID */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-emerald-400" /> UPI ID (Instant Doorstep QR)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. name@okhdfcbank or 9876543210@paytm"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-semibold font-mono focus:outline-none focus:border-emerald-500 transition"
              />
              <p className="text-[10px] text-slate-500">Used to generate dynamic QR codes for customers to pay via UPI.</p>
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs py-3 rounded-xl transition flex items-center justify-center gap-1.5 min-h-[44px] shadow-lg shadow-emerald-500/20 active:scale-98"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Changes</span>
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="flex-1 border border-slate-800 text-slate-300 font-bold text-xs py-3 rounded-xl hover:bg-slate-800 transition min-h-[44px] active:scale-98"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3 select-none">
          <button
            onClick={() => setEditing(true)}
            className="w-full bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-800 hover:border-blue-500/30 font-bold text-xs py-3.5 rounded-2xl transition flex items-center justify-center gap-2 min-h-[48px] shadow-lg active:scale-98"
          >
            <Edit3 className="w-4 h-4 text-blue-400" />
            <span>Edit Profile & Vehicle Details</span>
          </button>
          
          <button
            onClick={handleLogout}
            className="w-full bg-red-500/10 hover:bg-red-500/15 text-red-400 border border-red-500/20 font-bold text-xs py-3.5 rounded-2xl transition flex items-center justify-center gap-2 min-h-[48px] active:scale-98"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out from Rider Portal</span>
          </button>
        </div>
      )}

      {/* Trust & Verification Footer Note */}
      <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
        <span>ScanMenu Verified Rider Partner Network</span>
      </div>
    </div>
  );
}