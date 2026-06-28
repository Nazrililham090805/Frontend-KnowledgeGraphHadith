import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchEdgeRelations, searchPerawiByName } from '../data/api';
import type { EdgeRow } from '../data/api';

const PAGE_SIZE = 1000;
type SortKey = 'guruName' | 'muridName' | 'weight';
type SortDir = 'asc' | 'desc';

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (sortKey !== col) return <ChevronsUpDown size={13} className="text-gray-300" />;
  return sortDir === 'asc'
    ? <ChevronUp size={13} className="text-emerald-600" />
    : <ChevronDown size={13} className="text-emerald-600" />;
}

export function RelationsTable() {
  const [rows, setRows]           = useState<EdgeRow[]>([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(0);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [search, setSearch]       = useState('');
  const [searchIds, setSearchIds] = useState<number[] | undefined>(undefined);
  const [sortKey, setSortKey]     = useState<SortKey>('weight');
  const [sortDir, setSortDir]     = useState<SortDir>('desc');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce pencarian → cari Perawi_ID yang cocok di Sentralitas
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!search.trim()) {
      setSearchIds(undefined);
      setPage(0);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        const ids = await searchPerawiByName(search.trim());
        setSearchIds(ids);
        setPage(0);
      } catch (e) {
        setError((e as Error).message);
      }
    }, 400);
  }, [search]);

  // Fetch data tiap kali page atau searchIds berubah
  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchEdgeRelations(page, PAGE_SIZE, searchIds)
      .then(res => { setRows(res.data); setTotal(res.total); })
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [page, searchIds]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  // Sort dalam halaman yang sedang tampil
  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const va = a[sortKey], vb = b[sortKey];
      const cmp = typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const thClass = 'px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer select-none hover:text-gray-800 transition-colors border-r border-gray-200';

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 px-6 py-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Tabel Relasi Guru – Murid</h1>
        <p className="text-sm text-gray-500 mt-1">
          Daftar hubungan Guru dan Murid beserta jumlah relasi antar perawi
        </p>
      </div>

      <div className="flex items-center justify-between mb-4 gap-4">
        <div className="relative w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari nama guru atau murid..."
            className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg pl-9 pr-3 py-2.5 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-colors shadow-sm"
          />
        </div>
        {!loading && !error && (
          <span className="text-xs text-gray-400">
            {total.toLocaleString()} relasi · halaman {page + 1} dari {totalPages.toLocaleString()}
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
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-16 border-r border-gray-200">No</th>
                  <th className={thClass} onClick={() => handleSort('guruName')}>
                    <div className="flex items-center gap-1.5">Guru <SortIcon col="guruName" sortKey={sortKey} sortDir={sortDir} /></div>
                  </th>
                  <th className={thClass} onClick={() => handleSort('muridName')}>
                    <div className="flex items-center gap-1.5">Murid <SortIcon col="muridName" sortKey={sortKey} sortDir={sortDir} /></div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer select-none hover:text-gray-800 transition-colors" onClick={() => handleSort('weight')}>
                    <div className="flex items-center gap-1.5">Jumlah relasi <SortIcon col="weight" sortKey={sortKey} sortDir={sortDir} /></div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sorted.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-gray-400 text-sm">
                      Tidak ada relasi yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  sorted.map((row, i) => (
                    <tr key={row.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                      <td className="px-4 py-3 text-gray-400 text-xs border-r border-gray-200">{(page * PAGE_SIZE + i + 1).toLocaleString()}</td>
                      <td className="px-4 py-3 border-r border-gray-200">
                        <div className="font-medium text-gray-800">{row.guruName}</div>
                        {row.guruArabic && <div className="text-xs text-gray-400 mt-0.5" style={{ fontFamily: 'serif' }}>{row.guruArabic}</div>}
                      </td>
                      <td className="px-4 py-3 border-r border-gray-200">
                        <div className="font-medium text-gray-800">{row.muridName}</div>
                        {row.muridArabic && <div className="text-xs text-gray-400 mt-0.5" style={{ fontFamily: 'serif' }}>{row.muridArabic}</div>}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-gray-800">{row.weight.toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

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
