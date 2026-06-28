import { useState, useEffect } from 'react';
import { fetchTopNarrators, fetchRelationsForNarrators } from '../data/api';
import type { Narrator, Relation } from '../data/api';

interface GraphData {
  narrators: Narrator[];
  relations: Relation[];
  loading: boolean;
  error: string | null;
}


export function useGraphData(selectedMetric: string): GraphData {
  const [narrators, setNarrators] = useState<Narrator[]>([]);
  const [relations, setRelations] = useState<Relation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    fetchTopNarrators(selectedMetric, 50)
      .then(async top50 => {
        const names = top50.map(n => n.name);
        const rels = await fetchRelationsForNarrators(names);
        setNarrators(top50);
        setRelations(rels);
      })
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [selectedMetric]);

  return { narrators, relations, loading, error };
}
