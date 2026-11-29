import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { ThreatNode3D } from '../../hooks/useThreatGraph3D';

interface NetworkNode3DProps {
  node: ThreatNode3D;
  isSelected: boolean;
  onSelect: (node: ThreatNode3D) => void;
}

const COLOR_MAP = {
  host: '#38bdf8',       // Blue: Monitored Server / Network Host
  normal: '#10b981',     // Green: Normal traffic
  suspicious: '#f59e0b', // Orange: Suspicious traffic
  attack: '#ef4444',     // Red: Detected attacks
};

const EMISSIVE_MAP = {
  host: '#0284c7',
  normal: '#059669',
  suspicious: '#d97706',
  attack: '#dc2626',
};

export const NetworkNode3D: React.FC<NetworkNode3DProps> = ({ node, isSelected, onSelect }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const isHost = node.type === 'host';
  const isAttack = node.type === 'attack';
  const color = COLOR_MAP[node.type];
  const emissive = EMISSIVE_MAP[node.type];
  const baseSize = isHost ? 1.5 : isAttack ? 1.0 : 0.75;

  // Pulse animation for attack nodes and central host
  useFrame((state) => {
    if (meshRef.current) {
      if (isAttack) {
        const pulse = 1 + Math.sin(state.clock.elapsedTime * 7) * 0.18;
        meshRef.current.scale.set(baseSize * pulse, baseSize * pulse, baseSize * pulse);
      } else if (isHost) {
        const breathe = 1 + Math.sin(state.clock.elapsedTime * 2.5) * 0.05;
        meshRef.current.scale.set(baseSize * breathe, baseSize * breathe, baseSize * breathe);
      } else {
        const targetScale = hovered || isSelected ? baseSize * 1.3 : baseSize;
        meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
      }
    }

    if (haloRef.current) {
      haloRef.current.rotation.y += 0.015;
      haloRef.current.rotation.x += 0.008;
    }
  });

  return (
    <group position={node.position}>
      {/* Outer Halo ring for host or selected/attack nodes */}
      {(isHost || isAttack || isSelected) && (
        <mesh ref={haloRef}>
          <ringGeometry args={[baseSize * 1.3, baseSize * 1.5, 32]} />
          <meshBasicMaterial
            color={color}
            side={THREE.DoubleSide}
            transparent
            opacity={isAttack ? 0.8 : 0.4}
            wireframe
          />
        </mesh>
      )}

      {/* Main Core Sphere */}
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[1, 24, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={isAttack ? 0.9 : isHost ? 0.6 : hovered || isSelected ? 0.7 : 0.3}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>

      {/* 2D IP Label and threat badge */}
      <Html
        distanceFactor={28}
        position={[0, baseSize + 0.8, 0]}
        center
        className="pointer-events-none select-none"
      >
        <div
          className={`px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap transition-all border backdrop-blur-sm shadow-md ${
            isHost
              ? 'bg-sky-950/80 text-sky-300 border-sky-500/60 font-bold'
              : isAttack
              ? 'bg-rose-950/90 text-rose-300 border-rose-500/70 font-bold animate-pulse'
              : hovered || isSelected
              ? 'bg-slate-900/90 text-slate-100 border-slate-400'
              : 'bg-slate-950/60 text-slate-400 border-slate-800'
          }`}
        >
          {isHost ? `🛡️ ${node.ip} (Server)` : node.ip}
          {isAttack && (
            <span className="ml-1 text-[9px] text-rose-400 font-extrabold uppercase">
              [{node.attackType}]
            </span>
          )}
        </div>
      </Html>
    </group>
  );
};
