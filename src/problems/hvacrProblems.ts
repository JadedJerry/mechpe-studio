import { createRng, pickChoice, pickDecimal, pickInt, solveTemplateSpec } from './generator';
import type { ParameterizedProblemTemplate } from './types';

// Strictly USCS per October 2025 NCEES PE Mechanical HVAC & Refrigeration Specifications
export const HVACR_PROBLEMS: ParameterizedProblemTemplate[] = [
  // 1. HVACR I.A Sensible, Latent, Total Cooling Load & SHR
  {
    id: 'hvac-cooling-coil-shr',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-I',
    subtopicId: 'HVACR-I-A',
    subtopicCode: 'I.A',
    conceptTags: ['psychrometrics', 'heat-transfer'],
    difficulty: 'Core',
    title: 'Cooling Coil Sensible Heat Ratio (SHR)',
    unitSystem: 'USCS',
    diagramKind: 'air-coil',
    build: (seed) => {
      const rng = createRng(seed);
      const CFM = pickInt(rng, 2000, 6000, 500);
      const dT_air = pickInt(rng, 16, 24, 2);
      const dh_air = pickDecimal(rng, 6.5, 9.5, 0.5, 1);

      const givens = [
        { symbol: 'CFM_air', label: 'Standard airflow', value: CFM, unit: 'cfm', seedExpr: `${CFM}` },
        { symbol: 'dT_air', label: 'Dry-bulb drop', value: dT_air, unit: 'dF', seedExpr: `${dT_air}` },
        { symbol: 'dh_air', label: 'Enthalpy drop', value: dh_air, unit: 'Btu/lbm', seedExpr: `${dh_air}` },
      ];
      const solutionLines = [
        'Q_sens = 1.08 * CFM_air * dT_air',
        'Q_tot = 4.5 * CFM_air * dh_air',
        'SHR = Q_sens / Q_tot',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Sensible Cooling Rate',
          prompt: 'Calculate sensible coil load in Btu/hr at standard sea-level air.',
          targetVar: 'Q_sens',
          targetUnit: '',
          formulaLatex: '\\dot{Q}_s = 1.08 \\cdot \\text{CFM} \\cdot \\Delta T',
          templateExpr: 'Q_sens = 1.08 * CFM_air * dT_air',
          unitHint: 'Standard sea-level air factor is 1.08.',
          workedHint: `1.08 × ${CFM} × ${dT_air}.`,
        },
        {
          id: 's2',
          title: 'Total Cooling Rate',
          prompt: 'Calculate total coil load in Btu/hr.',
          targetVar: 'Q_tot',
          targetUnit: '',
          formulaLatex: '\\dot{Q}_t = 4.5 \\cdot \\text{CFM} \\cdot \\Delta h',
          templateExpr: 'Q_tot = 4.5 * CFM_air * dh_air',
          unitHint: 'Standard sea-level total heat factor is 4.5.',
          workedHint: `4.5 × ${CFM} × ${dh_air}.`,
        },
        {
          id: 's3',
          title: 'Sensible Heat Ratio',
          prompt: 'Compute SHR = Q_s / Q_t (dimensionless).',
          targetVar: 'SHR',
          targetUnit: '',
          formulaLatex: '\\text{SHR} = \\frac{\\dot{Q}_s}{\\dot{Q}_t}',
          templateExpr: 'SHR = Q_sens / Q_tot',
          unitHint: 'SHR must lie between 0 and 1.0 (typically 0.60–0.85 for comfort cooling).',
          workedHint: 'Divide Q_sens by Q_tot.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'SHR', '');
      return {
        prompt: `A chilled-water cooling coil at sea level processes ${CFM.toLocaleString()} cfm of standard air, reducing its dry-bulb temperature by ${dT_air}°F and its enthalpy by ${dh_air} Btu/lbm dry air. Calculate the dimensionless Sensible Heat Ratio (SHR).`,
        findLabel: 'Sensible Heat Ratio',
        findSymbol: 'SHR',
        targetValue,
        targetUnit: '',
        tolerancePct: 2.0,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Sensible / Total ratio', latex: '\\text{SHR} = \\frac{1.08 \\cdot \\text{CFM} \\cdot \\Delta T}{4.5 \\cdot \\text{CFM} \\cdot \\Delta h}', isCorrect: true },
          { id: 'f2', label: 'Latent / Sensible ratio', latex: 'R = Q_l / Q_s', isCorrect: false },
          { id: 'f3', label: 'Swapped 1.08 and 4.5', latex: 'R = \\frac{4.5\\Delta T}{1.08\\Delta h}', isCorrect: false },
          { id: 'f4', label: 'Inverted ratio', latex: 'R = Q_t / Q_s', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\text{SHR} = \\frac{\\dot{Q}_s}{\\dot{Q}_t} = \\frac{1.08 \\Delta T}{4.5 \\Delta h}',
        coachedNotes: [
          'Notice that CFM cancels when finding SHR directly: SHR = (1.08 × ΔT) / (4.5 × Δh).',
          'Because 1.08 / 4.5 = 0.24 = c_p,air, this equals sensible enthalpy drop ÷ total enthalpy drop!',
        ],
        diagramParams: { CFM: `${CFM} cfm`, dT: `${dT_air}°F`, dh: `${dh_air} Btu/lb` },
      };
    },
  },

  // 2. HVACR I.B Mixed Air Dry-Bulb
  {
    id: 'hvac-air-mixing',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-I',
    subtopicId: 'HVACR-I-B',
    subtopicCode: 'I.B',
    conceptTags: ['psychrometrics'],
    difficulty: 'Core',
    title: 'OA / RA Mixing Chamber Dry-Bulb',
    unitSystem: 'USCS',
    diagramKind: 'mixing-box',
    build: (seed) => {
      const rng = createRng(seed);
      const CFM_oa = pickInt(rng, 800, 2400, 400);
      const CFM_ra = pickInt(rng, 3200, 6400, 800);
      const T_oa = pickInt(rng, 88, 102, 2);
      const T_ra = pickInt(rng, 72, 76, 2);

      const givens = [
        { symbol: 'CFM_oa', label: 'Outdoor air', value: CFM_oa, unit: 'cfm', seedExpr: `${CFM_oa}` },
        { symbol: 'T_oa', label: 'OA dry-bulb', value: T_oa, unit: 'degF', seedExpr: `${T_oa}` },
        { symbol: 'CFM_ra', label: 'Return air', value: CFM_ra, unit: 'cfm', seedExpr: `${CFM_ra}` },
        { symbol: 'T_ra', label: 'RA dry-bulb', value: T_ra, unit: 'degF', seedExpr: `${T_ra}` },
      ];
      const solutionLines = [
        'CFM_tot = CFM_oa + CFM_ra',
        'f_oa = CFM_oa / CFM_tot',
        'T_mix = f_oa * T_oa + (1 - f_oa) * T_ra',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Outdoor Air Fraction',
          prompt: 'Find the fraction of total supply airflow that is outdoor air.',
          targetVar: 'f_oa',
          targetUnit: '',
          formulaLatex: 'f_{\\text{oa}} = \\frac{\\text{CFM}_{\\text{oa}}}{\\text{CFM}_{\\text{oa}} + \\text{CFM}_{\\text{ra}}}',
          templateExpr: 'f_oa = CFM_oa / (CFM_oa + CFM_ra)',
          unitHint: 'Divide OA cfm by total mixed cfm (not RA cfm!).',
          workedHint: `${CFM_oa} / (${CFM_oa} + ${CFM_ra}).`,
        },
        {
          id: 's2',
          title: 'Mixed Air Dry-Bulb (°F)',
          prompt: 'Compute weighted average dry-bulb temperature.',
          targetVar: 'T_mix',
          targetUnit: '',
          formulaLatex: 'T_{\\text{mix}} = f_{\\text{oa}} T_{\\text{oa}} + (1 - f_{\\text{oa}}) T_{\\text{ra}}',
          templateExpr: 'T_mix = f_oa * T_oa + (1 - f_oa) * T_ra',
          unitHint: 'T_mix must sit between T_ra and T_oa, closer to the larger stream.',
          workedHint: `f_oa × ${T_oa} + (1 - f_oa) × ${T_ra}.`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'T_mix', '');
      return {
        prompt: `An air-handling unit mixes ${CFM_oa.toLocaleString()} cfm of outdoor air at ${T_oa}°F DB with ${CFM_ra.toLocaleString()} cfm of return air at ${T_ra}°F DB at sea level (equal air densities). Determine the mixed-air dry-bulb temperature (°F).`,
        findLabel: 'Mixed-Air Dry-Bulb',
        findSymbol: 'T_mix (°F)',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.0,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Flow-weighted adiabatic mixing', latex: 'T_{\\text{mix}} = f_{\\text{oa}}T_{\\text{oa}} + (1-f_{\\text{oa}})T_{\\text{ra}}', isCorrect: true },
          { id: 'f2', label: 'Unweighted 50/50 average', latex: 'T_{\\text{mix}} = (T_{\\text{oa}} + T_{\\text{ra}})/2', isCorrect: false },
          { id: 'f3', label: 'Uses RA instead of total', latex: 'f = \\text{CFM}_{\\text{oa}} / \\text{CFM}_{\\text{ra}}', isCorrect: false },
          { id: 'f4', label: 'Swapped temperatures', latex: 'T_{\\text{mix}} = f_{\\text{oa}}T_{\\text{ra}} + (1-f_{\\text{oa}})T_{\\text{oa}}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'T_{\\text{mix}} = \\frac{\\text{CFM}_{\\text{oa}}T_{\\text{oa}} + \\text{CFM}_{\\text{ra}}T_{\\text{ra}}}{\\text{CFM}_{\\text{oa}} + \\text{CFM}_{\\text{ra}}}',
        coachedNotes: [
          'This mass-fraction rule works for dry-bulb T, enthalpy h, and humidity ratio W alike.',
        ],
        diagramParams: { CFM_oa, T_oa: `${T_oa}°F`, CFM_ra, T_ra: `${T_ra}°F` },
      };
    },
  },

  // 3. HVACR I.B 5,000-ft Elevation Air Density Correction
  {
    id: 'hvac-elevation-load',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-I',
    subtopicId: 'HVACR-I-B',
    subtopicCode: 'I.B',
    conceptTags: ['psychrometrics', 'heat-transfer'],
    difficulty: 'Standard',
    title: '5,000-ft Elevation Sensible Load',
    unitSystem: 'USCS',
    diagramKind: 'air-coil',
    build: (seed) => {
      const rng = createRng(seed);
      const CFM = pickInt(rng, 3000, 8000, 1000);
      const dT_air = pickInt(rng, 20, 35, 5);
      const rho_alt = pickChoice(rng, [0.062, 0.0625, 0.063]);

      const givens = [
        { symbol: 'CFM_air', label: 'Actual airflow', value: CFM, unit: 'cfm', seedExpr: `${CFM}` },
        { symbol: 'dT_air', label: 'Temp rise', value: dT_air, unit: 'dF', seedExpr: `${dT_air}` },
        { symbol: 'rho_alt', label: '5,000-ft density', value: rho_alt, unit: 'lbm/ft^3', seedExpr: `${rho_alt}` },
      ];
      const solutionLines = [
        'C_sens = 60 * rho_alt * 0.24',
        'Q_sens = C_sens * CFM_air * dT_air',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Altitude Sensible Factor',
          prompt: 'Compute adjusted constant C_s = 60 × ρ_alt × 0.24.',
          targetVar: 'C_sens',
          targetUnit: '',
          formulaLatex: 'C_s = 60 \\cdot \\rho_{\\text{alt}} \\cdot c_{p,\\text{air}}',
          templateExpr: 'C_sens = 60 * rho_alt * 0.24',
          unitHint: 'At sea level ρ = 0.075 gives 1.08; at 5,000 ft it drops to ~0.90.',
          workedHint: `60 × ${rho_alt} × 0.24.`,
        },
        {
          id: 's2',
          title: 'Sensible Heat Duty (Btu/hr)',
          prompt: 'Multiply adjusted factor by actual CFM and ΔT.',
          targetVar: 'Q_sens',
          targetUnit: '',
          formulaLatex: '\\dot{Q}_s = C_s \\cdot \\text{CFM} \\cdot \\Delta T',
          templateExpr: 'Q_sens = C_sens * CFM_air * dT_air',
          unitHint: 'Actual heat transfer is ~17% lower than the sea-level 1.08 shortcut.',
          workedHint: `C_sens × ${CFM} × ${dT_air}.`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'Q_sens', '');
      return {
        prompt: `A rooftop furnace installed at 5,000 ft elevation (local air density ρ = ${rho_alt} lbm/ft³, c_p = 0.24 Btu/(lbm·°F)) moves ${CFM.toLocaleString()} actual cfm with a ${dT_air}°F dry-bulb temperature rise. Calculate the actual sensible heating rate (Btu/hr).`,
        findLabel: 'Sensible Heating Rate',
        findSymbol: 'Q̇_s (Btu/hr)',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Density-adjusted sensible factor', latex: '\\dot{Q}_s = (60\\rho c_p)\\cdot\\text{CFM}\\cdot\\Delta T', isCorrect: true },
          { id: 'f2', label: 'Sea-level constant trap (1.08)', latex: '\\dot{Q}_s = 1.08 \\cdot \\text{CFM} \\cdot \\Delta T', isCorrect: false },
          { id: 'f3', label: 'Inverted density ratio', latex: 'C_s = 1.08 (0.075/\\rho)', isCorrect: false },
          { id: 'f4', label: 'Total enthalpy factor', latex: '\\dot{Q} = 4.5 \\cdot \\text{CFM} \\cdot \\Delta T', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'C_s = 1.08\\left(\\frac{\\rho_{\\text{alt}}}{0.075}\\right), \\quad \\dot{Q}_s = C_s \\cdot \\text{CFM} \\cdot \\Delta T',
        coachedNotes: [
          'The October 2025 HVACR specification explicitly highlights 5,000-ft elevation calculations.',
          'Never blindly apply 1.08 when the problem states a higher elevation!',
        ],
        diagramParams: { CFM: `${CFM} cfm`, dT: `${dT_air}°F`, dh: `ρ=${rho_alt}` },
      };
    },
  },

  // 4. HVACR II.A / III.E Equivalent Duct & Fan BHP
  {
    id: 'hvac-duct-fan-bhp',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-III',
    subtopicId: 'HVACR-III-E',
    subtopicCode: 'III.E',
    conceptTags: ['fluids'],
    difficulty: 'Standard',
    title: 'Supply Fan Brake Horsepower',
    unitSystem: 'USCS',
    diagramKind: 'fan-duct',
    build: (seed) => {
      const rng = createRng(seed);
      const CFM = pickInt(rng, 4500, 14000, 500);
      const dP_inwg = pickDecimal(rng, 1.5, 4.0, 0.25, 2);
      const eta_fan = pickChoice(rng, [0.62, 0.66, 0.70, 0.74]);

      const givens = [
        { symbol: 'CFM_air', label: 'Airflow', value: CFM, unit: 'cfm', seedExpr: `${CFM}` },
        { symbol: 'dP_wg', label: 'Total pressure', value: dP_inwg, unit: 'inH2O', seedExpr: `${dP_inwg}` },
        { symbol: 'eta_fan', label: 'Fan efficiency', value: eta_fan, unit: '', seedExpr: `${eta_fan}` },
      ];
      const solutionLines = [
        'BHP_fan = (CFM_air * dP_wg) / (6356 * eta_fan)',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Fan Brake Horsepower',
          prompt: 'Apply the air power formula with total efficiency.',
          targetVar: 'BHP_fan',
          targetUnit: '',
          formulaLatex: '\\text{BHP} = \\frac{\\text{CFM} \\cdot \\Delta P_{\\text{in. w.g.}}}{6356 \\cdot \\eta_{\\text{fan}}}',
          templateExpr: 'BHP_fan = (CFM_air * dP_wg) / (6356 * eta_fan)',
          unitHint: 'Remember 6,356 is for air (in. w.g. & CFM); 3,960 is for water (ft & GPM).',
          workedHint: `(${CFM} × ${dP_inwg}) / (6356 × ${eta_fan}).`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'BHP_fan', '');
      return {
        prompt: `A supply fan delivers ${CFM.toLocaleString()} cfm against a total pressure rise of ${dP_inwg} in. w.g. If the fan total efficiency is ${(eta_fan * 100).toFixed(0)}%, determine the required fan brake horsepower (BHP).`,
        findLabel: 'Fan Brake Horsepower',
        findSymbol: 'BHP',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Fan BHP (6356 factor)', latex: '\\text{BHP} = \\frac{\\text{CFM} \\cdot \\Delta P}{6356 \\cdot \\eta_f}', isCorrect: true },
          { id: 'f2', label: 'Pump constant trap (3960)', latex: '\\text{BHP} = \\frac{\\text{CFM} \\cdot \\Delta P}{3960 \\cdot \\eta_f}', isCorrect: false },
          { id: 'f3', label: 'Multiplied by efficiency', latex: '\\text{BHP} = \\frac{\\text{CFM}\\cdot\\Delta P\\cdot\\eta_f}{6356}', isCorrect: false },
          { id: 'f4', label: 'Missing pressure term', latex: '\\text{BHP} = \\frac{\\text{CFM}}{6356}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\text{BHP} = \\frac{\\text{CFM} \\cdot \\Delta P_{\\text{in. w.g.}}}{6356 \\cdot \\eta_{\\text{fan}}}',
        coachedNotes: [
          'Check: 1 inH2O = 5.196 lbf/ft², and 33,000 / 5.196 ≈ 6,356!',
        ],
        diagramParams: { CFM: `${CFM} cfm`, dP: `${dP_inwg} in. w.g.`, eta: `${(eta_fan * 100).toFixed(0)}%` },
      };
    },
  },

  // 5. HVACR II.C / III.E Hydronic Chilled-Water GPM & Pump Power
  {
    id: 'hvac-hydronic-loop',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-II',
    subtopicId: 'HVACR-II-C',
    subtopicCode: 'II.C',
    conceptTags: ['fluids', 'heat-transfer'],
    difficulty: 'Core',
    title: 'Chilled-Water Loop GPM & Pump BHP',
    unitSystem: 'USCS',
    diagramKind: 'pump-loop',
    build: (seed) => {
      const rng = createRng(seed);
      const tons = pickInt(rng, 80, 220, 20);
      const dT_w = pickChoice(rng, [8, 10, 12]);
      const H_ft = pickInt(rng, 55, 95, 10);
      const eta_p = pickChoice(rng, [0.70, 0.75, 0.80]);

      const givens = [
        { symbol: 'Tons_clg', label: 'Chiller load', value: tons, unit: 'ton_ref', seedExpr: `${tons}` },
        { symbol: 'dT_w', label: 'CHW ΔT', value: dT_w, unit: 'dF', seedExpr: `${dT_w}` },
        { symbol: 'H_ft', label: 'Loop head', value: H_ft, unit: 'ft', seedExpr: `${H_ft}` },
        { symbol: 'eta_p', label: 'Pump eff.', value: eta_p, unit: '', seedExpr: `${eta_p}` },
      ];
      const solutionLines = [
        'Q_btuh = Tons_clg * 12000',
        'Q_gpm = Q_btuh / (500 * dT_w)',
        'BHP_pump = (Q_gpm * H_ft) / (3960 * eta_p)',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Required Chilled-Water Flow',
          prompt: 'Find loop GPM using Q̇ = 500 · GPM · ΔT.',
          targetVar: 'Q_gpm',
          targetUnit: '',
          formulaLatex: '\\text{GPM} = \\frac{\\text{Tons} \\times 12{,}000}{500 \\cdot \\Delta T}',
          templateExpr: 'Q_gpm = (Tons_clg * 12000) / (500 * dT_w)',
          unitHint: '1 ton = 12,000 Btu/hr. At 10°F ΔT, expect 2.4 GPM/ton.',
          workedHint: `${tons} × 12,000 / (500 × ${dT_w}).`,
        },
        {
          id: 's2',
          title: 'Pump Brake Horsepower',
          prompt: 'Compute required pump BHP.',
          targetVar: 'BHP_pump',
          targetUnit: '',
          formulaLatex: '\\text{BHP} = \\frac{\\text{GPM} \\cdot H}{3960 \\cdot \\eta_p}',
          templateExpr: 'BHP_pump = (Q_gpm * H_ft) / (3960 * eta_p)',
          unitHint: 'Use 3,960 for water (SG = 1.0).',
          workedHint: `(Q_gpm × ${H_ft}) / (3960 × ${eta_p}).`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'BHP_pump', '');
      return {
        prompt: `A chilled-water plant serves a ${tons}-ton cooling load using plain water at a ${dT_w}°F ΔT. The primary pump overcomes ${H_ft} ft of total dynamic head at ${(eta_p * 100).toFixed(0)}% pump efficiency. Calculate the required pump brake horsepower (BHP).`,
        findLabel: 'Pump Brake Horsepower',
        findSymbol: 'BHP',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: '500 GPM·ΔT + 3960 BHP', latex: '\\text{GPM} = \\frac{12000\\,\\text{Tons}}{500\\Delta T},\\; \\text{BHP}=\\frac{\\text{GPM}\\cdot H}{3960\\eta}', isCorrect: true },
          { id: 'f2', label: 'Air factor trap (1.08)', latex: 'Q = 1.08\\,\\text{GPM}\\,\\Delta T', isCorrect: false },
          { id: 'f3', label: 'Air BHP factor (6356)', latex: '\\text{BHP} = \\frac{\\text{GPM}\\cdot H}{6356\\eta}', isCorrect: false },
          { id: 'f4', label: 'Forgot 12,000 Btu/hr/ton', latex: '\\text{GPM} = \\frac{\\text{Tons}}{500\\Delta T}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\text{GPM} = \\frac{24\\cdot\\text{Tons}}{\\Delta T}, \\quad \\text{BHP} = \\frac{\\text{GPM}\\cdot H}{3960\\eta_p}',
        coachedNotes: [
          'Quick check: 12,000 / 500 = 24, so GPM = 24 × Tons / ΔT.',
        ],
        diagramParams: { Q_gpm: `${Math.round((tons * 24) / dT_w)} gpm`, H_ft: `${H_ft} ft`, N1: `${tons} ton`, N2: `${dT_w}°F ΔT` },
      };
    },
  },

  // 6. HVACR II.E / III.D Vapor Compression Refrigeration COP & Tons
  {
    id: 'hvac-refrig-cop',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-II',
    subtopicId: 'HVACR-II-E',
    subtopicCode: 'II.E',
    conceptTags: ['thermo'],
    difficulty: 'Standard',
    title: 'Vapor-Compression Chiller COP',
    unitSystem: 'USCS',
    diagramKind: 'refrigeration-cycle',
    build: (seed) => {
      const rng = createRng(seed);
      const h1 = pickInt(rng, 102, 112, 2);
      const h2 = pickInt(rng, 124, 134, 2);
      const h4 = pickInt(rng, 38, 48, 2);
      const m_r = pickInt(rng, 4000, 9000, 1000);

      const givens = [
        { symbol: 'm_r', label: 'Refrigerant flow', value: m_r, unit: 'lbm/hr', seedExpr: `${m_r}` },
        { symbol: 'h_1', label: 'Evap. exit h₁', value: h1, unit: 'Btu/lbm', seedExpr: `${h1}` },
        { symbol: 'h_2', label: 'Comp. exit h₂', value: h2, unit: 'Btu/lbm', seedExpr: `${h2}` },
        { symbol: 'h_4', label: 'Evap. inlet h₄', value: h4, unit: 'Btu/lbm', seedExpr: `${h4}` },
      ];
      const solutionLines = [
        'q_evap = h_1 - h_4',
        'w_comp = h_2 - h_1',
        'Tons_cap = (m_r * q_evap) / 12000',
        'COP_clg = q_evap / w_comp',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Refrigeration Effect',
          prompt: 'Find evaporator heat absorbed per lbm of refrigerant (Btu/lbm).',
          targetVar: 'q_evap',
          targetUnit: '',
          formulaLatex: 'q_L = h_1 - h_4',
          templateExpr: 'q_evap = h_1 - h_4',
          unitHint: 'Expansion valve is isenthalpic (h₃ = h₄).',
          workedHint: `${h1} − ${h4}.`,
        },
        {
          id: 's2',
          title: 'Cooling Capacity (Tons)',
          prompt: 'Convert evaporator heat rate to tons of refrigeration.',
          targetVar: 'Tons_cap',
          targetUnit: '',
          formulaLatex: '\\text{Tons} = \\frac{\\dot{m}_r (h_1 - h_4)}{12{,}000}',
          templateExpr: 'Tons_cap = (m_r * q_evap) / 12000',
          unitHint: 'Divide Btu/hr by 12,000 Btu/(hr·ton).',
          workedHint: `(${m_r} × q_evap) / 12000.`,
        },
        {
          id: 's3',
          title: 'Cooling COP',
          prompt: 'Calculate Coefficient of Performance (dimensionless).',
          targetVar: 'COP_clg',
          targetUnit: '',
          formulaLatex: '\\text{COP}_c = \\frac{h_1 - h_4}{h_2 - h_1}',
          templateExpr: 'COP_clg = q_evap / (h_2 - h_1)',
          unitHint: 'Notice cooling COP is desired effect (evap.) ÷ compressor work.',
          workedHint: `q_evap / (${h2} − ${h1}).`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'COP_clg', '');
      return {
        prompt: `A vapor-compression refrigeration cycle circulates ${m_r.toLocaleString()} lbm/hr of refrigerant with enthalpies h₁ = ${h1} Btu/lbm (compressor suction), h₂ = ${h2} Btu/lbm (compressor discharge), and h₃ = h₄ = ${h4} Btu/lbm (evaporator inlet). Determine the cooling Coefficient of Performance (COP).`,
        findLabel: 'Cooling COP',
        findSymbol: 'COP_c',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Evaporator / Compressor enthalpy', latex: '\\text{COP}_c = \\frac{h_1 - h_4}{h_2 - h_1}', isCorrect: true },
          { id: 'f2', label: 'Heat pump COP (condenser)', latex: '\\text{COP}_h = \\frac{h_2 - h_3}{h_2 - h_1}', isCorrect: false },
          { id: 'f3', label: 'Carnot efficiency error', latex: '\\eta = \\frac{h_2 - h_1}{h_1 - h_4}', isCorrect: false },
          { id: 'f4', label: 'Used h3 = h1 error', latex: '\\text{COP} = \\frac{h_2 - h_4}{h_2 - h_1}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\text{COP}_c = \\frac{h_1 - h_4}{h_2 - h_1}',
        coachedNotes: [
          'Distinguish Cooling COP = (h₁ − h₄)/(h₂ − h₁) from Heating/Heat Pump COP = (h₂ − h₃)/(h₂ − h₁) = COP_c + 1.',
        ],
        diagramParams: { h1, h2, h4, m_r: `${m_r} lb/h` },
      };
    },
  },

  // 7. HVACR III.B Natural Gas Boiler Firing Rate
  {
    id: 'hvac-boiler-firing',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-III',
    subtopicId: 'HVACR-III-B',
    subtopicCode: 'III.B',
    conceptTags: ['thermo'],
    difficulty: 'Core',
    title: 'Natural Gas Boiler Firing Rate (CFH)',
    unitSystem: 'USCS',
    diagramKind: 'boiler',
    build: (seed) => {
      const rng = createRng(seed);
      const Q_out_mbh = pickInt(rng, 1200, 3600, 400);
      const eta_b = pickChoice(rng, [0.80, 0.84, 0.88, 0.92]);
      const HHV = pickChoice(rng, [1000, 1020, 1050]);

      const givens = [
        { symbol: 'Q_mbh', label: 'Boiler output', value: Q_out_mbh, unit: 'MBH', seedExpr: `${Q_out_mbh}` },
        { symbol: 'eta_b', label: 'Thermal efficiency', value: eta_b, unit: '', seedExpr: `${eta_b}` },
        { symbol: 'HHV', label: 'Gas heating value', value: HHV, unit: 'Btu/ft^3', seedExpr: `${HHV}` },
      ];
      const solutionLines = [
        'Q_in_btuh = (Q_mbh * 1000) / eta_b',
        'CFH_gas = Q_in_btuh / HHV',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Fuel Input Heat Rate',
          prompt: 'Convert MBH output to Btu/hr and divide by boiler efficiency.',
          targetVar: 'Q_in_btuh',
          targetUnit: '',
          formulaLatex: '\\dot{Q}_{\\text{in}} = \\frac{\\dot{Q}_{\\text{out}}}{\\eta_b}',
          templateExpr: 'Q_in_btuh = (Q_mbh * 1000) / eta_b',
          unitHint: '1 MBH = 1,000 Btu/hr. Fuel input must exceed useful output!',
          workedHint: `(${Q_out_mbh} × 1,000) / ${eta_b}.`,
        },
        {
          id: 's2',
          title: 'Volumetric Gas Rate (CFH)',
          prompt: 'Divide fuel input rate by HHV (Btu/ft³).',
          targetVar: 'CFH_gas',
          targetUnit: '',
          formulaLatex: '\\dot{V}_{\\text{gas}} = \\frac{\\dot{Q}_{\\text{in}}}{\\text{HHV}}',
          templateExpr: 'CFH_gas = Q_in_btuh / HHV',
          unitHint: '(Btu/hr) / (Btu/ft³) = ft³/hr (CFH).',
          workedHint: `Q_in_btuh / ${HHV}.`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'CFH_gas', '');
      return {
        prompt: `A hydronic heating boiler is rated for ${Q_out_mbh.toLocaleString()} MBH output at ${(eta_b * 100).toFixed(0)}% thermal efficiency. If fired with natural gas having a Higher Heating Value (HHV) of ${HHV.toLocaleString()} Btu/ft³, determine the required gas flow rate in CFH (ft³/hr).`,
        findLabel: 'Gas Firing Rate',
        findSymbol: 'CFH',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Divide by η and HHV', latex: '\\text{CFH} = \\frac{1000 \\cdot \\text{MBH}}{\\eta_b \\cdot \\text{HHV}}', isCorrect: true },
          { id: 'f2', label: 'Multiplied by efficiency', latex: '\\text{CFH} = \\frac{Q_{\\text{out}} \\cdot \\eta_b}{\\text{HHV}}', isCorrect: false },
          { id: 'f3', label: 'Forgot MBH = 1000 Btu/hr', latex: '\\text{CFH} = \\frac{\\text{MBH}}{\\eta_b \\cdot \\text{HHV}}', isCorrect: false },
          { id: 'f4', label: 'Reported in CFM', latex: '\\text{CFM} = \\text{CFH} / 60', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\dot{Q}_{\\text{in}} = \\frac{\\text{MBH}\\times 1000}{\\eta_b}, \\quad \\text{CFH} = \\frac{\\dot{Q}_{\\text{in}}}{\\text{HHV}}',
        coachedNotes: [
          'Always verify MBH = 1,000 Btu/hr (NOT 1,000,000 — that is MMBtu/hr).',
        ],
        diagramParams: { Q_out: `${Q_out_mbh} MBH`, eta: `${(eta_b * 100).toFixed(0)}%`, HHV: `${HHV} Btu/ft³` },
      };
    },
  },

  // 8. HVACR III.G Enthalpy Wheel Energy Recovery
  {
    id: 'hvac-enthalpy-wheel',
    examId: 'HVACR',
    knowledgeAreaId: 'HVACR-III',
    subtopicId: 'HVACR-III-G',
    subtopicCode: 'III.G',
    conceptTags: ['psychrometrics', 'heat-transfer'],
    difficulty: 'Standard',
    title: 'Enthalpy Wheel Recovery Savings',
    unitSystem: 'USCS',
    diagramKind: 'enthalpy-wheel',
    build: (seed) => {
      const rng = createRng(seed);
      const CFM = pickInt(rng, 4000, 10000, 1000);
      const h_oa = pickDecimal(rng, 38.0, 44.0, 1.5, 1);
      const h_exh = pickDecimal(rng, 26.5, 29.5, 1.0, 1);
      const eps = pickChoice(rng, [0.65, 0.70, 0.75]);

      const givens = [
        { symbol: 'CFM_oa', label: 'Balanced OA/EA flow', value: CFM, unit: 'cfm', seedExpr: `${CFM}` },
        { symbol: 'h_oa', label: 'OA enthalpy', value: h_oa, unit: 'Btu/lbm', seedExpr: `${h_oa}` },
        { symbol: 'h_exh', label: 'Exhaust enthalpy', value: h_exh, unit: 'Btu/lbm', seedExpr: `${h_exh}` },
        { symbol: 'eps_erv', label: 'Total effectiveness', value: eps, unit: '', seedExpr: `${eps}` },
      ];
      const solutionLines = [
        'h_lvg = h_oa - eps_erv * (h_oa - h_exh)',
        'Q_rec_btuh = 4.5 * CFM_oa * (h_oa - h_lvg)',
        'Tons_saved = Q_rec_btuh / 12000',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Supply Leaving Enthalpy',
          prompt: 'Find outdoor air enthalpy exiting the wheel (Btu/lbm da).',
          targetVar: 'h_lvg',
          targetUnit: '',
          formulaLatex: 'h_{\\text{lvg}} = h_{\\text{oa}} - \\varepsilon (h_{\\text{oa}} - h_{\\text{exh}})',
          templateExpr: 'h_lvg = h_oa - eps_erv * (h_oa - h_exh)',
          unitHint: 'Balanced flow puts leaving enthalpy between h_exh and h_oa.',
          workedHint: `${h_oa} − ${eps} × (${h_oa} − ${h_exh}).`,
        },
        {
          id: 's2',
          title: 'Total Cooling Saved (Tons)',
          prompt: 'Convert recovered enthalpy reduction to tons of cooling.',
          targetVar: 'Tons_saved',
          targetUnit: '',
          formulaLatex: '\\text{Tons} = \\frac{4.5 \\cdot \\text{CFM} \\cdot (h_{\\text{oa}} - h_{\\text{lvg}})}{12{,}000}',
          templateExpr: 'Tons_saved = (4.5 * CFM_oa * (h_oa - h_lvg)) / 12000',
          unitHint: 'Use 4.5 for standard sea-level total heat, then ÷ 12,000 for tons.',
          workedHint: `(4.5 × ${CFM} × (${h_oa} − h_lvg)) / 12,000.`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'Tons_saved', '');
      return {
        prompt: `A balanced total-enthalpy energy recovery wheel handles ${CFM.toLocaleString()} cfm of outdoor air (h_oa = ${h_oa} Btu/lbm da) and ${CFM.toLocaleString()} cfm of exhaust air (h_exh = ${h_exh} Btu/lbm da) at sea level. With a total effectiveness of ${(eps * 100).toFixed(0)}%, calculate the cooling capacity saved (tons).`,
        findLabel: 'Cooling Capacity Saved',
        findSymbol: 'Tons',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Balanced wheel total recovery', latex: '\\dot{Q} = 4.5\\cdot\\text{CFM}\\cdot\\varepsilon(h_{\\text{oa}}-h_{\\text{exh}})', isCorrect: true },
          { id: 'f2', label: 'Sensible factor trap (1.08)', latex: '\\dot{Q} = 1.08\\cdot\\text{CFM}\\cdot\\Delta h', isCorrect: false },
          { id: 'f3', label: 'Forgot effectiveness factor', latex: '\\dot{Q} = 4.5\\cdot\\text{CFM}\\cdot(h_{\\text{oa}}-h_{\\text{exh}})', isCorrect: false },
          { id: 'f4', label: 'Reported Btu/hr instead of tons', latex: '\\text{Tons} = 4.5\\cdot\\text{CFM}\\cdot\\Delta h', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\text{Tons} = \\frac{4.5 \\cdot \\text{CFM} \\cdot \\varepsilon (h_{\\text{oa}} - h_{\\text{exh}})}{12{,}000}',
        coachedNotes: [
          'Enthalpy wheels recover BOTH sensible and latent energy, so use the 4.5 total-heat factor.',
        ],
        diagramParams: { CFM: `${CFM} cfm`, h_oa, h_exh, eps: `${(eps * 100).toFixed(0)}%` },
      };
    },
  },
];
