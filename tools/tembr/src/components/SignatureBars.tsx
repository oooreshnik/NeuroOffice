import React from 'react';

interface SignatureBarsProps {
  bars: number[];
  height?: number;
  className?: string;
}

export const SignatureBars: React.FC<SignatureBarsProps> = ({
  bars,
  height = 24,
  className = '',
}) => {
  const gap = 3;
  const barWidth = 3;
  const totalWidth = bars.length * barWidth + (bars.length - 1) * gap;

  return (
    <svg
      width={totalWidth}
      height={height}
      viewBox={`0 0 ${totalWidth} ${height}`}
      className={className}
      aria-hidden="true"
    >
      {bars.map((v, idx) => {
        const clamped = Math.max(0.18, Math.min(1, v));
        const h = Math.round(clamped * height);
        const y = Math.round((height - h) / 2);
        return (
          <rect
            key={idx}
            x={idx * (barWidth + gap)}
            y={y}
            width={barWidth}
            height={h}
            rx={1}
            fill={clamped > 0.72 ? '#FFFFFF' : 'rgba(255,255,255,0.48)'}
          />
        );
      })}
    </svg>
  );
};
