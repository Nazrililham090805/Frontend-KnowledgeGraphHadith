import { useState, useMemo, useEffect } from 'react';
import { FilterPanel } from '../components/FilterPanel';
import { GraphCanvas } from '../components/GraphCanvas';
import { NarratorDetail } from '../components/NarratorDetail';
import { StatCards } from '../components/StatCards';
import { useGraphData } from '../hooks/useGraphData';
import { fetchNarratorCounts } from '../data/api';
import type { Narrator } from '../data/api';
import type { NarratorConnection } from '../data/api';


export function KnowledgeGraphExplorer() {
  const [search, setSearch] = useState('');
  const [selectedMetric, setSelectedMetric] = useState('inDegreeCentrality');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const { narrators, relations, loading, error } = useGraphData(selectedMetric);

  // Total count dari database (untuk stat card)
  const [selectedCounts, setSelectedCounts] = useState<{ guruCount: number; muridCount: number } | null>(null);
  const [connLoading, setConnLoading]       = useState(false);

  useEffect(() => {
    setSelectedCounts(null);
    if (!selectedNodeId) return;
    const narrator = narrators.find(n => n.id === selectedNodeId);
    if (!narrator?.perawiId) return;
    setConnLoading(true);
    fetchNarratorCounts(narrator.perawiId)
      .then(counts => setSelectedCounts(counts))
      .catch(() => {})
      .finally(() => setConnLoading(false));
  }, [selectedNodeId, narrators]);

  // Koneksi guru/murid: hanya dari top-50, diambil langsung dari relations
  const selectedConnections = useMemo(() => {
    if (!selectedNodeId) return null;
    const narratorMap = new Map(narrators.map(n => [n.id, n]));
    const gurus: NarratorConnection[] = relations
      .filter(r => r.source === selectedNodeId && narratorMap.has(r.target))
      .map(r => { const n = narratorMap.get(r.target)!; return { id: n.perawiId ?? 0, name: n.name, arabicName: n.arabicName, weight: r.weight }; })
      .sort((a, b) => b.weight - a.weight);
    const murids: NarratorConnection[] = relations
      .filter(r => r.target === selectedNodeId && narratorMap.has(r.source))
      .map(r => { const n = narratorMap.get(r.source)!; return { id: n.perawiId ?? 0, name: n.name, arabicName: n.arabicName, weight: r.weight }; })
      .sort((a, b) => b.weight - a.weight);
    return { gurus, murids };
  }, [selectedNodeId, relations, narrators]);

  // Default: hanya top 50. Saat node diklik: tambahkan koneksi langsung node tersebut
  const filteredNarrators = useMemo((): Narrator[] => {
    const base = search
      ? narrators.filter(n => n.name.toLowerCase().includes(search.toLowerCase()))
      : narrators;

    if (!selectedNodeId) return base;

    const baseIds = new Set(base.map(n => n.id));
    const extras = new Map<string, Narrator>();

    relations.forEach(r => {
      if (r.source === selectedNodeId && !baseIds.has(r.target) && !extras.has(r.target)) {
        extras.set(r.target, {
          id: r.target, name: r.target, arabicName: '',
          betweennessCentrality: 0, closenessCentrality: 0,
          eigenvectorCentrality: 0, inDegreeCentrality: 0, outDegreeCentrality: 0,
        });
      }
      if (r.target === selectedNodeId && !baseIds.has(r.source) && !extras.has(r.source)) {
        extras.set(r.source, {
          id: r.source, name: r.source, arabicName: '',
          betweennessCentrality: 0, closenessCentrality: 0,
          eigenvectorCentrality: 0, inDegreeCentrality: 0, outDegreeCentrality: 0,
        });
      }
    });

    return extras.size > 0 ? [...base, ...extras.values()] : base;
  }, [narrators, relations, search, selectedNodeId]);

  const filteredRelations = useMemo(() => {
    const ids = new Set(filteredNarrators.map(n => n.id));
    return relations.filter(r => ids.has(r.source) && ids.has(r.target));
  }, [filteredNarrators, relations]);

  const selectedNarrator = selectedNodeId
    ? narrators.find(n => n.id === selectedNodeId) ?? null
    : null;

  const handleReset = () => {
    setSearch('');
    setSelectedMetric('inDegreeCentrality');
    setSelectedNodeId(null);
  };

  return (
    <div className="flex h-full overflow-hidden">
      <FilterPanel
        search={search}
        onSearch={setSearch}
        selectedMetric={selectedMetric}
        onMetric={setSelectedMetric}
        onReset={handleReset}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 min-h-0 relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80 z-10">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-gray-500">Memuat data dari Database...</p>
              </div>
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80 z-10">
              <div className="bg-white border border-red-200 rounded-xl px-6 py-4 shadow-sm text-center max-w-sm">
                <p className="text-sm font-semibold text-red-600 mb-1">Gagal memuat data</p>
                <p className="text-xs text-gray-500">{error}</p>
              </div>
            </div>
          )}
          <GraphCanvas
            narrators={filteredNarrators}
            relations={filteredRelations}
            selectedMetric={selectedMetric}
            selectedNodeId={selectedNodeId}
            onNodeSelect={setSelectedNodeId}
          />
        </div>

        <StatCards
          totalNarrators={filteredNarrators.length}
          totalRelations={filteredRelations.length}
        />
      </div>

      <NarratorDetail
        narrator={selectedNarrator}
        allNarrators={filteredNarrators}
        topNarrators={narrators}
        counts={selectedCounts}
        connections={selectedConnections}
        connLoading={connLoading}
        onClose={() => setSelectedNodeId(null)}
        onSelectNarrator={setSelectedNodeId}
      />
    </div>
  );
}
