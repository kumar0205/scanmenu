import { Search, X, ArrowDownUp, MapPin } from 'lucide-react';

export type SortType = 'nearest' | 'oldest_ready' | 'highest_value' | 'newest';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedTown: string;
  onTownChange: (val: string) => void;
  towns: string[];
  sortBy: SortType;
  onSortChange: (val: SortType) => void;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  selectedTown,
  onTownChange,
  towns,
  sortBy,
  onSortChange
}: FilterBarProps) {
  return (
    <div className="space-y-3 w-full text-left">
      {/* Search Bar + Sort Row */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search restaurant, customer, town..."
            className="w-full pl-10 pr-9 py-2.5 bg-slate-900/90 border border-slate-800 focus:border-emerald-500 text-slate-100 placeholder-slate-500 text-xs font-medium rounded-xl focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Compact Sort Selector */}
        <div className="relative shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300">
            <ArrowDownUp className="w-3.5 h-3.5 text-emerald-400" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortType)}
              className="bg-transparent text-slate-200 text-xs font-bold focus:outline-none cursor-pointer pr-1"
            >
              <option value="newest" className="bg-slate-900 text-white">Newest</option>
              <option value="oldest_ready" className="bg-slate-900 text-white">Oldest Ready</option>
              <option value="highest_value" className="bg-slate-900 text-white">Highest Value</option>
              <option value="nearest" className="bg-slate-900 text-white">Nearest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Horizontal Town Filter Chips */}
      {towns.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 text-xs">
          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 pr-1">
            <MapPin className="w-3 h-3 text-emerald-400" />
            <span>Zone:</span>
          </div>

          <button
            onClick={() => onTownChange('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 whitespace-nowrap border ${
              selectedTown === ''
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-sm'
                : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            All Towns
          </button>

          {towns.map((town) => (
            <button
              key={town}
              onClick={() => onTownChange(town)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 whitespace-nowrap border ${
                selectedTown === town
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-sm'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {town}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
