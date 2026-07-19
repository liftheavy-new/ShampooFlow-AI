import { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';

export interface MapRoute {
  id: string;
  code: string;
  origin: string;
  destination: string;
  originCoords: [number, number]; // [lat, lon]
  destCoord: [number, number];
  distance_km: number;
  co2_kg: number;
  mode: string;
  status: string;
}

interface LogisticsMapProps {
  routes: MapRoute[];
  className?: string;
}

// Equirectangular projection: lat/lon → SVG x/y on a 1000x460 viewBox
function project(lat: number, lon: number): [number, number] {
  const x = (lon + 180) * (1000 / 360);
  const y = (75 - lat) * (460 / 150);
  return [x, y];
}

// Quadratic bezier control point for arc — offset perpendicular to the line
function arcControl(x1: number, y1: number, x2: number, y2: number): [number, number] {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const offset = Math.min(dist * 0.25, 80);
  // perpendicular direction, biased upward (negative y)
  const nx = -dy / (dist || 1);
  const ny = dx / (dist || 1);
  return [mx + nx * offset, my + ny * offset - Math.abs(offset * 0.3)];
}

const modeColor: Record<string, string> = {
  Road: 'hsl(217,91%,48%)',
  Sea: 'hsl(199,89%,48%)',
  Air: 'hsl(38,92%,50%)',
};

// Simplified continent paths (equirectangular, 1000x460 viewBox)
const continents = [
  // North America
  'M120,70 L180,55 L230,60 L270,80 L285,120 L265,160 L240,175 L200,185 L165,170 L140,140 L115,110 Z',
  // South America
  'M310,240 L360,245 L385,280 L375,340 L350,390 L325,385 L305,340 L295,285 Z',
  // Europe
  'M460,75 L540,72 L555,95 L545,120 L510,130 L475,115 L458,95 Z',
  // Africa
  'M475,140 L555,138 L580,200 L565,270 L530,330 L500,335 L475,280 L465,200 Z',
  // Asia
  'M545,60 L700,55 L820,65 L870,90 L855,140 L780,170 L700,165 L620,145 L560,115 L545,85 Z',
  // Southeast Asia / Indonesia
  'M740,180 L800,175 L830,195 L810,210 L760,205 Z',
  // Australia
  'M790,290 L860,285 L875,320 L855,345 L800,345 L785,315 Z',
  // Greenland
  'M330,40 L370,38 L380,65 L355,75 L330,65 Z',
  // UK / Ireland
  'M448,80 L465,78 L468,95 L450,98 L445,88 Z',
  // Japan
  'M845,110 L860,108 L865,130 L850,132 L842,120 Z',
  // Madagascar
  'M595,265 L608,263 L612,295 L600,298 L593,280 Z',
  // New Zealand
  'M905,330 L920,328 L925,355 L910,358 Z',
];

export function LogisticsMap({ routes, className }: LogisticsMapProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const projected = useMemo(
    () =>
      routes.map((r) => {
        const [ox, oy] = project(r.originCoords[0], r.originCoords[1]);
        const [dx, dy] = project(r.destCoord[0], r.destCoord[1]);
        const [cx, cy] = arcControl(ox, oy, dx, dy);
        return { ...r, ox, oy, dx, dy, cx, cy };
      }),
    [routes]
  );

  const cityCoords = useMemo(() => {
    const cities = new Map<string, [number, number]>();
    routes.forEach((r) => {
      cities.set(r.origin, project(r.originCoords[0], r.originCoords[1]));
      cities.set(r.destination, project(r.destCoord[0], r.destCoord[1]));
    });
    return cities;
  }, [routes]);

  return (
    <div className={cn('relative w-full h-full overflow-hidden rounded-lg', className)}>
      <svg viewBox="0 0 1000 460" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        {/* Ocean background */}
        <defs>
          <radialGradient id="oceanGrad" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="hsl(199,89%,96%)" />
            <stop offset="100%" stopColor="hsl(210,40%,94%)" />
          </radialGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="1000" height="460" fill="url(#oceanGrad)" />

        {/* Graticule lines */}
        <g stroke="hsl(210,30%,85%)" strokeWidth="0.5" opacity="0.5">
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`v${i}`} x1={i * 125} y1="0" x2={i * 125} y2="460" />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 115} x2="1000" y2={i * 115} />
          ))}
        </g>

        {/* Continents */}
        <g fill="hsl(210,25%,88%)" stroke="hsl(210,20%,80%)" strokeWidth="0.8" opacity="0.85">
          {continents.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>

        {/* Route arcs */}
        <g>
          {projected.map((r) => {
            const color = modeColor[r.mode] ?? 'hsl(280,65%,55%)';
            const isHovered = hovered === r.id;
            const path = `M ${r.ox} ${r.oy} Q ${r.cx} ${r.cy} ${r.dx} ${r.dy}`;
            return (
              <g key={r.id}>
                <path
                  d={path}
                  fill="none"
                  stroke={color}
                  strokeWidth={isHovered ? 3 : 1.8}
                  strokeOpacity={isHovered ? 1 : 0.65}
                  strokeDasharray={r.status === 'Pending' ? '6 4' : 'none'}
                  filter={isHovered ? 'url(#glow)' : undefined}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHovered(r.id)}
                  onMouseLeave={() => setHovered(null)}
                />
                {/* Origin dot */}
                <circle cx={r.ox} cy={r.oy} r={isHovered ? 5 : 3.5} fill={color} stroke="white" strokeWidth="1.2" className="cursor-pointer transition-all" onMouseEnter={() => setHovered(r.id)} onMouseLeave={() => setHovered(null)} />
                {/* Destination dot */}
                <circle cx={r.dx} cy={r.dy} r={isHovered ? 5 : 3.5} fill="white" stroke={color} strokeWidth="2" className="cursor-pointer transition-all" onMouseEnter={() => setHovered(r.id)} onMouseLeave={() => setHovered(null)} />
              </g>
            );
          })}
        </g>

        {/* City labels for hovered route */}
        {hovered && projected.map((r) => {
          if (r.id !== hovered) return null;
          return (
            <g key={`label-${r.id}`}>
              <text x={r.ox} y={r.oy - 8} textAnchor="middle" className="fill-foreground" style={{ fontSize: 10, fontWeight: 600 }}>{r.origin}</text>
              <text x={r.dx} y={r.dy - 8} textAnchor="middle" className="fill-foreground" style={{ fontSize: 10, fontWeight: 600 }}>{r.destination}</text>
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 flex items-center gap-3 bg-card/90 backdrop-blur-sm rounded-lg border border-border/60 px-3 py-2 text-xs">
        {Object.entries(modeColor).map(([mode, color]) => (
          <span key={mode} className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full" style={{ background: color }} />
            {mode}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-muted-foreground" />
          Pending
        </span>
      </div>

      {/* Hover tooltip */}
      {hovered && projected.map((r) => {
        if (r.id !== hovered) return null;
        return (
          <div key={`tip-${r.id}`} className="absolute top-3 right-3 bg-card/95 backdrop-blur-sm rounded-lg border border-border/60 px-3 py-2 text-xs shadow-md min-w-48">
            <div className="font-semibold text-foreground mb-1">{r.code}</div>
            <div className="text-muted-foreground">{r.origin} → {r.destination}</div>
            <div className="flex justify-between mt-1.5">
              <span className="text-muted-foreground">Distance</span>
              <span className="font-medium tabular-nums">{Math.round(r.distance_km).toLocaleString()} km</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">CO₂</span>
              <span className="font-medium tabular-nums">{Math.round(r.co2_kg).toLocaleString()} kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mode</span>
              <span className="font-medium">{r.mode}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
