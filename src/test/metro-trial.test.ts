import { afterEach, expect, it, vi } from 'vitest';
import { metroArm } from '@/components/buyer/metroTrial';

afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); vi.resetModules(); });
it.each([[0,'A'],[0.3333,'A'],[1/3,'B'],[0.6666,'B'],[2/3,'C'],[0.9999,'C']] as const)('allocates draw %s into equal thirds', async (draw, arm) => {
  const trial = await import('@/components/buyer/metroTrial');
  vi.spyOn(Math,'random').mockReturnValue(draw);
  expect(trial.metroArm(null)).toEqual({arm, measured:true});
});
it('preserves assignment across visits and excludes forced layouts',async()=>{
  localStorage.setItem('tcb:metro-layout:v1','B');
  expect(metroArm('C')).toEqual({arm:'C',measured:false});
  expect(metroArm(null)).toEqual({arm:'B',measured:true});
});
