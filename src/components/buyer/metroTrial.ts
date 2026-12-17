export type Arm = 'A' | 'B' | 'C';
export type MetroTrial = { arm: Arm; metro: string; measured: boolean };
const key = 'tcb:metro-layout:v1';
let fallback: Arm | undefined;

function valid(value: string | null): value is Arm {
  return value === 'A' || value === 'B' || value === 'C';
}

// One independent draw across the four metros, unrelated to the /buy experiment.
export function metroArm(preview: string | null): Pick<MetroTrial, 'arm' | 'measured'> {
  if (valid(preview)) return { arm: preview, measured: false };
  if (typeof window === 'undefined') return { arm: 'A', measured: false };
  const draw = (): Arm => (['A', 'B', 'C'] as const)[Math.floor(Math.random() * 3)]!;
  try {
    const saved = localStorage.getItem(key);
    if (valid(saved)) return { arm: saved, measured: true };
    fallback ??= draw();
    localStorage.setItem(key, fallback);
  } catch {
    fallback ??= draw();
  }
  return { arm: fallback, measured: true };
}
