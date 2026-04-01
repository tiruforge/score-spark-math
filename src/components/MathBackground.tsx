import { useMemo } from "react";

const MATH_SYMBOLS = [
  "π", "∑", "∞", "√", "÷", "×", "±", "≠", "≈", "∫",
  "%", "Δ", "θ", "α", "β", "∂", "ƒ", "≤", "≥", "∝",
  "+", "−", "=", "²", "³", "⁴",
];

interface FloatingSymbol {
  symbol: string;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  rotation: number;
}

export default function MathBackground() {
  const symbols = useMemo<FloatingSymbol[]>(() => {
    return Array.from({ length: 30 }, (_, i) => ({
      symbol: MATH_SYMBOLS[i % MATH_SYMBOLS.length],
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 14 + Math.random() * 28,
      duration: 15 + Math.random() * 25,
      delay: -(Math.random() * 20),
      opacity: 0.04 + Math.random() * 0.08,
      rotation: Math.random() * 360,
    }));
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />

      {symbols.map((s, i) => (
        <span
          key={i}
          className="absolute font-display select-none text-primary/20"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            fontSize: `${s.size}px`,
            opacity: s.opacity,
            transform: `rotate(${s.rotation}deg)`,
            animation: `math-float-${i % 4} ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        >
          {s.symbol}
        </span>
      ))}
    </div>
  );
}
