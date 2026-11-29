import { useState, useEffect, useRef, useCallback } from 'react';
import { TrafficEvent, CaptureStatus } from '../types';

export type ThreatNodeType = 'host' | 'normal' | 'suspicious' | 'attack';

export interface ThreatNode3D {
  id: string;
  ip: string;
  position: [number, number, number];
  type: ThreatNodeType;
  attackType: string;
  confidence: number;
  flowCount: number;
  packetCount: number;
  bytes: number;
  lastSeen: number;
  latestEvent?: TrafficEvent;
}

export interface ThreatEdge3D {
  id: string;
  source: [number, number, number];
  target: [number, number, number];
  sourceIp: string;
  targetIp: string;
  sourcePort: number;
  destinationPort: number;
  protocol: string;
  type: ThreatNodeType;
  attackType: string;
  confidence: number;
  lastSeen: number;
  event: TrafficEvent;
}

export interface ThreatGraphStats {
  totalNodes: number;
  attackNodes: number;
  suspiciousNodes: number;
  normalNodes: number;
  activeLinks: number;
}

const MAX_NODES = 45;
const MAX_EDGES = 60;
const NODE_TTL_MS = 45000; // 45 seconds retention for real-time visualization

function getIpCoordinates(ip: string, index: number, total: number = 36): [number, number, number] {
  let hash = 0;
  for (let i = 0; i < ip.length; i++) {
    hash = (hash * 31 + ip.charCodeAt(i)) | 0;
  }
  const absHash = Math.abs(hash);

  // Fibonacci spiral on sphere around host
  const phi = Math.acos(1 - (2 * ((index + 1) % total)) / total);
  const theta = index * 2.399963229728653 + ((absHash % 100) / 100) * 0.5;
  const radius = 13 + (absHash % 9); // Radius between 13 and 21

  const x = radius * Math.sin(phi) * Math.cos(theta);
  const y = (radius * 0.75) * Math.sin(phi) * Math.sin(theta); // Slightly flattened on Y axis
  const z = radius * Math.cos(phi);

  return [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))];
}

export function determineThreatType(event: TrafficEvent): ThreatNodeType {
  if (event.prediction === 'ATTACK') {
    return 'attack';
  }
  const status = (event.validation_status || '').toUpperCase();
  if (status.includes('UNVERIFIED') || (event.confidence < 0.65 && event.confidence > 0.0)) {
    return 'suspicious';
  }
  return 'normal';
}

export function useThreatGraph3D(
  latestEvent: TrafficEvent | null,
  initialEvents: TrafficEvent[] = [],
  captureStatus?: CaptureStatus | null
) {
  const [nodes, setNodes] = useState<ThreatNode3D[]>([]);
  const [edges, setEdges] = useState<ThreatEdge3D[]>([]);
  const [selectedItem, setSelectedItem] = useState<{ node?: ThreatNode3D; edge?: ThreatEdge3D } | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [filterType, setFilterType] = useState<'ALL' | 'ATTACK' | 'SUSPICIOUS' | 'NORMAL'>('ALL');

  const nodeMapRef = useRef<Map<string, ThreatNode3D>>(new Map());
  const edgeMapRef = useRef<Map<string, ThreatEdge3D>>(new Map());
  const nodeIndexCounter = useRef<number>(0);

  const hostIp = captureStatus?.interface_ip && captureStatus.interface_ip !== 'Unknown'
    ? captureStatus.interface_ip
    : '192.168.31.63';

  // Ensure central host node always exists at origin
  const ensureHostNode = useCallback(() => {
    if (!nodeMapRef.current.has(hostIp)) {
      nodeMapRef.current.set(hostIp, {
        id: hostIp,
        ip: hostIp,
        position: [0, 0, 0],
        type: 'host',
        attackType: 'Monitored Host',
        confidence: 1.0,
        flowCount: 0,
        packetCount: 0,
        bytes: 0,
        lastSeen: Date.now(),
      });
    }
  }, [hostIp]);

  // Process a traffic event into 3D graph state
  const ingestEvent = useCallback(
    (event: TrafficEvent) => {
      ensureHostNode();

      const threatType = determineThreatType(event);
      const now = Date.now();
      const srcIp = event.source_ip;
      const dstIp = event.destination_ip;

      // Update or create source node if not host
      [srcIp, dstIp].forEach((ip) => {
        if (!ip) return;
        const isHost = ip === hostIp;
        if (isHost) return;

        let existing = nodeMapRef.current.get(ip);
        if (!existing) {
          const pos = getIpCoordinates(ip, nodeIndexCounter.current++);
          existing = {
            id: ip,
            ip,
            position: pos,
            type: threatType,
            attackType: event.attack_type,
            confidence: event.confidence,
            flowCount: 1,
            packetCount: event.packet_count || 1,
            bytes: event.packet_size || 0,
            lastSeen: now,
            latestEvent: event,
          };
        } else {
          // Promote threat type if higher severity observed
          let updatedType = existing.type;
          if (threatType === 'attack') {
            updatedType = 'attack';
          } else if (threatType === 'suspicious' && existing.type !== 'attack') {
            updatedType = 'suspicious';
          }

          existing = {
            ...existing,
            type: updatedType,
            attackType: threatType === 'attack' ? event.attack_type : existing.attackType,
            confidence: Math.max(existing.confidence, event.confidence),
            flowCount: existing.flowCount + 1,
            packetCount: existing.packetCount + (event.packet_count || 1),
            bytes: existing.bytes + (event.packet_size || 0),
            lastSeen: now,
            latestEvent: event,
          };
        }
        nodeMapRef.current.set(ip, existing);
      });

      // Update central host flow counters
      const hostNode = nodeMapRef.current.get(hostIp);
      if (hostNode) {
        hostNode.flowCount += 1;
        hostNode.packetCount += event.packet_count || 1;
        hostNode.bytes += event.packet_size || 0;
        hostNode.lastSeen = now;
      }

      // Create or update Edge
      const edgeId = `${srcIp}->${dstIp}:${event.protocol}`;
      const srcPos = nodeMapRef.current.get(srcIp)?.position || [0, 0, 0];
      const dstPos = nodeMapRef.current.get(dstIp)?.position || [0, 0, 0];

      edgeMapRef.current.set(edgeId, {
        id: edgeId,
        source: srcPos,
        target: dstPos,
        sourceIp: srcIp,
        targetIp: dstIp,
        sourcePort: event.source_port,
        destinationPort: event.destination_port,
        protocol: event.protocol,
        type: threatType,
        attackType: event.attack_type,
        confidence: event.confidence,
        lastSeen: now,
        event,
      });

      // Prune oldest nodes/edges if exceeding capacity
      if (nodeMapRef.current.size > MAX_NODES) {
        const sorted = Array.from(nodeMapRef.current.entries())
          .filter(([ip]) => ip !== hostIp)
          .sort((a, b) => a[1].lastSeen - b[1].lastSeen);

        const pruneCount = nodeMapRef.current.size - MAX_NODES;
        for (let i = 0; i < pruneCount; i++) {
          nodeMapRef.current.delete(sorted[i][0]);
        }
      }

      if (edgeMapRef.current.size > MAX_EDGES) {
        const sortedEdges = Array.from(edgeMapRef.current.entries())
          .sort((a, b) => a[1].lastSeen - b[1].lastSeen);
        const pruneEdgeCount = edgeMapRef.current.size - MAX_EDGES;
        for (let i = 0; i < pruneEdgeCount; i++) {
          edgeMapRef.current.delete(sortedEdges[i][0]);
        }
      }

      // Commit to React state
      setNodes(Array.from(nodeMapRef.current.values()));
      setEdges(Array.from(edgeMapRef.current.values()));
    },
    [ensureHostNode, hostIp]
  );

  // Ingest initial history on mount
  useEffect(() => {
    if (initialEvents && initialEvents.length > 0) {
      initialEvents.slice(-25).forEach(ingestEvent);
    } else {
      ensureHostNode();
      setNodes(Array.from(nodeMapRef.current.values()));
    }
  }, [initialEvents, ingestEvent, ensureHostNode]);

  // Handle incoming live WebSocket event
  useEffect(() => {
    if (latestEvent && !isPaused) {
      ingestEvent(latestEvent);
    }
  }, [latestEvent, isPaused, ingestEvent]);

  // Periodic pruning of stale flows (older than NODE_TTL_MS)
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPaused) return;
      const now = Date.now();
      let changed = false;

      // Keep host and remove nodes older than TTL unless they have recent attack history
      for (const [ip, node] of nodeMapRef.current.entries()) {
        if (ip === hostIp) continue;
        if (now - node.lastSeen > NODE_TTL_MS && node.type !== 'attack') {
          nodeMapRef.current.delete(ip);
          changed = true;
        }
      }

      for (const [id, edge] of edgeMapRef.current.entries()) {
        if (now - edge.lastSeen > NODE_TTL_MS / 2) {
          edgeMapRef.current.delete(id);
          changed = true;
        }
      }

      if (changed) {
        setNodes(Array.from(nodeMapRef.current.values()));
        setEdges(Array.from(edgeMapRef.current.values()));
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isPaused, hostIp]);

  // Filtered nodes and edges based on filterType
  const filteredNodes = nodes.filter((n) => {
    if (n.type === 'host') return true;
    if (filterType === 'ALL') return true;
    if (filterType === 'ATTACK') return n.type === 'attack';
    if (filterType === 'SUSPICIOUS') return n.type === 'suspicious';
    if (filterType === 'NORMAL') return n.type === 'normal';
    return true;
  });

  const filteredEdges = edges.filter((e) => {
    if (filterType === 'ALL') return true;
    if (filterType === 'ATTACK') return e.type === 'attack';
    if (filterType === 'SUSPICIOUS') return e.type === 'suspicious';
    if (filterType === 'NORMAL') return e.type === 'normal';
    return true;
  });

  const stats: ThreatGraphStats = {
    totalNodes: nodes.length,
    attackNodes: nodes.filter((n) => n.type === 'attack').length,
    suspiciousNodes: nodes.filter((n) => n.type === 'suspicious').length,
    normalNodes: nodes.filter((n) => n.type === 'normal').length,
    activeLinks: edges.length,
  };

  const clearSelection = useCallback(() => setSelectedItem(null), []);

  const selectNode = useCallback((node: ThreatNode3D) => {
    setSelectedItem({ node });
  }, []);

  const selectEdge = useCallback((edge: ThreatEdge3D) => {
    setSelectedItem({ edge });
  }, []);

  return {
    nodes: filteredNodes,
    edges: filteredEdges,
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
  };
}
