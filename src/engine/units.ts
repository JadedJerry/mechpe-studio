import { create, all, type MathJsInstance, type Unit } from 'mathjs';

export const mechMath: MathJsInstance = create(all, {
  number: 'number',
  precision: 14,
});

function registerUnit(
  name: string,
  definition: string | { definition: string; offset?: number; aliases?: string[] },
  aliases?: string[]
): void {
  try {
    if (typeof definition === 'string') {
      mechMath.createUnit(name, { definition, aliases }, { override: true });
    } else {
      mechMath.createUnit(name, definition, { override: true });
    }
  } catch {
    // Some built-in units may reject alias overrides depending on mathjs version; fall back safely
    try {
      if (typeof definition === 'string') {
        mechMath.createUnit(name, definition, { override: true });
      }
    } catch {
      // Keep existing definition if immutable
    }
  }
}

// Register core mechanical & HVAC engineering units cleanly
registerUnit('lbf', { definition: '4.4482216152605 N' });
registerUnit('kip', { definition: '1000 lbf', aliases: ['kips'] });
registerUnit('lbm', { definition: '0.45359237 kg' });
registerUnit('slug', { definition: '14.593902937 kg', aliases: ['slugs'] });

// Pressure & stress
registerUnit('psi', { definition: '1 lbf / in^2' });
registerUnit('ksi', { definition: '1000 psi' });
registerUnit('psf', { definition: '1 lbf / ft^2' });
registerUnit('inH2O', { definition: '249.08891 Pa', aliases: ['inwg'] });
registerUnit('ftH2O', { definition: '2989.06692 Pa' });
registerUnit('inHg', { definition: '3386.389 Pa' });
registerUnit('kPa', { definition: '1000 Pa' });
registerUnit('MPa', { definition: '1e6 Pa' });
registerUnit('GPa', { definition: '1e9 Pa' });

// Volumetric flow & volume
registerUnit('cfm', { definition: '1 ft^3 / min', aliases: ['CFM'] });
registerUnit('cfs', { definition: '1 ft^3 / s', aliases: ['CFS'] });
registerUnit('gpm', { definition: '231 in^3 / min', aliases: ['GPM'] });
registerUnit('cfh', { definition: '1 ft^3 / hr', aliases: ['CFH'] });

// Energy, heat rate, power, & rotation (mathjs forbids underscores in unit names)
registerUnit('Btu', { definition: '1055.05585262 J', aliases: ['BTU', 'btu'] });
registerUnit('Btuhr', { definition: '1 Btu / hr', aliases: ['btuh', 'Btuh', 'btuhr'] });
registerUnit('MBH', { definition: '1000 Btu / hr', aliases: ['mbh'] });
registerUnit('tonref', { definition: '12000 Btu / hr', aliases: ['TR', 'tonsref', 'tonRef'] });
registerUnit('hp', { definition: '550 ft * lbf / s', aliases: ['BHP', 'bhp'] });
// Define rpm as (2*pi)/min without `rad` so P/N yields torque directly in lbf*in / N*m
registerUnit('rpm', { definition: '6.283185307179586 / min', aliases: ['RPM'] });
registerUnit('fpm', { definition: '1 ft / min' });

// Non-affine temperature differences (safe for multiplication in Q = m*c*dT, sigma = E*alpha*dT)
registerUnit('dF', { definition: '0.5555555555555556 K', offset: 0, aliases: ['deltaF'] });
registerUnit('dC', { definition: '1 K', offset: 0, aliases: ['deltaC', 'dK'] });

// Standard mechanical constants injected read-only into every calculation worksheet
export const ENGINEERING_SEED_CONSTANTS: Record<string, string> = {
  g_si: '9.80665 m / s^2',
  g_us: '32.174 ft / s^2',
  g_c: '32.174 (lbm * ft) / (lbf * s^2)',
  R_u: '8.31446 J / (mol * K)',
  R_air_us: '53.35 (ft * lbf) / (lbm * degR)',
  R_air_si: '0.287 kJ / (kg * K)',
  rho_w_us: '62.4 lbm / ft^3',
  rho_w_si: '1000 kg / m^3',
};

// Cache evaluated constant objects once to keep evaluation fast
export const CONSTANT_SCOPE: Record<string, unknown> = Object.fromEntries(
  Object.entries(ENGINEERING_SEED_CONSTANTS).map(([k, v]) => [k, mechMath.evaluate(v)])
);

// Single-letter / short symbols that collide with SI/USCS units if used as variable names
export const RESERVED_UNIT_SYMBOLS = new Set([
  'm', 's', 'g', 'N', 'W', 'J', 'K', 'A', 'V', 'C', 'F', 'H', 'L',
  'in', 'ft', 'mm', 'cm', 'km', 'hr', 'min', 'pa', 'Pa', 'kPa', 'MPa', 'GPa',
  'psi', 'ksi', 'psf', 'hp', 'kW', 'MW', 'Btu', 'BTU', 'cfm', 'gpm', 'cfs', 'rpm',
  'lbf', 'lbm', 'kip', 'dF', 'dC', 'degF', 'degC', 'degR', 'bar', 'atm', 'Hz',
  'to', 'pi', 'e', 'i', 'log', 'ln', 'sin', 'cos', 'tan', 'sqrt', 'abs',
]);

/**
 * Normalizes common human-entered engineering shorthand into mathjs-parseable expressions.
 */
export function normalizeEngineeringExpr(raw: string): string {
  return raw
    .trim()
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replaceAll('–', '-')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .replaceAll('⁴', '^4')
    .replaceAll('π', 'pi')
    .replaceAll('°F', 'degF')
    .replaceAll('°C', 'degC')
    .replaceAll('°R', 'degR')
    .replaceAll('ΔF', 'dF')
    .replaceAll('Δ°F', 'dF')
    .replaceAll('ΔC', 'dC')
    .replaceAll('Δ°C', 'dC')
    .replace(/\bBtu\s*\/\s*hr?\b/gi, 'Btuhr')
    .replace(/\bBTU\s*\/\s*h\b/g, 'Btuhr')
    .replace(/\bBtu_hr\b/gi, 'Btuhr')
    .replace(/\bton_ref\b/gi, 'tonref')
    .replace(/\btons_ref\b/gi, 'tonref')
    .replace(/\bin\.?\s*w\.?g\.?\b/gi, 'inH2O')
    .replace(/\bin_wg\b/gi, 'inH2O')
    .replace(/\bft_h2o\b/gi, 'ftH2O')
    .replace(/\blbf\s*[·.]\s*in\b/gi, 'lbf*in')
    .replace(/\blbf\s*[·.]\s*ft\b/gi, 'lbf*ft')
    .replace(/\bN\s*[·.]\s*m\b/g, 'N*m')
    .replace(/\bkN\s*[·.]\s*m\b/g, 'kN*m')
    .replace(/\bln\(/g, 'log(');
}

export function normalizeUnitString(rawUnit: string): string {
  return normalizeEngineeringExpr(rawUnit)
    .replace(/^in\s*H2O$/i, 'inH2O')
    .replace(/^ft\s*H2O$/i, 'ftH2O');
}

export function parseUnitSafe(unitStr: string): Unit | null {
  const cleaned = normalizeUnitString(unitStr);
  if (!cleaned) return null;
  try {
    return mechMath.unit(cleaned);
  } catch {
    return null;
  }
}

export function convertUnit(value: number, fromUnit: string, toUnit: string): number {
  const from = normalizeUnitString(fromUnit);
  const to = normalizeUnitString(toUnit);
  if (!from && !to) return value;
  const qty = mechMath.unit(value, from);
  return qty.toNumber(to);
}

export function formatEngineeringNumber(val: number): string {
  if (!Number.isFinite(val)) return 'NaN';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e6 || abs < 1e-3) {
    return val.toExponential(4).replace(/\.?0+e/, 'e');
  }
  if (abs >= 1000) {
    return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  if (abs >= 10) {
    return Number(val.toPrecision(4)).toString();
  }
  return Number(val.toPrecision(4)).toString();
}

// Dimension signature lookup using mathjs base SI vector [m, kg, s, A, K, mol, cd, rad, bit]
const KNOWN_DIMENSIONS: Array<{ label: string; sampleUnit: string }> = [
  { label: 'Dimensionless', sampleUnit: '1' },
  { label: 'Length / Head', sampleUnit: 'm' },
  { label: 'Area', sampleUnit: 'm^2' },
  { label: 'Volume', sampleUnit: 'm^3' },
  { label: 'Second Moment (I)', sampleUnit: 'm^4' },
  { label: 'Velocity', sampleUnit: 'm/s' },
  { label: 'Acceleration', sampleUnit: 'm/s^2' },
  { label: 'Volumetric Flow', sampleUnit: 'm^3/s' },
  { label: 'Mass', sampleUnit: 'kg' },
  { label: 'Mass Flow', sampleUnit: 'kg/s' },
  { label: 'Density', sampleUnit: 'kg/m^3' },
  { label: 'Force', sampleUnit: 'N' },
  { label: 'Stress / Pressure', sampleUnit: 'Pa' },
  { label: 'Energy / Work / Torque', sampleUnit: 'J' },
  { label: 'Power / Heat Rate', sampleUnit: 'W' },
  { label: 'Spring Rate', sampleUnit: 'N/m' },
  { label: 'Temperature', sampleUnit: 'K' },
  { label: 'Heat Flux', sampleUnit: 'W/m^2' },
  { label: 'Frequency', sampleUnit: 'Hz' },
  { label: 'Time', sampleUnit: 's' },
  { label: 'Specific Energy / Enthalpy', sampleUnit: 'J/kg' },
  { label: 'Angle', sampleUnit: 'rad' },
];

export function getDimensionLabel(unitValue: Unit): string {
  try {
    const dimKey = unitValue.dimensions.join(',');
    for (const candidate of KNOWN_DIMENSIONS) {
      if (candidate.sampleUnit === '1') {
        if (unitValue.dimensions.every((d) => d === 0)) return candidate.label;
        continue;
      }
      const ref = mechMath.unit(candidate.sampleUnit);
      if (ref.dimensions.join(',') === dimKey) {
        return candidate.label;
      }
    }
    return unitValue.formatUnits() || 'Derived';
  } catch {
    return 'Derived';
  }
}

export function isUnitObject(val: unknown): val is Unit {
  return (
    typeof val === 'object' &&
    val !== null &&
    'isUnit' in val &&
    (val as { isUnit?: boolean }).isUnit === true
  );
}
