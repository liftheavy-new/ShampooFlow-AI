import { useEffect, useRef, useState } from 'react';

interface SensorReading {
  metric: string;
  unit: string;
  value: number;
  min: number;
  max: number;
}

interface LiveSensorState {
  sensors: SensorReading[];
  status: 'Healthy' | 'Warning' | 'Critical';
  fluctuating: boolean;
}

/**
 * Simulates live IoT sensor readings by fluctuating base values within
 * a small noise band around the stored baseline. Recomputes on an interval
 * to give a "live telemetry" feel.
 */
export function useLiveSensors(baseSensors: SensorReading[], intervalMs = 2500): LiveSensorState {
  const [sensors, setSensors] = useState<SensorReading[]>(baseSensors);
  const [fluctuating, setFluctuating] = useState(false);
  const baseRef = useRef(baseSensors);

  useEffect(() => {
    baseRef.current = baseSensors;
    setSensors(baseSensors);
  }, [baseSensors]);

  useEffect(() => {
    const tick = () => {
      setSensors((prev) =>
        baseRef.current.map((s) => {
          // fluctuate within +/- 3% of the max threshold range, clamped to a realistic band
          const range = s.max - s.min;
          const noise = (Math.random() - 0.5) * range * 0.06;
          const next = Math.max(0, s.value + noise);
          return { ...s, value: Number(next.toFixed(2)) };
        })
      );
      setFluctuating(true);
      setTimeout(() => setFluctuating(false), 400);
    };
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  const status: LiveSensorState['status'] = (() => {
    let worst: LiveSensorState['status'] = 'Healthy';
    for (const s of sensors) {
      const ratio = s.value / s.max;
      if (s.max > 0 && ratio >= 1) return 'Critical';
      if (s.max > 0 && ratio >= 0.9) worst = 'Warning';
    }
    return worst;
  })();

  return { sensors, status, fluctuating };
}

export function computeStatus(value: number, max: number): 'normal' | 'warning' | 'critical' {
  if (max <= 0) return 'normal';
  const ratio = value / max;
  if (ratio >= 1) return 'critical';
  if (ratio >= 0.9) return 'warning';
  return 'normal';
}
