import { Search, RotateCcw } from 'lucide-react';
import { CENTRALITY_METRICS } from '../data/api';

interface Props {
  search: string;
  onSearch: (v: string) => void;
  selectedMetric: string;
  onMetric: (v: string) => void;
  onReset: () => void;
}

export function FilterPanel({
  search, onSearch,
  selectedMetric, onMetric, onReset,
}: Props) {

  return (
    <aside className="w-72 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col overflow-y-auto shadow-sm">
      {/* Header */}
      <div className="px-5 py-5 border-b border-gray-200">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-widest">Filter</h2>
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-emerald-600 transition-colors"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        </div>
      </div>

      <div className="flex-1 px-5 py-5 space-y-6">
        {/* Search */}
        <div>
          <label htmlFor="search-narrator" className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Cari Perawi</label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              id="search-narrator"
              name="search-narrator"
              type="text"
              value={search}
              onChange={e => onSearch(e.target.value)}
              placeholder="Nama perawi..."
              className="w-full bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-lg pl-9 pr-3 py-2.5 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-colors"
            />
          </div>
        </div>

        {/* Centrality Metric */}
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Metrik Sentralitas</label>
          <div className="space-y-1.5">
            {CENTRALITY_METRICS.map(metric => (
              <button
                key={metric.id}
                onClick={() => onMetric(metric.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all flex items-center justify-between ${
                  selectedMetric === metric.id
                    ? 'bg-emerald-50 border border-emerald-300 text-emerald-700'
                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800 border border-transparent'
                }`}
              >
                <span>{metric.label}</span>
                {selectedMetric === metric.id && (
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-gray-200">
        <div className="text-xs text-gray-400 text-center space-y-1">
          <p>Knowledge Graph Hadith</p>
          <p className="text-gray-300">Jaringan Sanad Hadis</p>
        </div>
      </div>
    </aside>
  );
}
