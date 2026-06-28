import { X, UserCheck } from 'lucide-react';
import usersIcon from '../Asset/users.png';
import type { Narrator } from '../data/api';
import type { NarratorConnection } from '../data/api';

interface Props {
  narrator: Narrator | null;
  allNarrators: Narrator[];
  topNarrators: Narrator[];
  counts: { guruCount: number; muridCount: number } | null;
  connections: { gurus: NarratorConnection[]; murids: NarratorConnection[] } | null;
  connLoading: boolean;
  onClose: () => void;
  onSelectNarrator: (id: string) => void;
}

function MetricBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-gray-500">{label}</span>
        <span className="text-xs font-mono text-emerald-600">{value.toFixed(3)}</span>
      </div>
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value * 100}%`, background: 'linear-gradient(90deg, #10b981, #34d399)' }}
        />
      </div>
    </div>
  );
}

function SkeletonRows({ n }: { n: number }) {
  return (
    <div className="space-y-1.5">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="h-9 bg-gray-100 rounded-lg animate-pulse" />
      ))}
    </div>
  );
}

function ConnList({
  items,
  loading,
  total,
  color,
  nameToId,
  nameToRank,
  onSelect,
}: {
  items: NarratorConnection[];
  loading: boolean;
  total: number | null;
  color: 'emerald' | 'blue';
  nameToId: Map<string, string>;
  nameToRank: Map<string, number>;
  onSelect: (id: string) => void;
}) {
  const hoverBorder = color === 'emerald' ? 'hover:border-emerald-400 hover:bg-emerald-50' : 'hover:border-blue-400 hover:bg-blue-50';
  const rankColor   = color === 'emerald' ? 'text-emerald-600 bg-emerald-50' : 'text-blue-600 bg-blue-50';

  if (loading) return <SkeletonRows n={5} />;

  const sorted = [...items].sort((a, b) => b.weight - a.weight);

  return (
    <div className="space-y-1.5">
      {sorted.map((conn) => {
        const graphId = nameToId.get(conn.name);
        const isActive = !!graphId;
        return (
          <button
            key={conn.id}
            onClick={() => isActive && onSelect(graphId!)}
            disabled={!isActive}
            className={`w-full text-left px-3 py-2 border rounded-lg transition-all flex items-center justify-between gap-2 ${
              isActive
                ? `bg-gray-50 border-gray-200 cursor-pointer ${hoverBorder}`
                : 'bg-gray-50/40 border-dashed border-gray-200 cursor-not-allowed'
            }`}
          >
            <div className="flex-1 min-w-0">
              <div className={`text-sm truncate ${isActive ? 'text-gray-800' : 'text-gray-400'}`}>
                {conn.name}
              </div>
              {conn.arabicName && (
                <div className={`text-xs truncate ${isActive ? 'text-gray-400' : 'text-gray-300'}`} style={{ fontFamily: 'serif', direction: 'rtl' }}>
                  {conn.arabicName}
                </div>
              )}
            </div>
            {(() => {
              const rank = nameToRank.get(conn.name);
              return rank != null ? (
                <span className={`text-xs font-semibold flex-shrink-0 px-1.5 py-0.5 rounded ${rankColor}`}>
                  Top {rank}
                </span>
              ) : null;
            })()}
          </button>
        );
      })}
      {total != null && items.length < total && (
        <p className="text-xs text-gray-400 text-center pt-1">
          Menampilkan {items.length} dari {total.toLocaleString()} total
        </p>
      )}
    </div>
  );
}

export function NarratorDetail({
  narrator,
  allNarrators,
  topNarrators,
  counts,
  connections,
  connLoading,
  onClose,
  onSelectNarrator,
}: Props) {
  if (!narrator) {
    return (
      <aside className="w-80 flex-shrink-0 bg-white border-l border-gray-200 flex items-center justify-center p-6 shadow-sm">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center mx-auto">
            <img src={usersIcon} alt="users" className="w-7 h-7 object-contain opacity-40" />
          </div>
          <p className="text-sm text-gray-500">Pilih node perawi pada graf untuk melihat detail informasinya</p>
        </div>
      </aside>
    );
  }

  const nameToId   = new Map(allNarrators.map(n => [n.name, n.id]));
  const nameToRank = new Map(topNarrators.map((n, i) => [n.name, i + 1]));

  return (
    <aside className="w-80 flex-shrink-0 bg-white border-l border-gray-200 flex flex-col overflow-y-auto shadow-sm">
      {/* Header */}
      <div className="px-5 py-5 border-b border-gray-200">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-semibold text-gray-900 leading-tight">{narrator.name}</h2>
              {nameToRank.get(narrator.name) != null && (
                <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 flex-shrink-0">
                  Top {nameToRank.get(narrator.name)}
                </span>
              )}
            </div>
            {narrator.arabicName && (
              <p className="text-sm text-gray-500 mt-0.5" style={{ fontFamily: 'serif' }}>{narrator.arabicName}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors flex-shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 px-5 py-4 space-y-5 overflow-y-auto">
        {/* Quick stats */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'Guru', value: counts?.muridCount, color: 'text-blue-600' },
            { label: 'Murid', value: counts?.guruCount, color: 'text-emerald-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-gray-50 rounded-xl p-3 text-center border border-gray-200">
              <div className={`text-lg font-bold ${color}`}>
                {value == null
                  ? <span className="inline-block w-10 h-5 bg-gray-200 rounded animate-pulse" />
                  : value.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Centrality Metrics */}
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Metrik Sentralitas</h3>
          <div className="space-y-3">
            <MetricBar label="In Degree Centrality"   value={narrator.inDegreeCentrality    ?? 0} />
            <MetricBar label="Out Degree Centrality"  value={narrator.outDegreeCentrality   ?? 0} />
            <MetricBar label="Eigenvector Centrality" value={narrator.eigenvectorCentrality      } />
            <MetricBar label="Closeness Centrality"   value={narrator.closenessCentrality        } />
            <MetricBar label="Betweenness Centrality" value={narrator.betweennessCentrality      } />
          </div>
        </div>

        {/* Guru list */}
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5 flex items-center gap-1.5">
            <UserCheck size={12} />
            Guru
          </h3>
          <p className="text-xs text-gray-400 mb-2.5">
            {connections
              ? `${connections.gurus.length} dari ${connLoading ? '…' : (counts?.muridCount ?? 0).toLocaleString()} total`
              : '—'}
          </p>
          <ConnList
            items={connections?.gurus ?? []}
            loading={false}
            total={null}
            color="emerald"
            nameToId={nameToId}
            nameToRank={nameToRank}
            onSelect={onSelectNarrator}
          />
        </div>

        {/* Murid list */}
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5 flex items-center gap-1.5">
            <img src={usersIcon} alt="users" className="w-3 h-3 object-contain opacity-60" />
            Murid
          </h3>
          <p className="text-xs text-gray-400 mb-2.5">
            {connections
              ? `${connections.murids.length} dari ${connLoading ? '…' : (counts?.guruCount ?? 0).toLocaleString()} total`
              : '—'}
          </p>
          <ConnList
            items={connections?.murids ?? []}
            loading={false}
            total={null}
            color="blue"
            nameToId={nameToId}
            nameToRank={nameToRank}
            onSelect={onSelectNarrator}
          />
        </div>
      </div>
    </aside>
  );
}
