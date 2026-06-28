import { supabase } from '../../lib/supabase';

export interface Narrator {
  id: string;
  perawiId?: number;
  name: string;
  arabicName: string;
  betweennessCentrality: number;
  closenessCentrality: number;
  eigenvectorCentrality: number;
  inDegreeCentrality?: number;
  outDegreeCentrality?: number;
}

export interface Relation {
  source: string;
  target: string;
  weight: number;
}

export const CENTRALITY_METRICS = [
  { id: 'inDegreeCentrality',    label: 'In Degree Centrality',    description: 'Peran perawi sebagai guru: mengukur berapa banyak murid yang meriwayatkan dari perawi ini.' },
  { id: 'outDegreeCentrality',   label: 'Out Degree Centrality',   description: 'Peran perawi sebagai murid: mengukur berapa banyak guru yang meriwayatkan kepada perawi ini.' },
  { id: 'eigenvectorCentrality', label: 'Eigenvector Centrality',  description: 'Mengukur pengaruh berdasarkan kualitas koneksi. Perawi berpengaruh jika terhubung dengan perawi-perawi yang juga berpengaruh besar.' },
  { id: 'closenessCentrality',   label: 'Closeness Centrality',    description: 'Mengukur kedekatan pinerawi dengan seluruh jaringan. Nilai tinggi berarti perawi dapat menjangkau semua node dengan jalur yang pendek.' },
  { id: 'betweennessCentrality', label: 'Betweenness Centrality',  description: 'Mengukur seberapa sering perawi menjadi jembatan antara dua perawi lain dalam rantai transmisi sanad.' },
];

const METRIC_TO_COLUMN: Record<string, string> = {
  inDegreeCentrality:    'In_Degree_Centrality',
  outDegreeCentrality:   'Out_Degree_Centrality',
  eigenvectorCentrality: 'Eigenvector_Centrality',
  closenessCentrality:   'Closeness_Centrality',
  betweennessCentrality: 'Betweenness_Centrality',
};

const SELECT_COLS =
  'Perawi_ID, Nama_Perawi, Perawi, In_Degree_Centrality, Out_Degree_Centrality, Eigenvector_Centrality, Closeness_Centrality, Betweenness_Centrality';

function toNarrator(row: Record<string, unknown>): Narrator {
  return {
    id:         (row.Nama_Perawi as string) ?? String(row.Perawi_ID),
    perawiId:   row.Perawi_ID as number,
    name:       (row.Nama_Perawi as string) ?? '',
    arabicName: (row.Perawi as string) ?? '',
    inDegreeCentrality:    (row.In_Degree_Centrality as number)    ?? 0,
    outDegreeCentrality:   (row.Out_Degree_Centrality as number)   ?? 0,
    eigenvectorCentrality: (row.Eigenvector_Centrality as number)  ?? 0,
    closenessCentrality:   (row.Closeness_Centrality as number)    ?? 0,
    betweennessCentrality: (row.Betweenness_Centrality as number)  ?? 0,
  };
}

export async function fetchTopNarrators(metric: string, n = 50): Promise<Narrator[]> {
  const serverColumn = METRIC_TO_COLUMN[metric];
  const orderBy = serverColumn ?? 'In_Degree';

  const { data, error } = await supabase
    .from('Sentralitas')
    .select(SELECT_COLS)
    .order(orderBy, { ascending: false })
    .limit(n);

  if (error) throw new Error(error.message);
  const narrators = (data ?? []).map(toNarrator);

  if (!serverColumn) {
    const key = metric as keyof Narrator;
    return narrators
      .sort((a, b) => ((b[key] as number) ?? 0) - ((a[key] as number) ?? 0))
      .slice(0, n);
  }
  return narrators;
}

export async function fetchRelationsForNarrators(names: string[]): Promise<Relation[]> {
  if (names.length === 0) return [];

  // 1. Ambil Perawi_ID untuk nama-nama ini dari Sentralitas
  const perawiRes = await supabase
    .from('Sentralitas')
    .select('Perawi_ID, Nama_Perawi')
    .in('Nama_Perawi', names);

  if (perawiRes.error) throw new Error(perawiRes.error.message);

  const perawiData = perawiRes.data ?? [];
  if (perawiData.length === 0) return [];

  const idToName = new Map<number, string>(
    perawiData.map(p => [p.Perawi_ID as number, p.Nama_Perawi as string])
  );
  const ids = [...idToName.keys()];

  // 2. Query Edge: semua edge yang kedua ujungnya ada di top-50 (AND)
  //    Max teoritis 50×49 = 2.450, limit 5000 untuk cover duplikat
  const edgeRes = await supabase
    .from('Edge')
    .select('Guru_Id, Murid_Id, Weight')
    .in('Guru_Id', ids)
    .in('Murid_Id', ids)
    .limit(5000);

  if (edgeRes.error) throw new Error(edgeRes.error.message);

  const allEdges = edgeRes.data ?? [];

  // 3. Deduplikasi dan map ID → Nama_Perawi
  const seen = new Set<string>();
  return allEdges
    .filter(row => {
      const key = `${row.Guru_Id}|${row.Murid_Id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(row => ({
      source: idToName.get(row.Murid_Id as number) ?? String(row.Murid_Id),
      target: idToName.get(row.Guru_Id  as number) ?? String(row.Guru_Id),
      weight: (row.Weight as number) ?? 1,
    }));
}

export interface EdgeRow {
  id: number;
  guruName: string;
  guruArabic: string;
  muridName: string;
  muridArabic: string;
  weight: number;
}

export async function searchPerawiByName(query: string): Promise<number[]> {
  const { data, error } = await supabase
    .from('Sentralitas')
    .select('Perawi_ID')
    .ilike('Nama_Perawi', `%${query}%`)
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []).map(p => p.Perawi_ID as number);
}

export async function fetchEdgeRelations(
  page = 0,
  pageSize = 1000,
  searchIds?: number[],
): Promise<{ data: EdgeRow[]; total: number }> {
  if (searchIds !== undefined && searchIds.length === 0) return { data: [], total: 0 };

  const from = page * pageSize;
  const to   = from + pageSize - 1;

  let query = supabase
    .from('Edge')
    .select('Edge_id, Guru_Id, Murid_Id, Weight', { count: 'exact' })
    .order('Weight', { ascending: false })
    .range(from, to);

  if (searchIds && searchIds.length > 0) {
    query = query.or(`Guru_Id.in.(${searchIds.join(',')}),Murid_Id.in.(${searchIds.join(',')})`);
  }

  const edgeRes = await query;
  if (edgeRes.error) throw new Error(edgeRes.error.message);

  const edges = edgeRes.data ?? [];
  const total = edgeRes.count ?? 0;
  if (edges.length === 0) return { data: [], total };

  const uniqueIds = [...new Set(edges.flatMap(e => [e.Guru_Id as number, e.Murid_Id as number]))];

  const perawiRes = await supabase
    .from('Sentralitas')
    .select('Perawi_ID, Nama_Perawi, Perawi')
    .in('Perawi_ID', uniqueIds);

  if (perawiRes.error) throw new Error(perawiRes.error.message);

  const perawiMap = new Map<number, { name: string; arabic: string }>(
    (perawiRes.data ?? []).map(p => [
      p.Perawi_ID as number,
      { name: (p.Nama_Perawi as string) ?? '', arabic: (p.Perawi as string) ?? '' },
    ])
  );

  return {
    total,
    data: edges.map(row => ({
      id:          row.Edge_id  as number,
      guruName:    perawiMap.get(row.Guru_Id  as number)?.name   ?? String(row.Guru_Id),
      guruArabic:  perawiMap.get(row.Guru_Id  as number)?.arabic ?? '',
      muridName:   perawiMap.get(row.Murid_Id as number)?.name   ?? String(row.Murid_Id),
      muridArabic: perawiMap.get(row.Murid_Id as number)?.arabic ?? '',
      weight:      (row.Weight as number) ?? 0,
    })),
  };
}

export interface NarratorConnection { id: number; name: string; arabicName: string; weight: number }

export async function fetchNarratorConnections(
  perawiId: number,
  limit = 30,
): Promise<{ gurus: NarratorConnection[]; murids: NarratorConnection[] }> {
  const [guruEdges, muridEdges] = await Promise.all([
    // perawi sebagai murid → daftar guru-gurunya (urutkan weight tertinggi)
    supabase.from('Edge').select('Guru_Id, Weight').eq('Murid_Id', perawiId).order('Weight', { ascending: false }).limit(limit),
    // perawi sebagai guru → daftar murid-muridnya (urutkan weight tertinggi)
    supabase.from('Edge').select('Murid_Id, Weight').eq('Guru_Id', perawiId).order('Weight', { ascending: false }).limit(limit),
  ]);

  const guruRows  = (guruEdges.data  ?? []) as { Guru_Id: number;  Weight: number }[];
  const muridRows = (muridEdges.data ?? []) as { Murid_Id: number; Weight: number }[];

  const guruIds  = guruRows.map(e  => e.Guru_Id);
  const muridIds = muridRows.map(e => e.Murid_Id);
  const allIds   = [...new Set([...guruIds, ...muridIds])];
  if (allIds.length === 0) return { gurus: [], murids: [] };

  const { data } = await supabase
    .from('Sentralitas')
    .select('Perawi_ID, Nama_Perawi, Perawi')
    .in('Perawi_ID', allIds);

  const idToInfo = new Map((data ?? []).map(p => [p.Perawi_ID as number, { name: p.Nama_Perawi as string, arabic: (p.Perawi as string) ?? '' }]));
  return {
    gurus:  guruRows.map(e  => ({ id: e.Guru_Id,  name: idToInfo.get(e.Guru_Id)?.name  ?? String(e.Guru_Id),  arabicName: idToInfo.get(e.Guru_Id)?.arabic  ?? '', weight: e.Weight })),
    murids: muridRows.map(e => ({ id: e.Murid_Id, name: idToInfo.get(e.Murid_Id)?.name ?? String(e.Murid_Id), arabicName: idToInfo.get(e.Murid_Id)?.arabic ?? '', weight: e.Weight })),
  };
}

export async function fetchNarratorCounts(perawiId: number): Promise<{ guruCount: number; muridCount: number }> {
  const [asGuru, asMurid] = await Promise.all([
    supabase.from('Edge').select('*', { count: 'exact', head: true }).eq('Guru_Id', perawiId),
    supabase.from('Edge').select('*', { count: 'exact', head: true }).eq('Murid_Id', perawiId),
  ]);
  return {
    guruCount:  asGuru.count  ?? 0, // Abu Hurairah sebagai guru → jumlah muridnya
    muridCount: asMurid.count ?? 0, // Abu Hurairah sebagai murid → jumlah gurunya
  };
}

export async function fetchPerawiTable(
  page: number,
  pageSize: number,
  search: string,
  orderCol: string,
  ascending: boolean,
): Promise<{ data: Narrator[]; total: number }> {
  const from = page * pageSize;
  const to   = from + pageSize - 1;

  let query = supabase
    .from('Sentralitas')
    .select(SELECT_COLS, { count: 'exact' })
    .order(orderCol, { ascending })
    .range(from, to);

  if (search.trim()) {
    query = query.ilike('Nama_Perawi', `%${search.trim()}%`);
  }

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  return {
    total: count ?? 0,
    data: (data ?? []).map(row => toNarrator(row as Record<string, unknown>)),
  };
}

export interface ChartEntry { name: string; value: number }

export interface AnalyticsData {
  totalPerawi:      number;
  totalRelasi:      number;
  top10InDegree:    ChartEntry[];
  top10OutDegree:   ChartEntry[];
  top10Eigenvector: ChartEntry[];
  top10Closeness:   ChartEntry[];
  top10Betweenness: ChartEntry[];
}

export async function fetchAnalyticsData(): Promise<AnalyticsData> {
  const COLS = [
    'In_Degree_Centrality',
    'Out_Degree_Centrality',
    'Eigenvector_Centrality',
    'Closeness_Centrality',
    'Betweenness_Centrality',
  ] as const;

  const [perawiCount, edgeCount, ...metricRes] = await Promise.all([
    supabase.from('Sentralitas').select('*', { count: 'exact', head: true }),
    supabase.from('Edge').select('*', { count: 'exact', head: true }),
    ...COLS.map(col =>
      supabase
        .from('Sentralitas')
        .select(`Nama_Perawi, ${col}`)
        .order(col, { ascending: false })
        .limit(10)
    ),
  ]);

  if (perawiCount.error) throw new Error(perawiCount.error.message);
  if (edgeCount.error)   throw new Error(edgeCount.error.message);
  for (const r of metricRes) if (r.error) throw new Error(r.error.message);

  const toEntries = (data: Record<string, unknown>[], col: string): ChartEntry[] =>
    data.map(row => ({
      name:  (row.Nama_Perawi as string) ?? '',
      value: parseFloat(((row[col] as number) ?? 0).toFixed(5)),
    }));

  const [inDeg, outDeg, eigen, close, between] = metricRes;
  return {
    totalPerawi:      perawiCount.count ?? 0,
    totalRelasi:      edgeCount.count   ?? 0,
    top10InDegree:    toEntries(inDeg.data    as Record<string, unknown>[], 'In_Degree_Centrality'),
    top10OutDegree:   toEntries(outDeg.data   as Record<string, unknown>[], 'Out_Degree_Centrality'),
    top10Eigenvector: toEntries(eigen.data    as Record<string, unknown>[], 'Eigenvector_Centrality'),
    top10Closeness:   toEntries(close.data    as Record<string, unknown>[], 'Closeness_Centrality'),
    top10Betweenness: toEntries(between.data  as Record<string, unknown>[], 'Betweenness_Centrality'),
  };
}
