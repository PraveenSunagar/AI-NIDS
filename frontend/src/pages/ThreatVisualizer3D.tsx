import React, { useEffect, useState, useRef } from 'react';
import { TrafficEvent, CaptureStatus } from '../types';
import { trafficApi } from '../services/api';
import { useThreatGraph3D } from '../hooks/useThreatGraph3D';
import { ThreatCanvas3D, ThreatCanvas3DRef } from '../components/3d/ThreatCanvas3D';
import { ThreatInspectorHUD } from '../components/3d/ThreatInspectorHUD';
import {
  Boxes,
  Play,
  Pause,
  RotateCcw,
  Filter,
  ShieldAlert,
  AlertTriangle,
  ShieldCheck,
  Server,
  Activity,
  Layers,
  Info
} from 'lucide-react';

interface ThreatVisualizer3DProps {
  latestEvent: TrafficEvent | null;
  captureStatus?: CaptureStatus | null;
}

export const ThreatVisualizer3D: React.FC<ThreatVisualizer3DProps> = ({ latestEvent, captureStatus }) => {
  const [initialEvents, setInitialEvents] = useState<TrafficEvent[]>([]);
  const canvasRef = useRef<ThreatCanvas3DRef>(null);

  // Fetch initial history on mount to populate topology immediately
  useEffect(() => {
    trafficApi
      .getHistory(40)
      .then((data) => setInitialEvents(data || []))
      .catch((err) => console.error('Failed to load initial history for 3D map', err));
  }, []);

  const {
    nodes,
    edges,
    stats,
    selectedItem,
    selectNode,
    selectEdge,
    clearSelection,
    isPaused,
    setIsPaused,
    filterType,
    setFilterType,
    hostIp,
  } = useThreatGraph3D(latestEvent, initialEvents, captureStatus);

  return (
    <div className="h-[calc(100vh-6.5rem)] flex flex-col space-y-4">
      {/* Top Controls & Header Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 border-b border-soc-border pb-3 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Boxes className="w-5 h-5 text-sky-400 animate-pulse" /> 3D Network Threat Visualization
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">
              WEBGL REAL-TIME TOPOLOGY
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Interactive spatial representation of network flows, host nodes, and ML attack classifications
          </p>
        </div>

        {/* Action Controls & Filter */}
        <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
          {/* Pause / Resume */}
          <button
            onClick={() => setIsPaused(!isPaused)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold transition-all ${
              isPaused
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-slate-800 text-slate-300 border-soc-border hover:bg-slate-700'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {isPaused ? 'Resume Stream' : 'Pause Stream'}
          </button>

          {/* Reset Camera */}
          <button
            onClick={() => canvasRef.current?.resetCamera()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 border border-soc-border hover:bg-slate-700 transition-colors"
            title="Reset Orbit Camera"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset View
          </button>

          {/* Threat Filter Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-soc-border rounded-lg px-2.5 py-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Nodes ({stats.totalNodes})</option>
              <option value="ATTACK">Attacks Only ({stats.attackNodes})</option>
              <option value="SUSPICIOUS">Suspicious Only ({stats.suspiciousNodes})</option>
              <option value="NORMAL">Normal Only ({stats.normalNodes})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Metric Counters & Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-900/70 border border-soc-border px-3.5 py-2 rounded-xl text-xs font-mono shrink-0">
        {/* Live Metrics */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Server className="w-3.5 h-3.5 text-sky-400" />
            <span>Host: <strong className="text-white">{hostIp}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Normal: <strong>{stats.normalNodes}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Suspicious: <strong>{stats.suspiciousNodes}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-rose-400 font-bold">
            <ShieldAlert className="w-3.5 h-3.5 animate-pulse" />
            <span>Attacks: <strong>{stats.attackNodes}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Active Links: <strong className="text-slate-200">{stats.activeLinks}</strong></span>
          </div>
        </div>

        {/* Color Legend (README Spec) */}
        <div className="flex items-center gap-3 text-[11px] border-t sm:border-t-0 sm:border-l border-soc-border/60 pt-1.5 sm:pt-0 sm:pl-3">
          <span className="text-slate-400 font-sans text-[10px] uppercase tracking-wider">Legend:</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block shadow-sm shadow-emerald-500/50" /> Normal
          </span>
          <span className="flex items-center gap-1 text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block shadow-sm shadow-amber-500/50" /> Suspicious
          </span>
          <span className="flex items-center gap-1 text-rose-400">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block shadow-sm shadow-rose-500/50" /> Attacks
          </span>
          <span className="flex items-center gap-1 text-sky-400">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block shadow-sm shadow-sky-400/50" /> Server Host
          </span>
        </div>
      </div>

      {/* Main 3D WebGL Canvas Container */}
      <div className="flex-1 relative rounded-xl border border-soc-border overflow-hidden min-h-[420px] shadow-2xl">
        <ThreatCanvas3D
          ref={canvasRef}
          nodes={nodes}
          edges={edges}
          selectedItem={selectedItem}
          onSelectNode={selectNode}
          onSelectEdge={selectEdge}
          onClearSelection={clearSelection}
        />

        {/* Floating Telemetry Inspector HUD */}
        <ThreatInspectorHUD selectedItem={selectedItem} onClose={clearSelection} />

        {/* Interactive Controls Overlay Helper */}
        <div className="absolute bottom-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-soc-border/70 backdrop-blur-md text-[11px] font-mono text-slate-400 flex items-center gap-2 pointer-events-none select-none">
          <Info className="w-3.5 h-3.5 text-sky-400" />
          <span>
            <strong className="text-slate-200">Rotate:</strong> Left-Click + Drag &nbsp;|&nbsp;
            <strong className="text-slate-200">Zoom:</strong> Scroll Wheel &nbsp;|&nbsp;
            <strong className="text-slate-200">Pan:</strong> Right-Click + Drag &nbsp;|&nbsp;
            <strong className="text-slate-200">Inspect:</strong> Click Node
          </span>
        </div>
      </div>
    </div>
  );
};
