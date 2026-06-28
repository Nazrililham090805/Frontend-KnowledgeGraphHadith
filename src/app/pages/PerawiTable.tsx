import { useState, useEffect, useRef } from 'react';
import { Search, ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchPerawiTable } from '../data/api';
import type { Narrator } from '../data/api';

const PAGE_SIZE = 1000;

type SortKey = 'namaPerawi' | 'inDegree' | 'outDegree' | 'eigenvector' | 'closeness' | 'betweenness';
type SortDir = 'asc' | 'desc';

const COL_MAP: Record<SortKey, string> = {
  namaPerawi:  'Nama_Perawi',
  inDegree:    'In_Degree_Centrality',
  outDegree:   'Out_Degree_Centrality',
  eigenvector: 'Eigenvector_Centrality',
  closeness:   'Closeness_Centrality',
  betweenness: 'Betweenness_Centrality',
};

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (sortKey !== col) return <ChevronsUpDown size={13} className="text-gray-300" />;
  return sortDir === 'asc'
    ? <ChevronUp size={13} className="text-emerald-600" />
    : <ChevronDown size={13} className="text-emerald-600" />;
}

export function PerawiTable() {
  const [rows, setRows]               = useState<Narrator[]>([]);
  const [total, setTotal]             = useState(0);
  const [page, setPage]               = useState(0);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [search, setSearch]           = useState('');
  const [debouncedSearch, setDebounced] = useState('');
  const [sortKey, setSortKey]         = useState<SortKey>('inDegree');
  const [sortDir, setSortDir]         = useState<SortDir>('desc');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDebounced(search);
      setPage(0);
    }, 400);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchPerawiTable(page, PAGE_SIZE, debouncedSearch, COL_MAP[sortKey], sortDir === 'asc')
      .then(res => { setRows(res.data); setTotal(res.total); })
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
    setPage(0);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const th = 'px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer select-none hover:text-gray-800 transition-colors border-r border-gray-200 w-36';

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 px-6 py-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Tabel Sentralitas Perawi</h1>
        <p className="text-sm text-gray-500 mt-1">
          Data metrik sentralitas seluruh perawi dalam jaringan sanad hadis
        </p>
      </div>

      <div className="flex items-center justify-between mb-4 gap-4">
        <div className="relative w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari nama perawi..."
            className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg pl-9 pr-3 py-2.5 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-colors shadow-sm"
          />
        </div>
        {!loading && !error && (
          <span className="text-xs text-gray-400">
            {total.toLocaleString()} perawi · halaman {page + 1} dari {totalPages.toLocaleString()}
          </span>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-gray-400">Memuat data…</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <p className="text-sm font-semibold text-red-600 mb-1">Gagal memuat data</p>
              <p className="text-xs text-gray-400">{error}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-14 border-r border-gray-200">No</th>
                    <th className={th} onClick={() => handleSort('namaPerawi')}>
                      <div className="flex items-center gap-1.5">Nama Perawi <SortIcon col="namaPerawi" sortKey={sortKey} sortDir={sortDir} /></div>
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide border-r border-gray-200 w-36">Perawi</th>
                    <th className={th} onClick={() => handleSort('inDegree')}>
                      <div className="flex items-center gap-1.5">In Degree <SortIcon col="inDegree" sortKey={sortKey} sortDir={sortDir} /></div>
                    </th>
                    <th className={th} onClick={() => handleSort('outDegree')}>
                      <div className="flex items-center gap-1.5">Out Degree <SortIcon col="outDegree" sortKey={sortKey} sortDir={sortDir} /></div>
                    </th>
                    <th className={th} onClick={() => handleSort('eigenvector')}>
                      <div className="flex items-center gap-1.5">Eigenvector <SortIcon col="eigenvector" sortKey={sortKey} sortDir={sortDir} /></div>
                    </th>
                    <th className={th} onClick={() => handleSort('closeness')}>
                      <div className="flex items-center gap-1.5">Closeness <SortIcon col="closeness" sortKey={sortKey} sortDir={sortDir} /></div>
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer select-none hover:text-gray-800 transition-colors w-36" onClick={() => handleSort('betweenness')}>
                      <div className="flex items-center gap-1.5">Betweenness <SortIcon col="betweenness" sortKey={sortKey} sortDir={sortDir} /></div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-gray-400 text-sm">
                        Tidak ada perawi yang cocok dengan pencarian.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, i) => (
                      <tr key={row.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                        <td className="px-4 py-3 text-gray-400 text-xs border-r border-gray-200">{(page * PAGE_SIZE + i + 1).toLocaleString()}</td>
                        <td className="px-4 py-3 border-r border-gray-200 font-medium text-gray-800">{row.name}</td>
                        <td className="px-4 py-3 border-r border-gray-200 text-gray-600 text-right" style={{ fontFamily: 'serif' }}>{row.arabicName}</td>
                        <td className="px-4 py-3 border-r border-gray-200 tabular-nums text-gray-800">{(row.inDegreeCentrality ?? 0).toFixed(5)}</td>
                        <td className="px-4 py-3 border-r border-gray-200 tabular-nums text-gray-800">{(row.outDegreeCentrality ?? 0).toFixed(5)}</td>
                        <td className="px-4 py-3 border-r border-gray-200 tabular-nums text-gray-800">{row.eigenvectorCentrality.toFixed(5)}</td>
                        <td className="px-4 py-3 border-r border-gray-200 tabular-nums text-gray-800">{row.closenessCentrality.toFixed(5)}</td>
                        <td className="px-4 py-3 tabular-nums text-gray-800">{row.betweennessCentrality.toFixed(5)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
                <button
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0 || loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={13} /> Sebelumnya
                </button>
                <span className="text-xs text-gray-500">
                  Halaman {page + 1} / {totalPages.toLocaleString()}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1 || loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Selanjutnya <ChevronRight size={13} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
