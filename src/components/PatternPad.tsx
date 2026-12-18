import { useRef, useState, useCallback, type PointerEvent } from 'react';

interface PatternPadProps {
  size?: 3 | 4;
  invisibleTrail?: boolean;
  disabled?: boolean;
  error?: boolean;
  primaryColor: string;
  errorColor: string;
  dotBaseColor: string;
  onComplete: (nodes: number[]) => void;
}

export function PatternPad({
  size = 3,
  invisibleTrail = false,
  disabled = false,
  error = false,
  primaryColor,
  errorColor,
  dotBaseColor,
  onComplete,
}: PatternPadProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const viewBoxSize = 264;
  const padding = 40;
  const step = (viewBoxSize - padding * 2) / (size - 1);

  const coords = useCallback(
    (index: number) => {
      const row = Math.floor(index / size);
      const col = index % size;
      return {
        x: padding + col * step,
        y: padding + row * step,
      };
    },
    [size, step]
  );

  const getLocalPoint = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * viewBoxSize,
      y: ((e.clientY - rect.top) / rect.height) * viewBoxSize,
    };
  };

  const hitTestNode = (pt: { x: number; y: number }, current: number[]): number | null => {
    const radius = size === 3 ? 28 : 22;
    const total = size * size;
    for (let i = 0; i < total; i++) {
      if (current.includes(i)) continue;
      const c = coords(i);
      const dist = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (dist <= radius) return i;
    }
    return null;
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLocalPoint(e);
    if (!pt) return;
    const hit = hitTestNode(pt, []);
    setDragging(true);
    setPointerPos(pt);
    setSelected(hit !== null ? [hit] : []);
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging || disabled) return;
    const pt = getLocalPoint(e);
    if (!pt) return;
    setPointerPos(pt);
    setSelected((prev) => {
      const hit = hitTestNode(pt, prev);
      if (hit === null) return prev;
      return [...prev, hit];
    });
  };

  const finishDrag = () => {
    if (!dragging) return;
    setDragging(false);
    setPointerPos(null);
    if (selected.length >= 4) {
      onComplete(selected);
    }
    window.setTimeout(() => setSelected([]), 260);
  };

  const activeColor = error ? errorColor : primaryColor;
  const totalNodes = size * size;

  return (
    <div className="flex flex-col items-center select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        className={`h-[264px] w-[264px] touch-none ${disabled ? 'opacity-40' : 'cursor-pointer'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        role="application"
        aria-label="Pattern unlock grid"
      >
        {/* Connecting trail */}
        {!invisibleTrail &&
          selected.length > 0 &&
          selected.map((nodeIdx, i) => {
            const from = coords(nodeIdx);
            const nextIdx = selected[i + 1];
            if (nextIdx === undefined) return null;
            const to = coords(nextIdx);
            return (
              <line
                key={`${nodeIdx}-${nextIdx}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={activeColor}
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity={0.78}
              />
            );
          })}

        {!invisibleTrail && dragging && selected.length > 0 && pointerPos && (
          <line
            x1={coords(selected[selected.length - 1]).x}
            y1={coords(selected[selected.length - 1]).y}
            x2={pointerPos.x}
            y2={pointerPos.y}
            stroke={activeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity={0.45}
          />
        )}

        {/* Grid nodes */}
        {Array.from({ length: totalNodes }).map((_, idx) => {
          const { x, y } = coords(idx);
          const isActive = !invisibleTrail && selected.includes(idx);
          return (
            <g key={idx}>
              {isActive && (
                <circle cx={x} cy={y} r={22} fill={activeColor} opacity={0.14} />
              )}
              <circle
                cx={x}
                cy={y}
                r={isActive ? 8.5 : 6}
                fill={isActive ? activeColor : dotBaseColor}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
