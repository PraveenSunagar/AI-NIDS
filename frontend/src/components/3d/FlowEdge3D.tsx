import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { ThreatEdge3D } from '../../hooks/useThreatGraph3D';

interface FlowEdge3DProps {
  edge: ThreatEdge3D;
  isSelected: boolean;
  onSelect: (edge: ThreatEdge3D) => void;
}

const COLOR_MAP = {
  host: '#38bdf8',
  normal: '#10b981',
  suspicious: '#f59e0b',
  attack: '#ef4444',
};

export const FlowEdge3D: React.FC<FlowEdge3DProps> = ({ edge, isSelected, onSelect }) => {
  const particleRef = useRef<THREE.Mesh>(null);
  const color = COLOR_MAP[edge.type];
  const isAttack = edge.type === 'attack';

  const p1 = new THREE.Vector3(...edge.source);
  const p2 = new THREE.Vector3(...edge.target);

  // Animate moving packet dot along the link
  useFrame((state) => {
    if (particleRef.current) {
      const speed = isAttack ? 1.4 : 0.8;
      const progress = (state.clock.elapsedTime * speed) % 1.0;
      particleRef.current.position.lerpVectors(p1, p2, progress);
    }
  });

  return (
    <group>
      {/* 3D Connecting Line */}
      <Line
        points={[edge.source, edge.target]}
        color={color}
        lineWidth={isAttack ? 2.2 : isSelected ? 2.5 : 1.2}
        transparent
        opacity={isAttack ? 0.85 : isSelected ? 0.9 : 0.35}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(edge);
        }}
      />

      {/* Moving Packet Flow Indicator */}
      <mesh ref={particleRef}>
        <sphereGeometry args={[isAttack ? 0.28 : 0.18, 12, 12]} />
        <meshBasicMaterial color={isAttack ? '#f87171' : color} />
      </mesh>
    </group>
  );
};
