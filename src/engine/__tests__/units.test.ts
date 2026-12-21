import { describe, expect, it } from 'vitest';
import { CONSTANT_SCOPE, convertUnit, getDimensionLabel, mechMath } from '../units';

describe('mechanical units registry', () => {
  it('converts pressure & stress units accurately', () => {
    expect(convertUnit(1, 'ksi', 'psi')).toBeCloseTo(1000, 4);
    expect(convertUnit(100, 'psi', 'kPa')).toBeCloseTo(689.4757, 2);
    expect(convertUnit(1, 'inH2O', 'Pa')).toBeCloseTo(249.0889, 2);
    expect(convertUnit(1, 'psf', 'psi')).toBeCloseTo(1 / 144, 5);
    expect(convertUnit(1, 'atm', 'psi')).toBeCloseTo(14.6959, 2);
  });

  it('converts HVAC flow, energy, and power units', () => {
    expect(convertUnit(1, 'ton_ref', 'Btu_hr')).toBeCloseTo(12000, 2);
    expect(convertUnit(1, 'ton_ref', 'kW')).toBeCloseTo(3.51685, 3);
    expect(convertUnit(10, 'MBH', 'Btu_hr')).toBeCloseTo(10000, 2);
    expect(convertUnit(1, 'hp', 'W')).toBeCloseTo(745.7, 0);
    expect(convertUnit(448.831, 'gpm', 'cfs')).toBeCloseTo(1, 2);
    expect(convertUnit(60, 'cfm', 'cfs')).toBeCloseTo(1, 4);
  });

  it('distinguishes non-affine temperature differences (dF/dC) from affine degF/degC', () => {
    expect(convertUnit(18, 'dF', 'dC')).toBeCloseTo(10, 4);
    expect(convertUnit(32, 'degF', 'degC')).toBeCloseTo(0, 4);
    expect(convertUnit(212, 'degF', 'degC')).toBeCloseTo(100, 4);
    // Thermal stress check using dF
    const result = mechMath.evaluate('29000 ksi * (6.5e-6 / dF) * (50 dF)').toNumber('ksi');
    expect(result).toBeCloseTo(9.425, 3);
  });

  it('handles lbm vs lbf with g_c cleanly', () => {
    const force = mechMath.evaluate('(100 lbm * 32.174 ft/s^2) / g_c', CONSTANT_SCOPE).toNumber('lbf');
    expect(force).toBeCloseTo(100, 2);
  });

  it('classifies common mechanical dimensions', () => {
    expect(getDimensionLabel(mechMath.unit('100 psi'))).toBe('Stress / Pressure');
    expect(getDimensionLabel(mechMath.unit('15 hp'))).toBe('Power / Heat Rate');
    expect(getDimensionLabel(mechMath.unit('500 cfm'))).toBe('Volumetric Flow');
    expect(getDimensionLabel(mechMath.unit('120 lbf*in'))).toBe('Energy / Work / Torque');
  });
});
