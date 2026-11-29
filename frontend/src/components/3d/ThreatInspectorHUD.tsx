import React from 'react';
import { X, ShieldAlert, ShieldCheck, AlertTriangle, ArrowRight, Activity, Clock, Layers } from 'lucide-react';
import { ThreatNode3D, ThreatEdge3D } from '../../hooks/useThreatGraph3D';
import { SeverityBadge } from '../AlertBadge';

interface ThreatInspectorHUDProps {
  selectedItem: { node?: ThreatNode3D; edge?: ThreatEdge3D } | null;
  onClose: () => void;
}

export const ThreatInspectorHUD: React.FC<ThreatInspectorHUDProps> = ({ selectedItem, onClose }) => {
  if (!selectedItem || (!selectedItem.node && !selectedItem.edge)) {
    return null;
  }

  const { node, edge } = selectedItem;
  const event = node?.latestEvent || edge?.event;

  const isAttack = (node?.type === 'attack') || (edge?.type === 'attack');
  const isSuspicious = (node?.type === 'suspicious') || (edge?.type === 'suspicious');
  const isHost = node?.type === 'host';

  const sourceIp = event?.source_ip || (node ? (isHost ? 'Local Interface' : node.ip) : edge?.sourceIp || 'Unknown');
  const destIp = event?.destination_ip || (edge ? edge.targetIp : isHost ? '0.0.0.0 (Host)' : 'Defended Server');
  const sourcePort = event?.source_port || edge?.sourcePort || 0;
  const destPort = event?.destination_port || edge?.destinationPort || 0;
  const protocol = (event?.protocol || edge?.protocol || 'TCP').toUpperCase();
  const attackType = event?.attack_type || node?.attackType || edge?.attackType || 'Normal';
  const confidence = event?.confidence ?? node?.confidence ?? edge?.confidence ?? 0.95;
  const timestamp = event?.timestamp || (node ? new Date(node.lastSeen).toLocaleTimeString() : 'Live');
  const severity = event?.severity || (isAttack ? 'HIGH' : isSuspicious ? 'LOW' : 'NORMAL');
  const packetCount = event?.packet_count || node?.packetCount || 1;
  const packetSize = event?.packet_size || node?.bytes || 0;

  return (
    <div className="absolute top-4 right-4 z-20 w-84 sm:w-96 bg-slate-950/90 border border-soc-border backdrop-blur-md rounded-xl p-4 shadow-2xl space-y-3.5 text-xs font-mono animate-in fade-in slide-in-from-right duration-200">
      {/* HUD Header */}
      <div className="flex items-center justify-between border-b border-soc-border pb-2.5">
        <div className="flex items-center gap-2">
          {isAttack ? (
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 animate-pulse" />
          ) : isSuspicious ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          ) : isHost ? (
            <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          )}
          <div>
            <h3 className="font-bold text-white text-sm tracking-wide">
              {node ? `Node: ${node.ip}` : `Flow: ${edge?.sourceIp} → ${edge?.targetIp}`}
            </h3>
            <span className="text-[10px] text-slate-400">
              {isHost ? 'Protected Core Server' : isAttack ? 'Detected Network Threat' : 'Monitored Traffic Vector'}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title="Close Inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 7 Required Attack Information Fields */}
      <div className="grid grid-cols-2 gap-2 bg-slate-900/60 p-2.5 rounded-lg border border-soc-border/60">
        <div>
          <span className="text-[10px] text-slate-500 block uppercase">1. Source IP</span>
          <span className="text-slate-200 font-bold truncate block">{sourceIp}</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block uppercase">2. Destination IP</span>
          <span className="text-slate-200 font-bold truncate block">{destIp}</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block uppercase">3. Protocol</span>
          <span className="text-sky-400 font-bold">{protocol}</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block uppercase">4. Ports (Src → Dst)</span>
          <span className="text-slate-300">
            {sourcePort > 0 ? sourcePort : 'Dynamic'} <ArrowRight className="inline w-3 h-3 text-slate-500" /> {destPort > 0 ? destPort : 'Any'}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block uppercase">5. Attack Type</span>
          <span className={isAttack ? 'text-rose-400 font-bold' : isSuspicious ? 'text-amber-400' : 'text-emerald-400'}>
            {attackType}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block uppercase">6. Prediction Confidence</span>
          <span className="text-slate-200 font-bold">
            {(confidence * 100).toFixed(1)}%
          </span>
        </div>
        <div className="col-span-2 flex items-center justify-between border-t border-soc-border/40 pt-1.5 mt-0.5">
          <div>
            <span className="text-[10px] text-slate-500 block uppercase">7. Timestamp</span>
            <span className="text-slate-300 flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-500" /> {timestamp}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block uppercase mb-0.5 text-right">Severity</span>
            <SeverityBadge severity={severity} />
          </div>
        </div>
      </div>

      {/* Flow Activity Summary */}
      <div className="flex items-center justify-between px-2 py-1.5 rounded bg-slate-900/40 text-[11px] text-slate-400 border border-soc-border/40">
        <span className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-sky-400" /> Packets: <strong className="text-slate-200">{packetCount}</strong>
        </span>
        <span className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-400" /> Volume: <strong className="text-slate-200">{packetSize} B</strong>
        </span>
      </div>

      {/* Evidence & Status if present */}
      {event?.evidence && event.evidence.length > 0 && (
        <div className="space-y-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider">Classification Evidence</span>
          <div className="p-2 rounded bg-slate-900/80 border border-soc-border/60 text-[11px] text-slate-300 space-y-1">
            {event.evidence.map((ev, i) => (
              <div key={i} className="flex items-start gap-1">
                <span className="text-sky-400">•</span>
                <span>{ev}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
