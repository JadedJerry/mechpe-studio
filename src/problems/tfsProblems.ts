import { createRng, pickChoice, pickDecimal, pickInt, solveTemplateSpec } from './generator';
import type { ParameterizedProblemTemplate } from './types';

export const TFS_PROBLEMS: ParameterizedProblemTemplate[] = [
  // 1. TFS II.B Darcy-Weisbach Pipe Head Loss
  {
    id: 'tfs-darcy-pipe',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-II',
    subtopicId: 'TFS-II-B',
    subtopicCode: 'II.B',
    conceptTags: ['fluids'],
    difficulty: 'Core',
    title: 'Darcy-Weisbach Pipe Friction Loss',
    unitSystem: 'USCS',
    diagramKind: 'pipe-friction',
    build: (seed) => {
      const rng = createRng(seed);
      const Q_gpm = pickInt(rng, 180, 460, 40);
      const D_in = pickChoice(rng, [4.026, 6.065]);
      const L_ft = pickInt(rng, 250, 750, 50);
      const f_darcy = pickDecimal(rng, 0.017, 0.023, 0.002, 3);

      const givens = [
        { symbol: 'Q_gpm', label: 'Water flow', value: Q_gpm, unit: 'gpm', seedExpr: `${Q_gpm} gpm` },
        { symbol: 'D_pipe', label: 'Inside dia.', value: D_in, unit: 'in', seedExpr: `${D_in} in` },
        { symbol: 'L_pipe', label: 'Total length', value: L_ft, unit: 'ft', seedExpr: `${L_ft} ft` },
        { symbol: 'f_darcy', label: 'Friction factor', value: f_darcy, unit: '', seedExpr: `${f_darcy}` },
      ];
      const solutionLines = [
        'A_pipe = pi * D_pipe^2 / 4 to ft^2',
        'V_flow = Q_gpm / A_pipe to ft/s',
        'h_f = f_darcy * (L_pipe / D_pipe) * (V_flow^2 / (2 * g_us)) to ft',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Pipe Cross-Sectional Area',
          prompt: 'Find the internal flow area in ft².',
          targetVar: 'A_pipe',
          targetUnit: 'ft^2',
          formulaLatex: 'A = \\frac{\\pi D^2}{4}',
          templateExpr: 'A_pipe = pi * D_pipe^2 / 4 to ft^2',
          unitHint: 'Convert D from inches to feet (÷12) before squaring, or append `to ft^2`.',
          workedHint: `π × (${D_in}/12)² / 4.`,
        },
        {
          id: 's2',
          title: 'Mean Fluid Velocity',
          prompt: 'Convert gpm to cfs and compute pipe velocity (ft/s).',
          targetVar: 'V_flow',
          targetUnit: 'ft/s',
          formulaLatex: 'V = \\frac{Q}{A}',
          templateExpr: 'V_flow = Q_gpm / A_pipe to ft/s',
          unitHint: '1 cfs = 448.83 gpm.',
          workedHint: `(${Q_gpm}/448.83) / A_pipe.`,
        },
        {
          id: 's3',
          title: 'Friction Head Loss',
          prompt: 'Compute head loss h_f in feet of water.',
          targetVar: 'h_f',
          targetUnit: 'ft',
          formulaLatex: 'h_f = f \\frac{L}{D} \\frac{V^2}{2g}',
          templateExpr: 'h_f = f_darcy * (L_pipe / D_pipe) * (V_flow^2 / (2 * g_us)) to ft',
          unitHint: 'Make sure L and D share the same length unit (both ft)!',
          workedHint: 'Multiply f × (L/D_ft) × V²/(2 × 32.174).',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'h_f', 'ft');
      return {
        prompt: `Water flows at ${Q_gpm} gpm through ${L_ft} ft of straight commercial steel pipe having an actual inside diameter of ${D_in} in. Assuming a Moody friction factor f = ${f_darcy}, determine the friction head loss (ft).`,
        findLabel: 'Friction Head Loss',
        findSymbol: 'h_f',
        targetValue,
        targetUnit: 'ft',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Darcy-Weisbach equation', latex: 'h_f = f\\frac{L}{D}\\frac{V^2}{2g}', isCorrect: true },
          { id: 'f2', label: 'Missing velocity factor 2g', latex: 'h_f = f\\frac{L}{D}\\frac{V^2}{g}', isCorrect: false },
          { id: 'f3', label: 'Velocity head only', latex: 'h_v = \\frac{V^2}{2g}', isCorrect: false },
          { id: 'f4', label: 'Linear velocity error', latex: 'h_f = f\\frac{L}{D}\\frac{V}{2g}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'V = \\frac{Q}{A}, \\quad h_f = f\\frac{L}{D}\\frac{V^2}{2g}',
        coachedNotes: [
          'The #1 pipe-flow trap is forgetting to convert D from inches to feet in L/D.',
          'Quick check: V (ft/s) ≈ 0.4085 × GPM / d_in².',
        ],
        diagramParams: { Q_gpm: `${Q_gpm} gpm`, D_in: `${D_in} in`, L_ft: `${L_ft} ft`, f_darcy },
      };
    },
  },

  // 2. TFS II.C Pump Brake Power & Affinity Laws
  {
    id: 'tfs-pump-affinity',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-II',
    subtopicId: 'TFS-II-C',
    subtopicCode: 'II.C',
    conceptTags: ['fluids'],
    difficulty: 'Core',
    title: 'Centrifugal Pump Power & VFD Speed Change',
    unitSystem: 'USCS',
    diagramKind: 'pump-loop',
    build: (seed) => {
      const rng = createRng(seed);
      const Q_gpm = pickInt(rng, 200, 600, 50);
      const H_ft = pickInt(rng, 60, 140, 20);
      const eta_p = pickChoice(rng, [0.72, 0.76, 0.80]);
      const N1 = 1750;
      const N2 = pickChoice(rng, [1200, 1400, 1500]);

      const givens = [
        { symbol: 'Q_1', label: 'Baseline flow', value: Q_gpm, unit: 'gpm', seedExpr: `${Q_gpm} gpm` },
        { symbol: 'H_1', label: 'Baseline head', value: H_ft, unit: 'ft', seedExpr: `${H_ft} ft` },
        { symbol: 'eta_p', label: 'Pump efficiency', value: eta_p, unit: '', seedExpr: `${eta_p}` },
        { symbol: 'N_1', label: 'Rated speed', value: N1, unit: 'rpm', seedExpr: `${N1} rpm` },
        { symbol: 'N_2', label: 'Reduced speed', value: N2, unit: 'rpm', seedExpr: `${N2} rpm` },
      ];
      const solutionLines = [
        'BHP_1 = (Q_1 * H_1) / (3960 * eta_p) * 1 hp',
        'BHP_2 = (Q_1 * H_1 * rho_w_us * g_us / g_c / eta_p) * (N_2 / N_1)^3 to hp',
      ];
      // Clean formula using 3960 directly so steps match textbook cleanly
      const cleanLines = [
        'BHP_1 = ((Q_1 * rho_w_us * g_us * H_1) / g_c) / eta_p to hp',
        'BHP_2 = BHP_1 * (N_2 / N_1)^3 to hp',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Baseline Brake Horsepower',
          prompt: 'Find the rated brake power BHP₁ at 1,750 rpm.',
          targetVar: 'BHP_1',
          targetUnit: 'hp',
          formulaLatex: 'P_{b1} = \\frac{\\text{GPM} \\cdot H}{3960 \\cdot \\eta_p}',
          templateExpr: 'BHP_1 = ((Q_1 * rho_w_us * g_us * H_1) / g_c) / eta_p to hp',
          unitHint: 'Remember water has SG ≈ 1.0.',
          workedHint: `${Q_gpm} × ${H_ft} / (3960 × ${eta_p}).`,
        },
        {
          id: 's2',
          title: 'Reduced-Speed Power',
          prompt: 'Apply the cubic pump affinity law to find BHP₂.',
          targetVar: 'BHP_2',
          targetUnit: 'hp',
          formulaLatex: 'P_{b2} = P_{b1} \\left(\\frac{N_2}{N_1}\\right)^3',
          templateExpr: 'BHP_2 = BHP_1 * (N_2 / N_1)^3 to hp',
          unitHint: 'Speed ratio is cubed for power (squared for head, linear for flow).',
          workedHint: `BHP_1 × (${N2} / ${N1})³.`,
        },
      ];
      void solutionLines;
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, cleanLines, steps, 'BHP_2', 'hp');
      return {
        prompt: `A centrifugal water pump (SG = 1.0) delivers ${Q_gpm} gpm against ${H_ft} ft of head at ${N1} rpm with ${(eta_p * 100).toFixed(0)}% efficiency. Assuming constant efficiency along a system curve, calculate the required brake horsepower when a VFD slows the pump to ${N2} rpm.`,
        findLabel: 'Brake Horsepower at N₂',
        findSymbol: 'BHP₂',
        targetValue,
        targetUnit: 'hp',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Cubic power affinity law', latex: 'P_2 = P_1(N_2/N_1)^3', isCorrect: true },
          { id: 'f2', label: 'Squared head law error', latex: 'P_2 = P_1(N_2/N_1)^2', isCorrect: false },
          { id: 'f3', label: 'Linear flow law error', latex: 'P_2 = P_1(N_2/N_1)', isCorrect: false },
          { id: 'f4', label: 'Forgot pump efficiency', latex: 'P_1 = \\frac{\\text{GPM}\\cdot H}{3960}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines: cleanLines,
        solutionSummaryLatex: 'P_{b1} = \\frac{QH}{3960\\eta_p}, \\quad P_{b2} = P_{b1}\\left(\\frac{N_2}{N_1}\\right)^3',
        coachedNotes: [
          'Hydronic water formula shortcut: BHP = GPM × H / (3960 × η_p).',
          'Power scales with the cube of speed ratio — great energy savings on VFD systems.',
        ],
        diagramParams: { Q_gpm: `${Q_gpm} gpm`, H_ft: `${H_ft} ft`, N1: `${N1} rpm`, N2: `${N2} rpm` },
      };
    },
  },

  // 3. TFS I.A Composite Insulated Wall Heat Flux
  {
    id: 'tfs-composite-wall',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-I',
    subtopicId: 'TFS-I-A',
    subtopicCode: 'I.A',
    conceptTags: ['heat-transfer'],
    difficulty: 'Core',
    title: 'Insulated Wall 1D Heat Flux',
    unitSystem: 'SI',
    diagramKind: 'composite-wall',
    build: (seed) => {
      const rng = createRng(seed);
      const T_in = pickInt(rng, 20, 24, 1);
      const T_out = pickInt(rng, -10, 4, 2);
      const L_brick = pickDecimal(rng, 0.1, 0.2, 0.05, 2);
      const L_ins = pickDecimal(rng, 0.05, 0.12, 0.01, 2);
      const k_brick = 0.72;
      const k_ins = 0.04;
      const h_i = 10;
      const h_o = 30;

      const givens = [
        { symbol: 'T_in', label: 'Indoor air temp', value: T_in, unit: 'degC', seedExpr: `${T_in} degC` },
        { symbol: 'T_out', label: 'Outdoor air temp', value: T_out, unit: 'degC', seedExpr: `${T_out} degC` },
        { symbol: 'L_1', label: 'Brick thickness', value: L_brick, unit: 'm', seedExpr: `${L_brick} m` },
        { symbol: 'k_1', label: 'Brick conductivity', value: k_brick, unit: 'W/(m*dC)', seedExpr: `${k_brick} W/(m*dC)` },
        { symbol: 'L_2', label: 'Insulation thickness', value: L_ins, unit: 'm', seedExpr: `${L_ins} m` },
        { symbol: 'k_2', label: 'Insul. conductivity', value: k_ins, unit: 'W/(m*dC)', seedExpr: `${k_ins} W/(m*dC)` },
        { symbol: 'h_i', label: 'Inside film coeff.', value: h_i, unit: 'W/(m^2*dC)', seedExpr: `${h_i} W/(m^2*dC)` },
        { symbol: 'h_o', label: 'Outside film coeff.', value: h_o, unit: 'W/(m^2*dC)', seedExpr: `${h_o} W/(m^2*dC)` },
      ];
      const solutionLines = [
        'R_tot = (1 / h_i) + (L_1 / k_1) + (L_2 / k_2) + (1 / h_o) to m^2*dC/W',
        'dT_wall = (T_in - T_out) to dC',
        'q_flux = dT_wall / R_tot to W/m^2',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Total Unit Thermal Resistance',
          prompt: 'Sum both film resistances and both conduction resistances.',
          targetVar: 'R_tot',
          targetUnit: 'm^2*dC/W',
          formulaLatex: 'R\'\'_{\\text{tot}} = \\frac{1}{h_i} + \\frac{L_1}{k_1} + \\frac{L_2}{k_2} + \\frac{1}{h_o}',
          templateExpr: 'R_tot = (1 / h_i) + (L_1 / k_1) + (L_2 / k_2) + (1 / h_o) to m^2*dC/W',
          unitHint: 'Notice insulation dominates R_tot.',
          workedHint: `1/${h_i} + ${L_brick}/${k_brick} + ${L_ins}/${k_ins} + 1/${h_o}.`,
        },
        {
          id: 's2',
          title: 'Steady-State Heat Flux',
          prompt: 'Divide overall temperature drop by R_tot.',
          targetVar: 'q_flux',
          targetUnit: 'W/m^2',
          formulaLatex: 'q\'\' = \\frac{T_{\\infty,i} - T_{\\infty,o}}{R\'\'_{\\text{tot}}}',
          templateExpr: 'q_flux = dT_wall / R_tot to W/m^2',
          unitHint: 'ΔT in °C equals ΔT in K (`dC`).',
          workedHint: `(${T_in} - (${T_out})) / R_tot.`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'q_flux', 'W/m^2');
      return {
        prompt: `A building wall consists of ${L_brick} m brick (k = ${k_brick} W/(m·K)) and ${L_ins} m rigid insulation (k = ${k_ins} W/(m·K)). Indoor air is ${T_in}°C (h_i = ${h_i} W/(m²·K)) and outdoor air is ${T_out}°C (h_o = ${h_o} W/(m²·K)). Find the steady-state heat flux (W/m²).`,
        findLabel: 'Steady Heat Flux',
        findSymbol: "q''",
        targetValue,
        targetUnit: 'W/m^2',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Series thermal resistance network', latex: 'q\'\' = \\frac{\\Delta T}{1/h_i + L_1/k_1 + L_2/k_2 + 1/h_o}', isCorrect: true },
          { id: 'f2', label: 'Parallel resistance error', latex: '1/R = \\sum 1/R_j', isCorrect: false },
          { id: 'f3', label: 'Inverted k/L conduction', latex: 'R = k/L', isCorrect: false },
          { id: 'f4', label: 'Neglects convection films', latex: 'q\'\' = \\frac{\\Delta T}{L_1/k_1 + L_2/k_2}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'R\'\' = \\frac{1}{h_i} + \\frac{L_1}{k_1} + \\frac{L_2}{k_2} + \\frac{1}{h_o}, \\quad q\'\' = \\frac{\\Delta T}{R\'\'}',
        coachedNotes: [
          'Always include both interior and exterior convection film resistances (1/h).',
          'Thermal resistance of a flat plane layer is L/k (not k/L).',
        ],
        diagramParams: { T_in: `${T_in}°C`, T_out: `${T_out}°C`, L1: `${L_brick} m`, L2: `${L_ins} m` },
      };
    },
  },

  // 4. TFS IV.A Counterflow Heat Exchanger LMTD
  {
    id: 'tfs-hx-lmtd',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-IV',
    subtopicId: 'TFS-IV-A',
    subtopicCode: 'IV.A',
    conceptTags: ['heat-transfer', 'thermo'],
    difficulty: 'Standard',
    title: 'Counterflow Heat Exchanger Area (LMTD)',
    unitSystem: 'SI',
    diagramKind: 'heat-exchanger',
    build: (seed) => {
      const rng = createRng(seed);
      const Q_kW = pickInt(rng, 200, 500, 50);
      const U_val = pickInt(rng, 400, 800, 100);
      const T_hi = pickInt(rng, 110, 140, 5);
      const T_ho = pickInt(rng, 65, 85, 5);
      const T_ci = pickInt(rng, 20, 30, 5);
      const T_co = pickInt(rng, 45, 58, 2);

      const givens = [
        { symbol: 'Q_hx', label: 'Heat duty', value: Q_kW, unit: 'kW', seedExpr: `${Q_kW} kW` },
        { symbol: 'U_hx', label: 'Overall U', value: U_val, unit: 'W/(m^2*dC)', seedExpr: `${U_val} W/(m^2*dC)` },
        { symbol: 'T_hi', label: 'Hot inlet', value: T_hi, unit: 'degC', seedExpr: `${T_hi} degC` },
        { symbol: 'T_ho', label: 'Hot outlet', value: T_ho, unit: 'degC', seedExpr: `${T_ho} degC` },
        { symbol: 'T_ci', label: 'Cold inlet', value: T_ci, unit: 'degC', seedExpr: `${T_ci} degC` },
        { symbol: 'T_co', label: 'Cold outlet', value: T_co, unit: 'degC', seedExpr: `${T_co} degC` },
      ];
      const solutionLines = [
        'dT_1 = (T_hi - T_co) to dC',
        'dT_2 = (T_ho - T_ci) to dC',
        'LMTD = (dT_1 - dT_2) / log(dT_1 / dT_2) to dC',
        'A_hx = Q_hx / (U_hx * LMTD) to m^2',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Terminal Temperature Differences',
          prompt: 'Find ΔT₁ = T_h,in − T_c,out for counterflow.',
          targetVar: 'dT_1',
          targetUnit: 'dC',
          formulaLatex: '\\Delta T_1 = T_{h,\\text{in}} - T_{c,\\text{out}}',
          templateExpr: 'dT_1 = (T_hi - T_co) to dC',
          unitHint: 'In counterflow, hot inlet faces cold outlet!',
          workedHint: `${T_hi} − ${T_co}.`,
        },
        {
          id: 's2',
          title: 'Log-Mean Temperature Difference',
          prompt: 'Compute LMTD using natural log (ln).',
          targetVar: 'LMTD',
          targetUnit: 'dC',
          formulaLatex: '\\Delta T_{\\text{lm}} = \\frac{\\Delta T_1 - \\Delta T_2}{\\ln(\\Delta T_1 / \\Delta T_2)}',
          templateExpr: 'LMTD = (dT_1 - dT_2) / log(dT_1 / dT_2) to dC',
          unitHint: 'Use natural logarithm (`ln`), NOT base-10 log.',
          workedHint: '(dT_1 - dT_2) / ln(dT_1 / dT_2).',
        },
        {
          id: 's3',
          title: 'Required Heat Transfer Area',
          prompt: 'Solve Q = U·A·LMTD for A (m²).',
          targetVar: 'A_hx',
          targetUnit: 'm^2',
          formulaLatex: 'A = \\frac{\\dot{Q}}{U \\cdot \\Delta T_{\\text{lm}}}',
          templateExpr: 'A_hx = Q_hx / (U_hx * LMTD) to m^2',
          unitHint: 'Convert kW to W (×1,000) to match U in W/(m²·K).',
          workedHint: `(${Q_kW} × 1000) / (${U_val} × LMTD).`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'A_hx', 'm^2');
      return {
        prompt: `A pure counterflow heat exchanger transfers ${Q_kW} kW with overall heat transfer coefficient U = ${U_val} W/(m²·K). Hot fluid cools from ${T_hi}°C to ${T_ho}°C while cold fluid heats from ${T_ci}°C to ${T_co}°C. Determine the required surface area (m²).`,
        findLabel: 'Required Surface Area',
        findSymbol: 'A',
        targetValue,
        targetUnit: 'm^2',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Counterflow LMTD equation', latex: 'A = \\frac{\\dot{Q}}{U \\cdot \\Delta T_{\\text{lm}}}', isCorrect: true },
          { id: 'f2', label: 'Parallel-flow pairing error', latex: '\\Delta T_1 = T_{h,i} - T_{c,i}', isCorrect: false },
          { id: 'f3', label: 'Arithmetic mean only', latex: '\\Delta T = \\frac{\\Delta T_1 + \\Delta T_2}{2}', isCorrect: false },
          { id: 'f4', label: 'Wrong ratio', latex: 'A = \\frac{U \\cdot \\Delta T_{\\text{lm}}}{\\dot{Q}}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\Delta T_{\\text{lm}} = \\frac{\\Delta T_1 - \\Delta T_2}{\\ln(\\Delta T_1/\\Delta T_2)}, \\quad A = \\frac{\\dot{Q}}{U \\Delta T_{\\text{lm}}}',
        coachedNotes: [
          'Match ends carefully: counterflow pairs (T_h,in − T_c,out) and (T_h,out − T_c,in).',
          'For pure counterflow, correction factor F = 1.0.',
        ],
        diagramParams: { T_hi: `${T_hi}°C`, T_ho: `${T_ho}°C`, T_ci: `${T_ci}°C`, T_co: `${T_co}°C`, Q: `${Q_kW} kW` },
      };
    },
  },

  // 5. TFS III.A Adiabatic Steam Turbine Power
  {
    id: 'tfs-steam-turbine',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-III',
    subtopicId: 'TFS-III-A',
    subtopicCode: 'III.A',
    conceptTags: ['thermo'],
    difficulty: 'Core',
    title: 'Adiabatic Steam Turbine Shaft Power',
    unitSystem: 'SI',
    diagramKind: 'turbine',
    build: (seed) => {
      const rng = createRng(seed);
      const m_dot = pickInt(rng, 12, 30, 3);
      const h1 = pickInt(rng, 3150, 3350, 50);
      const h2s = pickInt(rng, 2250, 2450, 50);
      const eta_t = pickChoice(rng, [0.80, 0.84, 0.88]);

      const givens = [
        { symbol: 'm_dot', label: 'Steam flow', value: m_dot, unit: 'kg/s', seedExpr: `${m_dot} kg/s` },
        { symbol: 'h_1', label: 'Inlet enthalpy', value: h1, unit: 'kJ/kg', seedExpr: `${h1} kJ/kg` },
        { symbol: 'h_2s', label: 'Isentropic exit h', value: h2s, unit: 'kJ/kg', seedExpr: `${h2s} kJ/kg` },
        { symbol: 'eta_t', label: 'Isentropic eff.', value: eta_t, unit: '', seedExpr: `${eta_t}` },
      ];
      const solutionLines = [
        'w_act = eta_t * (h_1 - h_2s) to kJ/kg',
        'W_turb = m_dot * w_act to MW',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Actual Specific Work',
          prompt: 'Apply isentropic efficiency to ideal enthalpy drop.',
          targetVar: 'w_act',
          targetUnit: 'kJ/kg',
          formulaLatex: 'w_a = \\eta_t (h_1 - h_{2s})',
          templateExpr: 'w_act = eta_t * (h_1 - h_2s) to kJ/kg',
          unitHint: 'Actual turbine work is LESS than isentropic work (multiply by η_t).',
          workedHint: `${eta_t} × (${h1} − ${h2s}).`,
        },
        {
          id: 's2',
          title: 'Turbine Shaft Power',
          prompt: 'Multiply by mass flow rate and report in MW.',
          targetVar: 'W_turb',
          targetUnit: 'MW',
          formulaLatex: '\\dot{W}_t = \\dot{m} w_a',
          templateExpr: 'W_turb = m_dot * w_act to MW',
          unitHint: 'kg/s × kJ/kg = kW; divide by 1,000 for MW.',
          workedHint: `${m_dot} × w_act / 1000.`,
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'W_turb', 'MW');
      return {
        prompt: `Superheated steam enters an adiabatic turbine at ${m_dot} kg/s with enthalpy h₁ = ${h1} kJ/kg. After isentropic expansion to condenser pressure, h₂s = ${h2s} kJ/kg. If the turbine isentropic efficiency is ${(eta_t * 100).toFixed(0)}%, find the actual shaft power output (MW).`,
        findLabel: 'Actual Shaft Power',
        findSymbol: 'Ẇ_t',
        targetValue,
        targetUnit: 'MW',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Turbine work (multiply η)', latex: '\\dot{W}_t = \\dot{m}\\eta_t(h_1 - h_{2s})', isCorrect: true },
          { id: 'f2', label: 'Compressor convention error', latex: '\\dot{W}_t = \\dot{m}(h_1 - h_{2s})/\\eta_t', isCorrect: false },
          { id: 'f3', label: 'Ideal work only', latex: '\\dot{W}_s = \\dot{m}(h_1 - h_{2s})', isCorrect: false },
          { id: 'f4', label: 'Inverted enthalpy', latex: 'w = h_{2s} - h_1', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\dot{W}_t = \\dot{m} \\eta_t (h_1 - h_{2s})',
        coachedNotes: [
          'Expanders/turbines produce LESS work when irreversible → multiply by η_t.',
          'Recall 1 kJ/s = 1 kW, and 1,000 kW = 1 MW.',
        ],
        diagramParams: { m_dot: `${m_dot} kg/s`, h1: `${h1} kJ/kg`, h2s: `${h2s} kJ/kg`, eta: `${(eta_t * 100).toFixed(0)}%` },
      };
    },
  },

  // 6. TFS III.D Ideal Rankine Cycle Efficiency
  {
    id: 'tfs-rankine-cycle',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-III',
    subtopicId: 'TFS-III-D',
    subtopicCode: 'III.D',
    conceptTags: ['thermo'],
    difficulty: 'Standard',
    title: 'Rankine Cycle Thermal Efficiency',
    unitSystem: 'SI',
    diagramKind: 'rankine-cycle',
    build: (seed) => {
      const rng = createRng(seed);
      const h1 = pickInt(rng, 190, 220, 10);
      const P_boiler = pickChoice(rng, [6000, 8000, 10000]);
      const h3 = pickInt(rng, 3250, 3450, 50);
      const h4 = pickInt(rng, 2150, 2350, 50);
      const v1 = 0.00101;

      const givens = [
        { symbol: 'h_1', label: 'Pump inlet h₁', value: h1, unit: 'kJ/kg', seedExpr: `${h1} kJ/kg` },
        { symbol: 'dP_p', label: 'Boiler pressure rise', value: P_boiler, unit: 'kPa', seedExpr: `${P_boiler} kPa` },
        { symbol: 'v_1', label: 'Liquid spec. vol.', value: v1, unit: 'm^3/kg', seedExpr: `${v1} m^3/kg` },
        { symbol: 'h_3', label: 'Turbine inlet h₃', value: h3, unit: 'kJ/kg', seedExpr: `${h3} kJ/kg` },
        { symbol: 'h_4', label: 'Turbine exit h₄', value: h4, unit: 'kJ/kg', seedExpr: `${h4} kJ/kg` },
      ];
      const solutionLines = [
        'w_pump = v_1 * dP_p to kJ/kg',
        'w_net = (h_3 - h_4) - w_pump to kJ/kg',
        'q_in = h_3 - (h_1 + w_pump) to kJ/kg',
        'eta_pct = (w_net / q_in) * 100',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Isentropic Pump Work',
          prompt: 'Compute specific pump work w_p = v₁·ΔP in kJ/kg.',
          targetVar: 'w_pump',
          targetUnit: 'kJ/kg',
          formulaLatex: 'w_p \\approx v_1 (P_2 - P_1)',
          templateExpr: 'w_pump = v_1 * dP_p to kJ/kg',
          unitHint: 'm³/kg × kPa = kJ/kg directly!',
          workedHint: `${v1} × ${P_boiler}.`,
        },
        {
          id: 's2',
          title: 'Net Specific Work',
          prompt: 'Subtract pump work from turbine work.',
          targetVar: 'w_net',
          targetUnit: 'kJ/kg',
          formulaLatex: 'w_{\\text{net}} = (h_3 - h_4) - w_p',
          templateExpr: 'w_net = (h_3 - h_4) - w_pump to kJ/kg',
          unitHint: 'State 2 enthalpy is h₂ = h₁ + w_p.',
          workedHint: `(${h3} − ${h4}) − w_pump.`,
        },
        {
          id: 's3',
          title: 'Thermal Efficiency (%)',
          prompt: 'Compute cycle efficiency as a percentage.',
          targetVar: 'eta_pct',
          targetUnit: '',
          formulaLatex: '\\eta_{\\text{th}} = \\frac{w_{\\text{net}}}{h_3 - h_2} \\times 100\\%',
          templateExpr: 'eta_pct = (w_net / (h_3 - (h_1 + w_pump))) * 100',
          unitHint: 'Multiply decimal efficiency by 100 to report %.',
          workedHint: '(w_net / q_in) × 100.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'eta_pct', '');
      return {
        prompt: `An ideal Rankine cycle operates with pump inlet h₁ = ${h1} kJ/kg (v₁ = ${v1} m³/kg), pressure rise ΔP = ${P_boiler.toLocaleString()} kPa, turbine inlet h₃ = ${h3} kJ/kg, and turbine exit h₄ = ${h4} kJ/kg. Find the thermal efficiency (%).`,
        findLabel: 'Thermal Efficiency',
        findSymbol: 'η_th (%)',
        targetValue,
        targetUnit: '',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Rankine net work / heat input', latex: '\\eta = \\frac{(h_3-h_4)-v_1\\Delta P}{h_3-(h_1+v_1\\Delta P)}', isCorrect: true },
          { id: 'f2', label: 'Added pump work error', latex: 'w_{\\text{net}} = w_t + w_p', isCorrect: false },
          { id: 'f3', label: 'Carnot ratio', latex: '\\eta = 1 - T_L/T_H', isCorrect: false },
          { id: 'f4', label: 'Back-work ratio', latex: 'BWR = w_p/w_t', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'w_p = v_1\\Delta P, \\quad \\eta_{\\text{th}} = \\frac{(h_3-h_4)-w_p}{h_3-(h_1+w_p)}',
        coachedNotes: [
          'Pump work is typically small (~6–10 kJ/kg) compared to turbine work (~1,100 kJ/kg).',
          'Express final answer as percentage (e.g., `36.8`, not `0.368`).',
        ],
        diagramParams: { h1, h3, h4, P_boiler: `${P_boiler / 1000} MPa` },
      };
    },
  },

  // 7. TFS I.C / II.D Compressible Air Mach & Stagnation Temp
  {
    id: 'tfs-mach-stagnation',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-I',
    subtopicId: 'TFS-I-C',
    subtopicCode: 'I.C',
    conceptTags: ['fluids', 'thermo'],
    difficulty: 'Standard',
    title: 'Compressible Air Mach & Stagnation Temp',
    unitSystem: 'SI',
    diagramKind: 'duct-mach',
    build: (seed) => {
      const rng = createRng(seed);
      const T_c = pickInt(rng, 10, 45, 5);
      const V_ms = pickInt(rng, 160, 280, 20);
      const k_gas = 1.4;

      const givens = [
        { symbol: 'T_stat', label: 'Static temp', value: T_c, unit: 'degC', seedExpr: `${T_c} degC` },
        { symbol: 'V_air', label: 'Air velocity', value: V_ms, unit: 'm/s', seedExpr: `${V_ms} m/s` },
        { symbol: 'k_gas', label: 'Specific heat ratio', value: k_gas, unit: '', seedExpr: `${k_gas}` },
      ];
      const solutionLines = [
        'T_abs = T_stat to K',
        'c_snd = sqrt(k_gas * R_air_si * T_abs) to m/s',
        'Ma = V_air / c_snd',
        'T_0 = T_abs * (1 + ((k_gas - 1) / 2) * Ma^2) to K',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Local Speed of Sound',
          prompt: 'Convert static temp to Kelvin and calculate speed of sound c.',
          targetVar: 'c_snd',
          targetUnit: 'm/s',
          formulaLatex: 'c = \\sqrt{k R T}',
          templateExpr: 'c_snd = sqrt(k_gas * R_air_si * (T_stat to K)) to m/s',
          unitHint: 'Use absolute temperature K (= °C + 273.15) and R_air = 287 J/(kg·K).',
          workedHint: `√(1.4 × 287 × (${T_c} + 273.15)).`,
        },
        {
          id: 's2',
          title: 'Mach Number',
          prompt: 'Calculate Mach number Ma = V / c.',
          targetVar: 'Ma',
          targetUnit: '',
          formulaLatex: 'M = \\frac{V}{c}',
          templateExpr: 'Ma = V_air / c_snd',
          unitHint: 'Ma is dimensionless.',
          workedHint: `${V_ms} / c_snd.`,
        },
        {
          id: 's3',
          title: 'Stagnation Temperature (K)',
          prompt: 'Compute total/stagnation temperature T₀ in Kelvin.',
          targetVar: 'T_0',
          targetUnit: 'K',
          formulaLatex: 'T_0 = T \\left(1 + \\frac{k-1}{2}M^2\\right)',
          templateExpr: 'T_0 = (T_stat to K) * (1 + ((k_gas - 1) / 2) * Ma^2) to K',
          unitHint: 'Stagnation temperature must always exceed static temperature.',
          workedHint: 'For air (k=1.4), (k-1)/2 = 0.2.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'T_0', 'K');
      return {
        prompt: `Air (k = 1.4, R = 0.287 kJ/(kg·K)) flows through an insulated duct at a velocity of ${V_ms} m/s and a static temperature of ${T_c}°C. Calculate the stagnation (total) temperature T₀ in Kelvin.`,
        findLabel: 'Stagnation Temperature',
        findSymbol: 'T₀',
        targetValue,
        targetUnit: 'K',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Isentropic stagnation temperature', latex: 'T_0 = T\\left(1 + \\frac{k-1}{2}M^2\\right)', isCorrect: true },
          { id: 'f2', label: 'Missing square on M', latex: 'T_0 = T(1 + 0.2 M)', isCorrect: false },
          { id: 'f3', label: 'Uses °C instead of K', latex: 'T_0 = T_{\\text{C}}(1 + 0.2M^2)', isCorrect: false },
          { id: 'f4', label: 'Pressure exponent applied', latex: 'T_0 = T(1+0.2M^2)^{3.5}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'c = \\sqrt{kRT}, \\; M = \\frac{V}{c}, \\; T_0 = T\\left(1 + \\frac{k-1}{2}M^2\\right)',
        coachedNotes: [
          'Always convert Celsius to Kelvin BEFORE taking √(kRT) or multiplying by (1 + 0.2 M²).',
        ],
        diagramParams: { V_air: `${V_ms} m/s`, T_stat: `${T_c}°C` },
      };
    },
  },

  // 8. TFS IV.B Cooling Tower Makeup Water
  {
    id: 'tfs-cooling-tower',
    examId: 'TFS',
    knowledgeAreaId: 'TFS-IV',
    subtopicId: 'TFS-IV-B',
    subtopicCode: 'IV.B',
    conceptTags: ['fluids', 'heat-transfer'],
    difficulty: 'Core',
    title: 'Cooling Tower Makeup Water Flow',
    unitSystem: 'USCS',
    diagramKind: 'cooling-tower',
    build: (seed) => {
      const rng = createRng(seed);
      const Q_circ = pickInt(rng, 1000, 3000, 250);
      const range_F = pickInt(rng, 8, 14, 2);
      const COC = pickChoice(rng, [4, 5, 6]);

      const givens = [
        { symbol: 'Q_circ', label: 'Circulating flow', value: Q_circ, unit: 'gpm', seedExpr: `${Q_circ} gpm` },
        { symbol: 'dT_rng', label: 'Cooling range', value: range_F, unit: 'dF', seedExpr: `${range_F} dF` },
        { symbol: 'COC', label: 'Cycles of conc.', value: COC, unit: '', seedExpr: `${COC}` },
      ];
      const solutionLines = [
        'E_evap = 0.00085 * Q_circ * (dT_rng / 1 dF) to gpm',
        'B_blow = E_evap / (COC - 1) to gpm',
        'M_total = E_evap + B_blow to gpm',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Evaporation Rate',
          prompt: 'Estimate water evaporated using 0.00085 × GPM × ΔT.',
          targetVar: 'E_evap',
          targetUnit: 'gpm',
          formulaLatex: 'E = 0.00085 \\cdot Q_{\\text{circ}} \\cdot \\Delta T',
          templateExpr: 'E_evap = 0.00085 * Q_circ * (dT_rng / 1 dF) to gpm',
          unitHint: 'Rule of thumb: ~0.85%–1% evaporation per 10°F range.',
          workedHint: `0.00085 × ${Q_circ} × ${range_F}.`,
        },
        {
          id: 's2',
          title: 'Blowdown Rate',
          prompt: 'Find blowdown (bleed) needed to maintain cycles of concentration.',
          targetVar: 'B_blow',
          targetUnit: 'gpm',
          formulaLatex: 'B = \\frac{E}{\\text{COC} - 1}',
          templateExpr: 'B_blow = E_evap / (COC - 1) to gpm',
          unitHint: 'With zero drift, denominator is (COC − 1), not COC.',
          workedHint: `E_evap / (${COC} − 1).`,
        },
        {
          id: 's3',
          title: 'Total Makeup Water',
          prompt: 'Add evaporation and blowdown (gpm).',
          targetVar: 'M_total',
          targetUnit: 'gpm',
          formulaLatex: 'M = E + B',
          templateExpr: 'M_total = E_evap + B_blow to gpm',
          unitHint: 'Alternatively M = E × COC / (COC − 1).',
          workedHint: 'E_evap + B_blow.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'M_total', 'gpm');
      return {
        prompt: `An open cooling tower circulates ${Q_circ.toLocaleString()} gpm of condenser water through a ${range_F}°F cooling range. Operating at ${COC} cycles of concentration with negligible drift, estimate the required makeup water flow rate (gpm) using E = 0.00085·Q·ΔT.`,
        findLabel: 'Makeup Water Rate',
        findSymbol: 'M',
        targetValue,
        targetUnit: 'gpm',
        tolerancePct: 2.0,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Makeup with cycles of concentration', latex: 'M = E\\frac{\\text{COC}}{\\text{COC}-1}', isCorrect: true },
          { id: 'f2', label: 'Blowdown = E / COC error', latex: 'B = \\frac{E}{\\text{COC}}', isCorrect: false },
          { id: 'f3', label: 'Evaporation only', latex: 'M = E', isCorrect: false },
          { id: 'f4', label: 'Range squared error', latex: 'E = 0.00085 Q \\Delta T^2', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'E = 0.00085 Q \\Delta T, \\; B = \\frac{E}{\\text{COC}-1}, \\; M = E + B',
        coachedNotes: [
          'Always verify whether drift loss is neglected or specified as a % of circulating flow.',
        ],
        diagramParams: { Q_circ: `${Q_circ} gpm`, range: `${range_F}°F`, COC },
      };
    },
  },
];
