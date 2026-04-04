import { useRef, useMemo, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Text, Float } from "@react-three/drei";
import * as THREE from "three";

const MATH_SYMBOLS = [
  "π", "∑", "∞", "√", "÷", "×", "±", "≠", "≈", "∫",
  "%", "Δ", "θ", "α", "β", "+", "−", "=", "²", "³",
];

function FloatingSymbol({ symbol, position, speed, rotSpeed, color }: {
  symbol: string;
  position: [number, number, number];
  speed: number;
  rotSpeed: number;
  color: string;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const offset = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.position.y = position[1] + Math.sin(t * speed + offset) * 0.8;
    ref.current.position.x = position[0] + Math.sin(t * speed * 0.5 + offset) * 0.3;
    ref.current.rotation.z = Math.sin(t * rotSpeed + offset) * 0.5;
    ref.current.rotation.y = t * rotSpeed * 0.3;
  });

  return (
    <mesh ref={ref} position={position}>
      <Text
        fontSize={0.5 + Math.random() * 0.4}
        color={color}
        anchorX="center"
        anchorY="middle"
        fillOpacity={0.15 + Math.random() * 0.15}
        font={undefined}
      >
        {symbol}
      </Text>
    </mesh>
  );
}

function OrbitingRing({ radius, symbolCount, speed, yOffset, reverse }: {
  radius: number;
  symbolCount: number;
  speed: number;
  yOffset: number;
  reverse: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = clock.getElapsedTime() * speed * (reverse ? -1 : 1);
    groupRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.2) * 0.1;
  });

  const items = useMemo(() => {
    return Array.from({ length: symbolCount }, (_, i) => {
      const angle = (i / symbolCount) * Math.PI * 2;
      return {
        symbol: MATH_SYMBOLS[i % MATH_SYMBOLS.length],
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
      };
    });
  }, [radius, symbolCount]);

  return (
    <group ref={groupRef} position={[0, yOffset, 0]}>
      {/* Wireframe ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.01, 8, 64]} />
        <meshBasicMaterial color="hsl(260, 70%, 60%)" transparent opacity={0.08} />
      </mesh>
      {items.map((item, i) => (
        <mesh key={i} position={[item.x, 0, item.z]}>
          <Text
            fontSize={0.35}
            color="hsl(260, 70%, 70%)"
            anchorX="center"
            anchorY="middle"
            fillOpacity={0.2}
            font={undefined}
          >
            {item.symbol}
          </Text>
        </mesh>
      ))}
    </group>
  );
}

function SpinningPolyhedron() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.x = clock.getElapsedTime() * 0.15;
    ref.current.rotation.y = clock.getElapsedTime() * 0.2;
    ref.current.position.y = Math.sin(clock.getElapsedTime() * 0.3) * 0.3;
  });

  return (
    <mesh ref={ref} position={[0, 0, -2]}>
      <icosahedronGeometry args={[1.8, 0]} />
      <meshBasicMaterial
        color="hsl(260, 70%, 60%)"
        wireframe
        transparent
        opacity={0.07}
      />
    </mesh>
  );
}

function FloatingCube({ position, size, speed }: {
  position: [number, number, number];
  size: number;
  speed: number;
}) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.x = clock.getElapsedTime() * speed;
    ref.current.rotation.y = clock.getElapsedTime() * speed * 0.7;
    ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * speed * 0.5) * 0.5;
  });

  return (
    <mesh ref={ref} position={position}>
      <boxGeometry args={[size, size, size]} />
      <meshBasicMaterial
        color="hsl(280, 60%, 55%)"
        wireframe
        transparent
        opacity={0.1}
      />
    </mesh>
  );
}

function ParticleField() {
  const count = 80;
  const ref = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;
    }
    return pos;
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.getElapsedTime() * 0.02;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.04}
        color="hsl(260, 80%, 75%)"
        transparent
        opacity={0.3}
        sizeAttenuation
      />
    </points>
  );
}

function Scene() {
  const symbols = useMemo(() => {
    return Array.from({ length: 25 }, (_, i) => ({
      symbol: MATH_SYMBOLS[i % MATH_SYMBOLS.length],
      position: [
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 6 - 2,
      ] as [number, number, number],
      speed: 0.2 + Math.random() * 0.5,
      rotSpeed: 0.3 + Math.random() * 0.6,
      color: `hsl(${250 + Math.random() * 40}, ${50 + Math.random() * 30}%, ${55 + Math.random() * 20}%)`,
    }));
  }, []);

  return (
    <>
      <ambientLight intensity={0.5} />

      {/* Central spinning icosahedron */}
      <SpinningPolyhedron />

      {/* Orbiting rings */}
      <OrbitingRing radius={3} symbolCount={8} speed={0.15} yOffset={0} reverse={false} />
      <OrbitingRing radius={4.5} symbolCount={10} speed={0.1} yOffset={0.5} reverse={true} />
      <OrbitingRing radius={6} symbolCount={12} speed={0.07} yOffset={-0.3} reverse={false} />

      {/* Floating wireframe cubes */}
      <FloatingCube position={[-5, 2, -3]} size={0.8} speed={0.3} />
      <FloatingCube position={[5.5, -1.5, -4]} size={0.6} speed={0.4} />
      <FloatingCube position={[3, 3, -2]} size={0.5} speed={0.25} />
      <FloatingCube position={[-4, -3, -3]} size={0.7} speed={0.35} />

      {/* Floating math symbols */}
      {symbols.map((s, i) => (
        <FloatingSymbol key={i} {...s} />
      ))}

      {/* Particle dust */}
      <ParticleField />
    </>
  );
}

export default function MathBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 60 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent", pointerEvents: "none" }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}
