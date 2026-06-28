import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import userrIcon  from '../Asset/userr.png';
import userssIcon from '../Asset/userss.png';
import { fetchAnalyticsData } from '../data/api';
import type { AnalyticsData, ChartEntry } from '../data/api';

const RANK_COLORS = ['#10b981', '#10b981', '#10b981', '#3b82f6', '#3b82f6', '#3b82f6', '#3b82f6', '#64748b', '#64748b', '#64748b'];

function StatCard({ iconUrl, label, value, sub, color }: { iconUrl: string; label: string; value: string; sub: string; color: string }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
          <p className="text-xs text-gray-400 mt-1">{sub}</p>
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-gray-100">
          <img src={iconUrl} alt={label} className="w-5 h-5 object-contain" />
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-2xl">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-medium" style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

function TopChart({ data, metricName }: { data: ChartEntry[]; metricName: string }) {
  const maxVal = Math.max(...data.map(d => d.value), 0);
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ left: -10, right: 10, bottom: 50 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: '#94a3b8', fontSize: 10 }}
          angle={-35}
          textAnchor="end"
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <YAxis
          type="number"
          domain={[0, maxVal * 1.1 || 1]}
          tick={{ fill: '#64748b', fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={v => v.toFixed(3)}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(16,185,129,0.05)' }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} name={metricName}>
          {data.map((_, i) => (
            <Cell key={i} fill={RANK_COLORS[i] ?? '#64748b'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function LoadingChart() {
  return (
    <div className="h-[280px] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function AnalyticsInsight() {
  const [data, setData]       = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    fetchAnalyticsData()
      .then(setData)
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 px-6 py-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Statistik Perawi</h1>
        <p className="text-sm text-gray-500 mt-1">Analisis statistik jaringan sanad hadis dan distribusi data perawi</p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
          Gagal memuat data: {error}
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <StatCard
          iconUrl={userrIcon}
          label="Total Perawi"
          value={loading ? '—' : (data?.totalPerawi ?? 0).toLocaleString()}
          sub="Jaringan sanad hadis"
          color="text-emerald-600"
        />
        <StatCard
          iconUrl={userssIcon}
          label="Total Relasi"
          value={loading ? '—' : (data?.totalRelasi ?? 0).toLocaleString()}
          sub="Hubungan guru-murid"
          color="text-blue-600"
        />
      </div>

      {/* Row 1: In Degree + Out Degree */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <ChartCard title="Top 10 In Degree Centrality" subtitle="Peran perawi sebagai guru: perawi dengan jumlah murid terbanyak dalam jaringan">
          {loading ? <LoadingChart /> : <TopChart data={data?.top10InDegree ?? []} metricName="In Degree Centrality" />}
        </ChartCard>

        <ChartCard title="Top 10 Out Degree Centrality" subtitle="Peran perawi sebagai murid: perawi yang belajar dari banyak guru dalam jaringan">
          {loading ? <LoadingChart /> : <TopChart data={data?.top10OutDegree ?? []} metricName="Out Degree Centrality" />}
        </ChartCard>
      </div>

      {/* Row 2: Eigenvector + Closeness + Betweenness */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <ChartCard title="Top 10 Eigenvector Centrality" subtitle="Perawi berpengaruh berdasarkan kualitas koneksi">
          {loading ? <LoadingChart /> : <TopChart data={data?.top10Eigenvector ?? []} metricName="Eigenvector Centrality" />}
        </ChartCard>

        <ChartCard title="Top 10 Closeness Centrality" subtitle="Perawi yang paling dekat dengan seluruh jaringan">
          {loading ? <LoadingChart /> : <TopChart data={data?.top10Closeness ?? []} metricName="Closeness Centrality" />}
        </ChartCard>

        <ChartCard title="Top 10 Betweenness Centrality" subtitle="Perawi yang menjadi jembatan antar perawi lain">
          {loading ? <LoadingChart /> : <TopChart data={data?.top10Betweenness ?? []} metricName="Betweenness Centrality" />}
        </ChartCard>
      </div>
    </div>
  );
}
