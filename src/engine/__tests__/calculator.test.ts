import { describe, expect, it } from 'vitest';
import { evaluateWorksheet } from '../calculator';

describe('evaluateWorksheet', () => {
  it('evaluates sequential variable chains with unit conversions', () => {
    const res = evaluateWorksheet(
      [
        'A_sec = pi * D_sh^2 / 4 to in^2',
        'sigma_ax = F_load / A_sec to ksi',
      ],
      { D_sh: '2 in', F_load: '12566.4 lbf' }
    );

    expect(res.lines[0].status).toBe('ok');
    expect(res.namedResults.A_sec.numericValue).toBeCloseTo(Math.PI, 3);
    expect(res.lines[1].status).toBe('ok');
    expect(res.namedResults.sigma_ax.numericValue).toBeCloseTo(4.0, 2);
    expect(res.lines[1].unit).toBe('ksi');
  });

  it('evaluates shaft power torque from hp and rpm directly', () => {
    const res = evaluateWorksheet(['T_sh = P_hp / N_rpm to lbf * in'], {
      P_hp: '25 hp',
      N_rpm: '1750 rpm',
    });
    expect(res.lines[0].status).toBe('ok');
    expect(res.namedResults.T_sh.numericValue).toBeCloseTo((63025 * 25) / 1750, 0);
  });

  it('catches dimensional mismatch and reports structured diagnostic', () => {
    const res = evaluateWorksheet(['bad = 100 psi + 5 ft']);
    expect(res.lines[0].status).toBe('error');
    expect(res.lines[0].diagnostic?.code).toBe('UNIT_MISMATCH');
  });

  it('emits lbm/lbf hint when mixing mass and force improperly', () => {
    const res = evaluateWorksheet(['bad = 10 lbm + 5 lbf']);
    expect(res.lines[0].status).toBe('error');
    expect(res.lines[0].diagnostic?.code).toBe('LBM_LBF_HINT');
  });

  it('flags reserved unit symbols used as variable names', () => {
    const res = evaluateWorksheet(['m = 10']);
    expect(res.lines[0].status).toBe('error');
    expect(res.lines[0].diagnostic?.code).toBe('RESERVED_VAR');
  });

  it('handles comments, blank lines, and undefined variable suggestions', () => {
    const res = evaluateWorksheet(['# calculate stress', '', 'sigma = F_missing / 4 in^2']);
    expect(res.lines[0].status).toBe('comment');
    expect(res.lines[1].status).toBe('empty');
    expect(res.lines[2].status).toBe('error');
    expect(res.lines[2].diagnostic?.code).toBe('UNDEFINED_VAR');
  });

  it('prevents target unit shadowing and supports engineering glyphs', () => {
    const res = evaluateWorksheet(['sigma_th = 29000 ksi × 6.5e-6 / ΔF × 40 ΔF to ksi']);
    expect(res.lines[0].status).toBe('ok');
    expect(res.namedResults.sigma_th.numericValue).toBeCloseTo(7.54, 2);
  });
});
