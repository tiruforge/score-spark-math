import { useMemo } from "react";

const MATH_SYMBOLS = [
  "π", "∑", "∞", "√", "÷", "×", "±", "≠", "≈", "∫",
  "%", "Δ", "θ", "α", "β", "∂", "ƒ", "≤", "≥", "∝",
  "+", "−", "=", "²", "³", "⁴",
];

interface Particle {
  symbol: string;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  rotation: number;
  animType: number;
  glowing: boolean;
}

interface OrbitRing {
  radius: number;
  duration: number;
  symbolCount: number;
  delay: number;
  reverse: boolean;
}

export default function MathBackground() {
  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: 40 }, (_, i) => ({
      symbol: MATH_SYMBOLS[i % MATH_SYMBOLS.length],
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 12 + Math.random() * 32,
      duration: 12 + Math.random() * 30,
      delay: -(Math.random() * 20),
      opacity: 0.03 + Math.random() * 0.1,
      rotation: Math.random() * 360,
      animType: i % 6,
      glowing: Math.random() > 0.75,
    }));
  }, []);

  const orbitRings = useMemo<OrbitRing[]>(() => [
    { radius: 120, duration: 40, symbolCount: 6, delay: 0, reverse: false },
    { radius: 200, duration: 55, symbolCount: 8, delay: -5, reverse: true },
    { radius: 300, duration: 70, symbolCount: 10, delay: -10, reverse: false },
  ], []);

  const gridDots = useMemo(() => {
    const dots: { x: number; y: number; delay: number }[] = [];
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 8; j++) {
        if (Math.random() > 0.5) {
          dots.push({
            x: (i / 11) * 100,
            y: (j / 7) * 100,
            delay: (i + j) * 0.3,
          });
        }
      }
    }
    return dots;
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      {/* Animated gradient mesh */}
      <div className="absolute inset-0 math-bg-gradient" />

      {/* Subtle grid dots that pulse */}
      {gridDots.map((dot, i) => (
        <div
          key={`dot-${i}`}
          className="absolute rounded-full bg-primary/10 math-dot-pulse"
          style={{
            left: `${dot.x}%`,
            top: `${dot.y}%`,
            width: 3,
            height: 3,
            animationDelay: `${dot.delay}s`,
          }}
        />
      ))}

      {/* Orbit rings with symbols */}
      {orbitRings.map((ring, ri) => (
        <div
          key={`ring-${ri}`}
          className="absolute math-orbit-ring"
          style={{
            width: ring.radius * 2,
            height: ring.radius * 2,
            left: '50%',
            top: '50%',
            marginLeft: -ring.radius,
            marginTop: -ring.radius,
            animation: `math-orbit ${ring.duration}s linear ${ring.delay}s infinite ${ring.reverse ? 'reverse' : 'normal'}`,
          }}
        >
          {Array.from({ length: ring.symbolCount }, (_, si) => {
            const angle = (si / ring.symbolCount) * 360;
            return (
              <span
                key={si}
                className="absolute font-display text-primary/15"
                style={{
                  left: '50%',
                  top: '50%',
                  fontSize: 14 + ri * 4,
                  transform: `rotate(${angle}deg) translateY(-${ring.radius}px) rotate(-${angle}deg)`,
                  animation: `math-counter-rotate ${ring.duration}s linear ${ring.delay}s infinite ${ring.reverse ? 'normal' : 'reverse'}`,
                }}
              >
                {MATH_SYMBOLS[(ri * ring.symbolCount + si) % MATH_SYMBOLS.length]}
              </span>
            );
          })}
        </div>
      ))}

      {/* Floating particles */}
      {particles.map((s, i) => (
        <span
          key={`p-${i}`}
          className={`absolute font-display select-none ${s.glowing ? 'math-glow-symbol' : 'text-primary/20'}`}
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            fontSize: `${s.size}px`,
            opacity: s.opacity,
            transform: `rotate(${s.rotation}deg)`,
            animation: `math-float-${s.animType} ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        >
          {s.symbol}
        </span>
      ))}

      {/* Shooting line accents */}
      <div className="absolute top-[20%] left-0 w-full h-px math-shooting-line" style={{ animationDelay: '0s' }} />
      <div className="absolute top-[55%] left-0 w-full h-px math-shooting-line" style={{ animationDelay: '4s' }} />
      <div className="absolute top-[80%] left-0 w-full h-px math-shooting-line" style={{ animationDelay: '8s' }} />
    </div>
  );
}
