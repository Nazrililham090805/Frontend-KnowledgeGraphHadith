import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { KnowledgeGraphExplorer } from './pages/KnowledgeGraphExplorer';
import { AnalyticsInsight } from './pages/AnalyticsInsight';
import { RelationsTable } from './pages/RelationsTable';
import { PerawiTable } from './pages/PerawiTable';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: KnowledgeGraphExplorer },
      { path: 'analytics', Component: AnalyticsInsight },
      { path: 'relations', Component: RelationsTable },
      { path: 'perawi', Component: PerawiTable },
    ],
  },
]);
