import React, { useMemo } from 'react';
import { computeEqCurveDb } from '../lib/audio';
import type { MasteringParams } from '../types';

interface EqCurveProps {
  params: MasteringParams;
}

const WIDTH = 328;
const HEIGHT = 112;
const PAD_X = 28;
const PAD_Y = 16;
const PLOT_W = WIDTH - PAD_X - 8;
const PLOT_H = HEIGHT - PAD_Y - 18;

const MIN_LOG = Math.log10(25);
const MAX_LOG = Math.log10(18000);

function freqToX(freq: number): number {
  const t = (Math.log10(freq) - MIN_LOG) / (MAX_LOG - MIN_LOG);
  return PAD_X + t * PLOT_W;
}

function dbToY(db: number): number {
  const t = (12 - db) / 24;
  return PAD_Y + t * PLOT_H;
}

const GRID_FREQS = [
  { f: 50, label: '50' },
  { f: 140, label: '140' },
  { f: 500, label: '500' },
  { f: 1800, label: '1.8k' },
  { f: 6500, label: '6.5k' },
  { f: 16000, label: '16k' },
];

export const EqCurve: React.FC<EqCurveProps> = ({ params }) => {
  const { linePath, areaPath, nodes } = useMemo(() => {
    const steps = 64;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const logF = MIN_LOG + (i / steps) * (MAX_LOG - MIN_LOG);
      const freq = Math.pow(10, logF);
      const db = computeEqCurveDb(freq, params);
      pts.push([freqToX(freq), dbToY(db)]);
    }

    const line = pts
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(' ');
    const baseY = dbToY(0).toFixed(1);
    const area = `${line} L ${pts[pts.length - 1][0].toFixed(1)} ${baseY} L ${pts[0][0].toFixed(1)} ${baseY} Z`;

    const controlPoints = [
      { freq: 140, db: params.lowGain },
      { freq: 1800, db: params.midGain },
      { freq: 6500, db: params.highGain },
    ].map((p) => ({
      x: freqToX(p.freq),
      y: dbToY(computeEqCurveDb(p.freq, params)),
      db: p.db,
    }));

    return { linePath: line, areaPath: area, nodes: controlPoints };
  }, [params]);

  const zeroY = dbToY(0);

  return (
    <div className="w-full rounded-sm border border-white/10 bg-[#080808] p-2">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-[112px] w-full overflow-visible"
        role="img"
        aria-label="Кривая частотной характеристики эквалайзера"
      >
        {/* Horizontal dB grid */}
        {[-12, -6, 0, 6, 12].map((db) => {
          const y = dbToY(db);
          return (
            <g key={db}>
              <line
                x1={PAD_X}
                x2={WIDTH - 8}
                y1={y}
                y2={y}
                stroke={db === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)'}
                strokeWidth="1"
                strokeDasharray={db === 0 ? undefined : '2 3'}
              />
              {db % 12 === 0 || db === 0 ? (
                <text
                  x={PAD_X - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#71717A] font-mono text-[8px] tabular-nums"
                >
                  {db > 0 ? `+${db}` : db}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* Vertical frequency grid */}
        {GRID_FREQS.map(({ f, label }) => {
          const x = freqToX(f);
          return (
            <g key={f}>
              <line
                x1={x}
                x2={x}
                y1={PAD_Y}
                y2={HEIGHT - 18}
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="1"
              />
              <text
                x={x}
                y={HEIGHT - 5}
                textAnchor="middle"
                className="fill-[#71717A] font-mono text-[8px] tabular-nums"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Fill area relative to 0 dB */}
        <path d={areaPath} fill="rgba(255,255,255,0.08)" />

        {/* Baseline marker */}
        <line x1={PAD_X} x2={WIDTH - 8} y1={zeroY} y2={zeroY} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />

        {/* Curve stroke */}
        <path
          d={linePath}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Control band points */}
        {nodes.map((node, i) => (
          <g key={i}>
            <circle cx={node.x} cy={node.y} r="4.5" fill="#080808" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx={node.x} cy={node.y} r="1.5" fill="#FFFFFF" />
          </g>
        ))}
      </svg>
    </div>
  );
};
