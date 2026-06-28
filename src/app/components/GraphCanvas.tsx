import { useRef, useEffect, useCallback } from 'react';
import { ZoomIn, ZoomOut, Home } from 'lucide-react';
import type { Narrator, Relation } from '../data/api';
import { CENTRALITY_METRICS } from '../data/api';

function Frac({ n, d }: { n: React.ReactNode; d: React.ReactNode }) {
  return (
    <span className="inline-flex flex-col items-center mx-0.5 align-middle leading-none">
      <span className="border-b border-gray-500 px-1 pb-0.5 text-[10px] leading-snug">{n}</span>
      <span className="pt-0.5 text-[10px] leading-snug">{d}</span>
    </span>
  );
}

const METRIC_FORMULAS: Record<string, React.ReactNode> = {
  inDegreeCentrality: (
    <div className="space-y-1.5">
      <div className="flex items-center text-[11px] font-mono text-gray-700">
        C<sub className="text-[9px]">ID</sub>(v)&nbsp;=&nbsp;
        <Frac n={<>deg<sup className="text-[8px]">in</sup>(v)</>} d="N − 1" />
      </div>
      <ul className="text-[10px] text-gray-400 space-y-0.5">
        <li><span className="font-mono">deg<sup>in</sup>(v)</span> = jumlah murid node v</li>
        <li><span className="font-mono">N</span> = total perawi dalam jaringan</li>
      </ul>
    </div>
  ),
  outDegreeCentrality: (
    <div className="space-y-1.5">
      <div className="flex items-center text-[11px] font-mono text-gray-700">
        C<sub className="text-[9px]">OD</sub>(v)&nbsp;=&nbsp;
        <Frac n={<>deg<sup className="text-[8px]">out</sup>(v)</>} d="N − 1" />
      </div>
      <ul className="text-[10px] text-gray-400 space-y-0.5">
        <li><span className="font-mono">deg<sup>out</sup>(v)</span> = jumlah guru node v</li>
        <li><span className="font-mono">N</span> = total perawi dalam jaringan</li>
      </ul>
    </div>
  ),
  closenessCentrality: (
    <div className="space-y-1.5">
      <div className="flex items-center text-[11px] font-mono text-gray-700">
        C<sub className="text-[9px]">C</sub>(v)&nbsp;=&nbsp;
        <Frac
          n="N − 1"
          d={<>Σ<sub className="text-[8px]">u≠v</sub> d(v, u)</>}
        />
      </div>
      <ul className="text-[10px] text-gray-400 space-y-0.5">
        <li><span className="font-mono">d(v, u)</span> = jarak terpendek v ke u</li>
        <li><span className="font-mono">N</span> = total perawi dalam jaringan</li>
      </ul>
    </div>
  ),
  betweennessCentrality: (
    <div className="space-y-1.5">
      <div className="text-[11px] font-mono text-gray-700 space-y-1">
        <div className="flex items-center flex-wrap gap-0.5">
          C<sub className="text-[9px]">B</sub>(v)&nbsp;=&nbsp;
          <span className="text-sm">Σ</span>
          <sub className="text-[8px] mr-1">s≠v≠t</sub>
          <Frac
            n={<>σ<sub className="text-[8px]">st</sub>(v)</>}
            d={<>σ<sub className="text-[8px]">st</sub></>}
          />
        </div>
        <div className="flex items-center gap-0.5 text-gray-400 text-[10px]">
          <span>norm =</span>&nbsp;
          <Frac
            n={<>C<sub className="text-[8px]">B</sub>(v)</>}
            d="(N−1)(N−2)"
          />
        </div>
      </div>
      <ul className="text-[10px] text-gray-400 space-y-0.5">
        <li><span className="font-mono">σ<sub>st</sub></span> = total jalur terpendek s→t</li>
        <li><span className="font-mono">σ<sub>st</sub>(v)</span> = jalur yang melewati v</li>
      </ul>
    </div>
  ),
  eigenvectorCentrality: (
    <div className="space-y-1.5">
      <div className="text-[11px] font-mono text-gray-700 space-y-1">
        <div className="flex items-center flex-wrap gap-0.5">
          C<sub className="text-[9px]">E</sub>(v)&nbsp;=&nbsp;
          <Frac n="1" d="λ" />
          &nbsp;
          <span className="text-sm">Σ</span>
          <sub className="text-[8px] mr-0.5">u∈N(v)</sub>
          C<sub className="text-[9px]">E</sub>(u)
        </div>
        <div className="text-[10px] text-gray-400">
          bentuk matriks: <span className="font-bold text-gray-600">Ax = λx</span>
        </div>
      </div>
      <ul className="text-[10px] text-gray-400 space-y-0.5">
        <li><span className="font-mono">A</span> = matriks adjacency jaringan</li>
        <li><span className="font-mono">λ</span> = eigenvalue terbesar</li>
        <li><span className="font-mono">x</span> = vektor skor sentralitas</li>
      </ul>
    </div>
  ),
};

interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fixed: boolean;
  targetR: number;
}

interface Transform {
  x: number;
  y: number;
  scale: number;
}

interface Props {
  narrators: Narrator[];
  relations: Relation[];
  selectedMetric: string;
  selectedNodeId: string | null;
  onNodeSelect: (id: string | null) => void;
}

function lightenColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xff) + amount);
  const b = Math.min(255, (num & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

const RANK_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#64748b'];
const RANK_RADII  = [28, 20, 14, 10, 7]; // rank 1-10, 11-20, 21-30, 31-40, 41-50

function getNodeRadius(narrator: Narrator, sizeMap: Map<string, number>): number {
  return sizeMap.get(narrator.id) ?? 9;
}

function initPosition(gen: number, genIdx: number, genCount: number): [number, number] {
  const radii: Record<number, number> = { 1: 0, 2: 180, 3: 320, 4: 460, 5: 600, 6: 740 };
  const r = radii[gen] ?? 300;
  if (r === 0) return [0, 0];
  const angle = (genIdx / genCount) * 2 * Math.PI - Math.PI / 2;
  const jitter = (Math.random() - 0.5) * 20;
  return [r * Math.cos(angle) + jitter, r * Math.sin(angle) + jitter];
}

export function GraphCanvas({ narrators, relations, selectedMetric, selectedNodeId, onNodeSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simNodesRef = useRef<Map<string, SimNode>>(new Map());
  const rankColorMapRef = useRef<Map<string, string>>(new Map());
  const rankSizeMapRef  = useRef<Map<string, number>>(new Map());
  const transformRef = useRef<Transform>({ x: 0, y: 0, scale: 1 });
  const rafRef = useRef<number>(0);
  const dragRef = useRef<{ nodeId: string; startMX: number; startMY: number; startNX: number; startNY: number } | null>(null);
  const panRef = useRef<{ startMX: number; startMY: number; startTX: number; startTY: number } | null>(null);
  const mouseDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const narratorsRef = useRef(narrators);
  const relationsRef = useRef(relations);
  const metricRef = useRef(selectedMetric);
  const selectedIdRef = useRef(selectedNodeId);
  narratorsRef.current = narrators;
  relationsRef.current = relations;
  metricRef.current = selectedMetric;
  selectedIdRef.current = selectedNodeId;

  // Update rank-based color/size map AND targetR when narrators or metric changes
  useEffect(() => {
    const RING_RADII_MAP: Record<number, number> = { 2: 180, 3: 320, 4: 460, 5: 600 };
    const ringForRank = (i: number) => i < 5 ? 2 : i < 15 ? 3 : i < 30 ? 4 : 5;

    const sorted = [...narrators].sort((a, b) => {
      const va = (a as unknown as Record<string, number>)[selectedMetric] ?? 0;
      const vb = (b as unknown as Record<string, number>)[selectedMetric] ?? 0;
      return vb - va;
    });
    const colorMap = new Map<string, string>();
    const sizeMap  = new Map<string, number>();
    sorted.forEach((n, i) => {
      const group = Math.min(Math.floor(i / 10), 4);
      colorMap.set(n.id, RANK_COLORS[group]);
      sizeMap.set(n.id,  RANK_RADII[group]);
      // Update targetR so ring position juga ikut rank metrik yang dipilih
      const simNode = simNodesRef.current.get(n.id);
      if (simNode) {
        simNode.targetR = RING_RADII_MAP[ringForRank(i)] ?? 600;
      }
    });
    rankColorMapRef.current = colorMap;
    rankSizeMapRef.current  = sizeMap;
  }, [narrators, selectedMetric]);

  // Init/sync sim nodes when narrator list changes — use array index for ring placement
  useEffect(() => {
    const total = narrators.length;
    const ring = (i: number) => i < 5 ? 2 : i < 15 ? 3 : i < 30 ? 4 : 5;

    const ringCount: Record<number, number> = {};
    const ringIdx: Record<number, number> = {};
    narrators.forEach((_, i) => { const r = ring(i); ringCount[r] = (ringCount[r] || 0) + 1; });
    Object.keys(ringCount).forEach(k => { ringIdx[Number(k)] = 0; });

    const RING_RADII: Record<number, number> = { 2: 180, 3: 320, 4: 460, 5: 600 };
    const next = new Map<string, SimNode>();
    narrators.forEach((n, i) => {
      if (simNodesRef.current.has(n.id)) {
        next.set(n.id, simNodesRef.current.get(n.id)!);
      } else {
        const r = i < total ? ring(i) : 5;
        const idx = ringIdx[r]++;
        const [x, y] = initPosition(r, idx, ringCount[r]);
        const targetR = RING_RADII[r] ?? 415;
        next.set(n.id, { id: n.id, x, y, vx: 0, vy: 0, fixed: false, targetR });
      }
    });
    simNodesRef.current = next;
  }, [narrators]);

  // Canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    transformRef.current = { x: canvas.width / 2, y: canvas.height / 2, scale: 0.85 };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // RAF loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function runTick() {
      const nodes = Array.from(simNodesRef.current.values());
      const edges = relationsRef.current;

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const d = Math.sqrt(dx * dx + dy * dy) || 0.1;
          if (d < 320) {
            const f = 2000 / (d * d);
            const fx = (dx / d) * f;
            const fy = (dy / d) * f;
            if (!nodes[i].fixed) { nodes[i].vx -= fx; nodes[i].vy -= fy; }
            if (!nodes[j].fixed) { nodes[j].vx += fx; nodes[j].vy += fy; }
          }
        }
      }

      const nodeMap = simNodesRef.current;
      edges.forEach(e => {
        const s = nodeMap.get(e.source);
        const t = nodeMap.get(e.target);
        if (!s || !t) return;
        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.1;
        const target = 200;
        const f = (d - target) * 0.003;
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        if (!s.fixed) { s.vx += fx; s.vy += fy; }
        if (!t.fixed) { t.vx -= fx; t.vy -= fy; }
      });

      const MAX_V = 50;
      nodes.forEach(n => {
        if (n.fixed) return;
        // Radial constraint: push each node toward its target ring radius
        const dist = Math.sqrt(n.x * n.x + n.y * n.y) || 0.1;
        const radialF = (dist - n.targetR) * 0.014;
        n.vx -= (n.x / dist) * radialF;
        n.vy -= (n.y / dist) * radialF;
        n.vx *= 0.78;
        n.vy *= 0.78;
        if (!isFinite(n.vx) || Math.abs(n.vx) > MAX_V) n.vx = 0;
        if (!isFinite(n.vy) || Math.abs(n.vy) > MAX_V) n.vy = 0;
        n.x += n.vx;
        n.y += n.vy;
        if (!isFinite(n.x)) n.x = (Math.random() - 0.5) * 400;
        if (!isFinite(n.y)) n.y = (Math.random() - 0.5) * 400;
      });
    }

    function draw() {
      const { width, height } = canvas!;
      ctx!.clearRect(0, 0, width, height);

      const bg = ctx!.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#f8fafc');
      bg.addColorStop(1, '#f1f5f9');
      ctx!.fillStyle = bg;
      ctx!.fillRect(0, 0, width, height);

      const { x: tx, y: ty, scale: s } = transformRef.current;
      ctx!.save();
      ctx!.translate(tx, ty);
      ctx!.scale(s, s);

      const narrs = narratorsRef.current;
      const rels = relationsRef.current;
      const selId = selectedIdRef.current;
      const nodeMap = simNodesRef.current;

      const connectedIds = new Set<string>();
      if (selId) {
        rels.forEach(r => {
          if (r.source === selId) connectedIds.add(r.target);
          if (r.target === selId) connectedIds.add(r.source);
        });
      }

      // Draw edges
      rels.forEach(rel => {
        const src = nodeMap.get(rel.source);
        const tgt = nodeMap.get(rel.target);
        if (!src || !tgt) return;
        const isHighlighted = selId === rel.source || selId === rel.target;

        ctx!.beginPath();
        ctx!.moveTo(src.x, src.y);
        ctx!.lineTo(tgt.x, tgt.y);

        if (isHighlighted) {
          const grad = ctx!.createLinearGradient(src.x, src.y, tgt.x, tgt.y);
          grad.addColorStop(0, 'rgba(16,185,129,0.85)');
          grad.addColorStop(1, 'rgba(59,130,246,0.85)');
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 2 / s;
        } else {
          ctx!.strokeStyle = selId ? 'rgba(148,163,184,0.2)' : 'rgba(100,116,139,0.35)';
          ctx!.lineWidth = 0.8 / s;
        }
        ctx!.stroke();

        if (isHighlighted) {
          const dx = tgt.x - src.x;
          const dy = tgt.y - src.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const nx = dx / d;
          const ny = dy / d;
          const tgtNarr = narrs.find(n => n.id === rel.target);
          const tgtR = tgtNarr ? getNodeRadius(tgtNarr, rankSizeMapRef.current) : 10;
          const ax = tgt.x - nx * (tgtR + 5);
          const ay = tgt.y - ny * (tgtR + 5);
          const as_ = 9 / s;
          ctx!.beginPath();
          ctx!.moveTo(ax, ay);
          ctx!.lineTo(ax - ny * as_ * 0.45 - nx * as_, ay + nx * as_ * 0.45 - ny * as_);
          ctx!.lineTo(ax + ny * as_ * 0.45 - nx * as_, ay - nx * as_ * 0.45 - ny * as_);
          ctx!.closePath();
          ctx!.fillStyle = 'rgba(16,185,129,0.9)';
          ctx!.fill();
        }
      });

      // Draw nodes
      narrs.forEach(narrator => {
        const sim = nodeMap.get(narrator.id);
        if (!sim || !isFinite(sim.x) || !isFinite(sim.y)) return;
        const radius = getNodeRadius(narrator, rankSizeMapRef.current);
        if (!isFinite(radius) || radius <= 0) return;
        const color = rankColorMapRef.current.get(narrator.id) ?? '#64748b';
        const isSelected = selId === narrator.id;
        const isConnected = connectedIds.has(narrator.id);
        const isDimmed = !!selId && !isSelected && !isConnected;

        ctx!.globalAlpha = isDimmed ? 0.2 : 1;

        if (isSelected) {
          ctx!.shadowBlur = 28;
          ctx!.shadowColor = '#10b981';
        } else if (!isDimmed) {
          ctx!.shadowBlur = 10;
          ctx!.shadowColor = color;
        }

        ctx!.beginPath();
        ctx!.arc(sim.x, sim.y, radius, 0, 2 * Math.PI);
        const grad = ctx!.createRadialGradient(sim.x - radius * 0.3, sim.y - radius * 0.3, 0, sim.x, sim.y, radius);
        grad.addColorStop(0, lightenColor(color, 50));
        grad.addColorStop(1, color);
        ctx!.fillStyle = grad;
        ctx!.fill();

        ctx!.shadowBlur = 0;

        if (isSelected) {
          ctx!.beginPath();
          ctx!.arc(sim.x, sim.y, radius + 4, 0, 2 * Math.PI);
          ctx!.strokeStyle = '#10b981';
          ctx!.lineWidth = 2.5 / s;
          ctx!.stroke();
          ctx!.beginPath();
          ctx!.arc(sim.x, sim.y, radius + 10, 0, 2 * Math.PI);
          ctx!.strokeStyle = 'rgba(16,185,129,0.25)';
          ctx!.lineWidth = 1.5 / s;
          ctx!.stroke();
        }

        ctx!.globalAlpha = 1;

        // Label
        const fontSize = 11 / s;
        ctx!.font = `${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'top';
        const label = narrator.name.length > 20 ? narrator.name.substring(0, 18) + '…' : narrator.name;
        const tw = ctx!.measureText(label).width;
        ctx!.fillStyle = `rgba(241,245,249,${isDimmed ? 0 : 0.8})`;
        ctx!.fillRect(sim.x - tw / 2 - 2 / s, sim.y + radius + 3 / s, tw + 4 / s, fontSize + 3 / s);
        ctx!.fillStyle = isDimmed ? 'rgba(100,116,139,0.3)' : isSelected ? '#059669' : '#374151';
        ctx!.fillText(label, sim.x, sim.y + radius + 3 / s);
      });

      ctx!.restore();
    }

    function loop() {
      runTick();
      draw();
      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const getPos = (e: React.MouseEvent): { x: number; y: number } => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const toWorld = (cx: number, cy: number): [number, number] => {
    const { x, y, scale } = transformRef.current;
    return [(cx - x) / scale, (cy - y) / scale];
  };

  const hitTest = (wx: number, wy: number): string | null => {
    const narrs = narratorsRef.current;
    for (let i = narrs.length - 1; i >= 0; i--) {
      const n = narrs[i];
      const sim = simNodesRef.current.get(n.id);
      if (!sim) continue;
      const r = getNodeRadius(n, rankSizeMapRef.current);
      const dx = wx - sim.x;
      const dy = wy - sim.y;
      if (dx * dx + dy * dy <= r * r) return n.id;
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getPos(e);
    mouseDownPosRef.current = pos;
    const [wx, wy] = toWorld(pos.x, pos.y);
    const hit = hitTest(wx, wy);
    if (hit) {
      const sim = simNodesRef.current.get(hit);
      if (sim) {
        sim.fixed = true;
        dragRef.current = { nodeId: hit, startMX: pos.x, startMY: pos.y, startNX: sim.x, startNY: sim.y };
      }
    } else {
      panRef.current = { startMX: pos.x, startMY: pos.y, startTX: transformRef.current.x, startTY: transformRef.current.y };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const pos = getPos(e);
    if (dragRef.current) {
      const { nodeId, startMX, startMY, startNX, startNY } = dragRef.current;
      const { scale } = transformRef.current;
      const sim = simNodesRef.current.get(nodeId);
      if (sim) {
        sim.x = startNX + (pos.x - startMX) / scale;
        sim.y = startNY + (pos.y - startMY) / scale;
        sim.vx = 0; sim.vy = 0;
      }
    } else if (panRef.current) {
      const { startMX, startMY, startTX, startTY } = panRef.current;
      transformRef.current.x = startTX + (pos.x - startMX);
      transformRef.current.y = startTY + (pos.y - startMY);
    }
  };

  const handleMouseUp = () => {
    if (dragRef.current) {
      const sim = simNodesRef.current.get(dragRef.current.nodeId);
      if (sim) sim.fixed = false;
      dragRef.current = null;
    }
    panRef.current = null;
  };

  const handleClick = (e: React.MouseEvent) => {
    const pos = getPos(e);
    const start = mouseDownPosRef.current;
    if (!start) return;
    const dist = Math.sqrt((pos.x - start.x) ** 2 + (pos.y - start.y) ** 2);
    if (dist > 5) return;
    const [wx, wy] = toWorld(pos.x, pos.y);
    const hit = hitTest(wx, wy);
    onNodeSelect(hit === selectedIdRef.current ? null : hit);
  };

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    const { x, y, scale } = transformRef.current;
    const newScale = Math.max(0.15, Math.min(5, scale * factor));
    const af = newScale / scale;
    transformRef.current = { x: cx - (cx - x) * af, y: cy - (cy - y) * af, scale: newScale };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const zoom = (factor: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const { x, y, scale } = transformRef.current;
    const newScale = Math.max(0.15, Math.min(5, scale * factor));
    const af = newScale / scale;
    transformRef.current = { x: cx - (cx - x) * af, y: cy - (cy - y) * af, scale: newScale };
  };

  const autoFit = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nodes = Array.from(simNodesRef.current.values()).filter(n => isFinite(n.x) && isFinite(n.y));
    if (nodes.length === 0) {
      transformRef.current = { x: canvas.width / 2, y: canvas.height / 2, scale: 0.85 };
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.forEach(n => {
      minX = Math.min(minX, n.x - 35);
      maxX = Math.max(maxX, n.x + 35);
      minY = Math.min(minY, n.y - 35);
      maxY = Math.max(maxY, n.y + 35);
    });
    const pad = 60;
    const scale = Math.min(
      (canvas.width  - pad * 2) / (maxX - minX),
      (canvas.height - pad * 2) / (maxY - minY),
      1.2,
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    transformRef.current = {
      x: canvas.width  / 2 - cx * scale,
      y: canvas.height / 2 - cy * scale,
      scale,
    };
  }, []);

  // Auto-fit 2.5 detik setelah data pertama kali tersedia
  useEffect(() => {
    if (narrators.length === 0) return;
    const t = setTimeout(autoFit, 2500);
    return () => clearTimeout(t);
  }, [narrators, autoFit]);

  const resetView = autoFit;

  return (
    <div className="relative w-full h-full select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={handleClick}
        style={{ display: 'block' }}
      />

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
        <button onClick={() => zoom(1.2)} className="w-8 h-8 bg-white border border-gray-300 text-gray-600 rounded-md flex items-center justify-center hover:bg-gray-100 hover:text-gray-900 transition-colors shadow-sm">
          <ZoomIn size={15} />
        </button>
        <button onClick={() => zoom(0.83)} className="w-8 h-8 bg-white border border-gray-300 text-gray-600 rounded-md flex items-center justify-center hover:bg-gray-100 hover:text-gray-900 transition-colors shadow-sm">
          <ZoomOut size={15} />
        </button>
        <button onClick={resetView} className="w-8 h-8 bg-white border border-gray-300 text-gray-600 rounded-md flex items-center justify-center hover:bg-gray-100 hover:text-gray-900 transition-colors shadow-sm">
          <Home size={14} />
        </button>
      </div>

      {/* Legend */}
      {(() => {
        const sorted = [...narrators].sort((a, b) => {
          const va = (a as unknown as Record<string, number>)[selectedMetric] ?? 0;
          const vb = (b as unknown as Record<string, number>)[selectedMetric] ?? 0;
          return vb - va;
        });
        const groups = [
          { range: '1–10',  start: 0  },
          { range: '11–20', start: 10 },
          { range: '21–30', start: 20 },
          { range: '31–40', start: 30 },
          { range: '41–50', start: 40 },
        ].filter(g => sorted[g.start]);
        return (
          <div className="absolute top-4 right-4 bg-white/92 border border-gray-200 rounded-xl p-3 backdrop-blur-sm shadow-sm">
            <p className="text-xs text-gray-500 font-medium mb-2 uppercase tracking-wide">Keterangan</p>
            <div className="space-y-1.5">
              {groups.map((g, i) => (
                <div key={g.range} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: RANK_COLORS[i], boxShadow: `0 0 6px ${RANK_COLORS[i]}60` }} />
                  <span className="text-xs text-gray-700">Rank {g.range}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-2 border-t border-gray-200">
              <p className="text-xs text-gray-400">Ukuran node = nilai metrik sentralitas</p>
              <p className="text-xs text-gray-400 mt-0.5">Panah = arah Murid → Guru</p>
            </div>
          </div>
        );
      })()}

      {/* Penjelasan Metrik Sentralitas */}
      {(() => {
        const metric = CENTRALITY_METRICS.find(m => m.id === selectedMetric);
        if (!metric) return null;
        return (
          <div className="absolute top-4 left-4 bg-white/92 border border-gray-200 rounded-xl backdrop-blur-sm shadow-sm max-w-xs overflow-hidden">
            <div className="px-3 pt-3 pb-2 border-b border-gray-100">
              <p className="text-xs font-semibold text-gray-700 mb-1">{metric.label}</p>
              <p className="text-xs text-gray-400 leading-relaxed">{metric.description}</p>
            </div>
            <div className="px-3 py-2.5">
              <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-2">Rumus</p>
              {METRIC_FORMULAS[metric.id]}
            </div>
          </div>
        );
      })()}


       

      {/* Hint */}
      <div className="absolute bottom-4 left-4 bg-white/80 border border-gray-200 rounded-lg px-3 py-2 backdrop-blur-sm shadow-sm">
        <p className="text-xs text-gray-500">Klik node untuk detail · Drag untuk pindah · Scroll untuk zoom</p>
      </div>
    </div>
  );
}
