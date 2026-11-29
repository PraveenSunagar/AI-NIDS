import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ThreatNode3D, ThreatEdge3D } from '../../hooks/useThreatGraph3D';
import { NetworkNode3D } from './NetworkNode3D';
import { FlowEdge3D } from './FlowEdge3D';

export interface ThreatCanvas3DRef {
  resetCamera: () => void;
}

interface ThreatCanvas3DProps {
  nodes: ThreatNode3D[];
  edges: ThreatEdge3D[];
  selectedItem: { node?: ThreatNode3D; edge?: ThreatEdge3D } | null;
  onSelectNode: (node: ThreatNode3D) => void;
  onSelectEdge: (edge: ThreatEdge3D) => void;
  onClearSelection: () => void;
}

export const ThreatCanvas3D = forwardRef<ThreatCanvas3DRef, ThreatCanvas3DProps>(
  ({ nodes, edges, selectedItem, onSelectNode, onSelectEdge, onClearSelection }, ref) => {
    const controlsRef = useRef<OrbitControlsImpl>(null);

    useImperativeHandle(ref, () => ({
      resetCamera: () => {
        if (controlsRef.current) {
          controlsRef.current.reset();
        }
      },
    }));

    return (
      <div className="w-full h-full relative bg-radial from-slate-900 to-slate-950 overflow-hidden select-none">
        <Canvas
          camera={{ position: [0, 16, 32], fov: 50, near: 0.1, far: 200 }}
          onPointerDown={(e) => {
            // Click on empty canvas background clears inspector
            if (e.target === e.currentTarget) {
              onClearSelection();
            }
          }}
          gl={{ antialias: true, alpha: false }}
        >
          {/* Lighting */}
          <ambientLight intensity={0.7} />
          <directionalLight position={[15, 25, 20]} intensity={1.0} color="#f8fafc" />
          <directionalLight position={[-15, -10, -15]} intensity={0.4} color="#38bdf8" />
          <pointLight position={[0, 0, 0]} color="#38bdf8" intensity={2.5} distance={35} />

          {/* Interactive Camera Orbit / Zoom / Pan Controls */}
          <OrbitControls
            ref={controlsRef}
            enableDamping
            dampingFactor={0.06}
            rotateSpeed={0.8}
            zoomSpeed={1.0}
            panSpeed={0.8}
            minDistance={6}
            maxDistance={85}
          />

          {/* Cyber SOC Starfield Backdrop */}
          <Stars radius={70} depth={45} count={1400} factor={4} saturation={0} fade speed={1} />

          {/* Reference Grid Plane beneath nodes */}
          <gridHelper args={[80, 40, '#1e293b', '#0f172a']} position={[0, -12, 0]} />

          {/* Network Edges (Connections) */}
          {edges.map((edge) => (
            <FlowEdge3D
              key={edge.id}
              edge={edge}
              isSelected={selectedItem?.edge?.id === edge.id}
              onSelect={onSelectEdge}
            />
          ))}

          {/* Network Nodes (Hosts & External Endpoints) */}
          {nodes.map((node) => (
            <NetworkNode3D
              key={node.id}
              node={node}
              isSelected={selectedItem?.node?.id === node.id}
              onSelect={onSelectNode}
            />
          ))}
        </Canvas>
      </div>
    );
  }
);

ThreatCanvas3D.displayName = 'ThreatCanvas3D';
