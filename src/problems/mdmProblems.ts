import { createRng, pickChoice, pickDecimal, pickInt, solveTemplateSpec } from './generator';
import type { ParameterizedProblemTemplate } from './types';

export const MDM_PROBLEMS: ParameterizedProblemTemplate[] = [
  // 1. MDM II.F Combined Axial + Bending Stress
  {
    id: 'mdm-eccentric-bracket',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-II',
    subtopicId: 'MDM-II-F',
    subtopicCode: 'II.F',
    conceptTags: ['structures'],
    difficulty: 'Standard',
    title: 'Eccentric Bracket Combined Stress',
    unitSystem: 'USCS',
    diagramKind: 'eccentric-bracket',
    build: (seed) => {
      const rng = createRng(seed);
      const F_load = pickInt(rng, 12, 32, 4) * 1000;
      const e_ecc = pickDecimal(rng, 2.5, 5.5, 0.5, 1);
      const b_w = pickDecimal(rng, 1.5, 3.0, 0.5, 1);
      const h_d = pickDecimal(rng, 4.0, 6.0, 0.5, 1);

      const givens = [
        { symbol: 'F_load', label: 'Tensile load', value: F_load, unit: 'lbf', seedExpr: `${F_load} lbf` },
        { symbol: 'e_ecc', label: 'Eccentricity', value: e_ecc, unit: 'in', seedExpr: `${e_ecc} in` },
        { symbol: 'b_w', label: 'Width', value: b_w, unit: 'in', seedExpr: `${b_w} in` },
        { symbol: 'h_d', label: 'Depth', value: h_d, unit: 'in', seedExpr: `${h_d} in` },
      ];
      const solutionLines = [
        'A_sec = b_w * h_d to in^2',
        'I_xx = b_w * h_d^3 / 12 to in^4',
        'M_ecc = F_load * e_ecc to lbf*in',
        'sigma_ax = F_load / A_sec to ksi',
        'sigma_b = M_ecc * (h_d / 2) / I_xx to ksi',
        'sigma_max = sigma_ax + sigma_b to ksi',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Cross-Section Area',
          prompt: 'Calculate the rectangular cross-sectional area A.',
          targetVar: 'A_sec',
          targetUnit: 'in^2',
          formulaLatex: 'A = b \\cdot h',
          templateExpr: 'A_sec = b_w * h_d to in^2',
          unitHint: 'Keep both dimensions in inches so A is in in².',
          workedHint: `Multiply ${b_w} in × ${h_d} in.`,
        },
        {
          id: 's2',
          title: 'Second Moment of Area',
          prompt: 'Compute bending inertia I about the neutral axis.',
          targetVar: 'I_xx',
          targetUnit: 'in^4',
          formulaLatex: 'I = \\frac{b h^3}{12}',
          templateExpr: 'I_xx = b_w * h_d^3 / 12 to in^4',
          unitHint: 'Depth h (parallel to the eccentricity offset) is cubed.',
          workedHint: `(${b_w}) × (${h_d})³ / 12.`,
        },
        {
          id: 's3',
          title: 'Maximum Tensile Stress',
          prompt: 'Superpose axial tensile stress and peak bending tensile stress.',
          targetVar: 'sigma_max',
          targetUnit: 'ksi',
          formulaLatex: '\\sigma_{\\max} = \\frac{F}{A} + \\frac{(F e)(h/2)}{I}',
          templateExpr: 'sigma_max = (F_load / A_sec) + ((F_load * e_ecc) * (h_d / 2) / I_xx) to ksi',
          unitHint: 'Divide psi by 1,000 to report stress in ksi.',
          workedHint: 'Add σ_ax and σ_b since eccentricity puts one edge in extra tension.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'sigma_max', 'ksi');
      return {
        prompt: `A rectangular steel bar (${b_w} in wide × ${h_d} in deep) carries a tensile force of ${F_load.toLocaleString()} lbf offset by an eccentricity of ${e_ecc} in from its centroidal axis along the depth direction. Determine the maximum normal tensile stress in the bar (ksi).`,
        findLabel: 'Max Normal Tensile Stress',
        findSymbol: 'σ_max',
        targetValue,
        targetUnit: 'ksi',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Combined axial + bending', latex: '\\sigma_{\\max} = \\frac{F}{A} + \\frac{Mc}{I}', isCorrect: true },
          { id: 'f2', label: 'Axial stress only', latex: '\\sigma = \\frac{F}{A}', isCorrect: false },
          { id: 'f3', label: 'Torsional shear', latex: '\\tau = \\frac{Tr}{J}', isCorrect: false },
          { id: 'f4', label: 'Incorrect c/I term', latex: '\\sigma = \\frac{F}{A} + \\frac{M}{I}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\sigma_{\\max} = \\frac{F}{A} + \\frac{Fe(h/2)}{bh^3/12}',
        coachedNotes: [
          'Replace the eccentric load with a centroidal force F plus a bending moment M = F·e.',
          'The critical fiber is distance c = h/2 from the neutral axis on the tensile side.',
        ],
        diagramParams: { F_load: `${(F_load / 1000).toFixed(0)} kip`, e_ecc: `${e_ecc} in`, b_w: `${b_w} in`, h_d: `${h_d} in` },
      };
    },
  },

  // 2. MDM II.D Euler Column Buckling
  {
    id: 'mdm-euler-column',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-II',
    subtopicId: 'MDM-II-D',
    subtopicCode: 'II.D',
    conceptTags: ['structures'],
    difficulty: 'Core',
    title: 'Euler Critical Buckling Load',
    unitSystem: 'USCS',
    diagramKind: 'column-buckling',
    build: (seed) => {
      const rng = createRng(seed);
      const d_col = pickDecimal(rng, 2.0, 3.5, 0.25, 2);
      const L_ft = pickInt(rng, 8, 16, 2);
      const endCond = pickChoice(rng, [
        { name: 'pinned-pinned', K: 1.0 },
        { name: 'fixed-pinned', K: 0.7 },
        { name: 'fixed-fixed', K: 0.5 },
      ]);
      const E_ksi = 29000;

      const givens = [
        { symbol: 'D_col', label: 'Solid rod dia.', value: d_col, unit: 'in', seedExpr: `${d_col} in` },
        { symbol: 'L_col', label: 'Unbraced length', value: L_ft, unit: 'ft', seedExpr: `${L_ft} ft` },
        { symbol: 'K_eff', label: `End factor (${endCond.name})`, value: endCond.K, unit: '', seedExpr: `${endCond.K}` },
        { symbol: 'E_mod', label: 'Steel modulus', value: E_ksi, unit: 'ksi', seedExpr: `${E_ksi} ksi` },
      ];
      const solutionLines = [
        'I_min = pi * D_col^4 / 64 to in^4',
        'L_eff = K_eff * L_col to in',
        'P_cr = pi^2 * E_mod * I_min / L_eff^2 to kip',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Circular Moment of Inertia',
          prompt: 'Find the minimum area moment of inertia I for the solid round column.',
          targetVar: 'I_min',
          targetUnit: 'in^4',
          formulaLatex: 'I = \\frac{\\pi d^4}{64}',
          templateExpr: 'I_min = pi * D_col^4 / 64 to in^4',
          unitHint: 'Use πd⁴/64 (NOT polar moment πd⁴/32).',
          workedHint: `π × (${d_col})⁴ / 64.`,
        },
        {
          id: 's2',
          title: 'Effective Length',
          prompt: 'Convert length to inches and multiply by the end-condition factor K.',
          targetVar: 'L_eff',
          targetUnit: 'in',
          formulaLatex: 'L_{\\text{eff}} = K L',
          templateExpr: 'L_eff = K_eff * L_col to in',
          unitHint: 'Convert ft to in (×12) before squaring!',
          workedHint: `${endCond.K} × ${L_ft} ft × 12 in/ft.`,
        },
        {
          id: 's3',
          title: 'Euler Critical Load',
          prompt: 'Compute the theoretical Euler buckling load P_cr in kips.',
          targetVar: 'P_cr',
          targetUnit: 'kip',
          formulaLatex: 'P_{\\text{cr}} = \\frac{\\pi^2 E I}{(KL)^2}',
          templateExpr: 'P_cr = pi^2 * E_mod * I_min / L_eff^2 to kip',
          unitHint: 'ksi × in⁴ / in² directly gives kip.',
          workedHint: 'Substitute E = 29,000 ksi, I_min, and L_eff in inches.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'P_cr', 'kip');
      return {
        prompt: `A solid circular structural steel column (E = 29,000 ksi) has a diameter of ${d_col} in and an unbraced length of ${L_ft} ft. With ${endCond.name} end supports (K = ${endCond.K}), find the theoretical Euler critical buckling load in kips.`,
        findLabel: 'Critical Buckling Load',
        findSymbol: 'P_cr',
        targetValue,
        targetUnit: 'kip',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Euler critical load', latex: 'P_{\\text{cr}} = \\frac{\\pi^2 E I}{(KL)^2}', isCorrect: true },
          { id: 'f2', label: 'Missing K factor', latex: 'P_{\\text{cr}} = \\frac{\\pi^2 E I}{L^2}', isCorrect: false },
          { id: 'f3', label: 'Linear L term error', latex: 'P_{\\text{cr}} = \\frac{\\pi^2 E I}{KL}', isCorrect: false },
          { id: 'f4', label: 'Yielding load', latex: 'P_y = S_y A', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'P_{\\text{cr}} = \\frac{\\pi^2 E (\\pi d^4 / 64)}{(K L)^2}',
        coachedNotes: [
          `For ${endCond.name} boundary conditions, effective length factor K = ${endCond.K}.`,
          'Always convert column length from feet to inches to match E (ksi) and I (in⁴).',
        ],
        diagramParams: { D_col: `${d_col} in`, L_ft: `${L_ft} ft`, K_eff: `K = ${endCond.K}`, cond: endCond.name },
      };
    },
  },

  // 3. MDM II.E / IV.D Power Shaft Torsional Shear
  {
    id: 'mdm-power-shaft',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-IV',
    subtopicId: 'MDM-IV-D',
    subtopicCode: 'IV.D',
    conceptTags: ['machines', 'structures'],
    difficulty: 'Core',
    title: 'Transmission Shaft Torsional Shear',
    unitSystem: 'USCS',
    diagramKind: 'power-shaft',
    build: (seed) => {
      const rng = createRng(seed);
      const P_hp = pickInt(rng, 20, 120, 10);
      const N_rpm = pickChoice(rng, [900, 1150, 1750, 3450]);
      const D_sh = pickDecimal(rng, 1.25, 2.5, 0.25, 2);

      const givens = [
        { symbol: 'P_hp', label: 'Power', value: P_hp, unit: 'hp', seedExpr: `${P_hp} hp` },
        { symbol: 'N_rpm', label: 'Shaft speed', value: N_rpm, unit: 'rpm', seedExpr: `${N_rpm} rpm` },
        { symbol: 'D_sh', label: 'Shaft diameter', value: D_sh, unit: 'in', seedExpr: `${D_sh} in` },
      ];
      const solutionLines = [
        'T_sh = P_hp / N_rpm to lbf*in',
        'J_pol = pi * D_sh^4 / 32 to in^4',
        'tau_max = T_sh * (D_sh / 2) / J_pol to ksi',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Transmitted Torque',
          prompt: 'Convert transmitted horsepower and speed to shaft torque (lbf·in).',
          targetVar: 'T_sh',
          targetUnit: 'lbf*in',
          formulaLatex: 'T = \\frac{63{,}025 \\cdot P_{\\text{hp}}}{N_{\\text{rpm}}}',
          templateExpr: 'T_sh = P_hp / N_rpm to lbf*in',
          unitHint: 'Remember 63,025 gives lbf·in (whereas 5,252 gives lbf·ft).',
          workedHint: `63,025 × ${P_hp} / ${N_rpm}.`,
        },
        {
          id: 's2',
          title: 'Polar Moment of Inertia',
          prompt: 'Compute J for a solid circular shaft.',
          targetVar: 'J_pol',
          targetUnit: 'in^4',
          formulaLatex: 'J = \\frac{\\pi d^4}{32}',
          templateExpr: 'J_pol = pi * D_sh^4 / 32 to in^4',
          unitHint: 'Solid shaft J uses denominator 32 (twice I = πd⁴/64).',
          workedHint: `π × (${D_sh})⁴ / 32.`,
        },
        {
          id: 's3',
          title: 'Peak Torsional Shear Stress',
          prompt: 'Calculate maximum surface shear stress in ksi.',
          targetVar: 'tau_max',
          targetUnit: 'ksi',
          formulaLatex: '\\tau_{\\max} = \\frac{T (d/2)}{J} = \\frac{16 T}{\\pi d^3}',
          templateExpr: 'tau_max = T_sh * (D_sh / 2) / J_pol to ksi',
          unitHint: 'Multiply by outer radius d/2, not diameter d.',
          workedHint: 'Check: τ_max = 16·T_sh / (π·D_sh³) in psi, then ÷1000 for ksi.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'tau_max', 'ksi');
      return {
        prompt: `A solid circular drive shaft of diameter ${D_sh} in transmits ${P_hp} hp continuously at ${N_rpm} rpm. Neglecting bending and stress concentrations, determine the maximum torsional shear stress (ksi) in the shaft.`,
        findLabel: 'Max Torsional Shear Stress',
        findSymbol: 'τ_max',
        targetValue,
        targetUnit: 'ksi',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Solid shaft torsion', latex: '\\tau = \\frac{16T}{\\pi d^3}', isCorrect: true },
          { id: 'f2', label: 'Bending flexure', latex: '\\sigma = \\frac{32M}{\\pi d^3}', isCorrect: false },
          { id: 'f3', label: 'Using radius instead of diameter', latex: '\\tau = \\frac{Td}{J}', isCorrect: false },
          { id: 'f4', label: 'Hollow shaft error', latex: '\\tau = \\frac{T}{A}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'T = \\frac{P}{\\omega}, \\quad \\tau_{\\max} = \\frac{16T}{\\pi d^3}',
        coachedNotes: [
          'This workbench understands `hp` and `rpm` directly, so `P_hp / N_rpm to lbf*in` matches 63,025·hp/rpm.',
          'Outer fiber radius is D_sh / 2.',
        ],
        diagramParams: { P_hp: `${P_hp} hp`, N_rpm: `${N_rpm} rpm`, D_sh: `${D_sh} in` },
      };
    },
  },

  // 4. MDM III.C Bolted Joint Direct + Eccentric Shear
  {
    id: 'mdm-bolted-joint',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-III',
    subtopicId: 'MDM-III-C',
    subtopicCode: 'III.C',
    conceptTags: ['structures', 'machines'],
    difficulty: 'Challenge',
    title: 'Eccentrically Loaded 4-Bolt Shear Pattern',
    unitSystem: 'USCS',
    diagramKind: 'bolted-joint',
    build: (seed) => {
      const rng = createRng(seed);
      const F_load = pickInt(rng, 6, 16, 2) * 1000;
      const e_arm = pickInt(rng, 8, 16, 2);
      const s_pitch = pickChoice(rng, [4, 5, 6]);
      const d_bolt = pickChoice(rng, [0.5, 0.625, 0.75]);

      const givens = [
        { symbol: 'F_load', label: 'Downward load', value: F_load, unit: 'lbf', seedExpr: `${F_load} lbf` },
        { symbol: 'e_arm', label: 'Moment arm', value: e_arm, unit: 'in', seedExpr: `${e_arm} in` },
        { symbol: 's_pitch', label: 'Bolt grid spacing', value: s_pitch, unit: 'in', seedExpr: `${s_pitch} in` },
        { symbol: 'd_bolt', label: 'Bolt shank dia.', value: d_bolt, unit: 'in', seedExpr: `${d_bolt} in` },
      ];
      const solutionLines = [
        'V_dir = F_load / 4 to lbf',
        'r_bolt = sqrt((s_pitch / 2)^2 + (s_pitch / 2)^2) to in',
        'V_sec = (F_load * e_arm) * r_bolt / (4 * r_bolt^2) to lbf',
        'V_tot = sqrt((V_dir + V_sec * 0.70710678)^2 + (V_sec * 0.70710678)^2) to lbf',
        'A_bolt = pi * d_bolt^2 / 4 to in^2',
        'tau_bolt = V_tot / A_bolt to ksi',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Direct Shear per Bolt',
          prompt: 'Divide vertical load equally across the 4 identical bolts.',
          targetVar: 'V_dir',
          targetUnit: 'lbf',
          formulaLatex: 'V\' = \\frac{F}{4}',
          templateExpr: 'V_dir = F_load / 4 to lbf',
          unitHint: 'All 4 bolts resist the downward shear equally.',
          workedHint: `${F_load} / 4.`,
        },
        {
          id: 's2',
          title: 'Secondary Torsional Shear',
          prompt: 'Find moment-induced shear on each corner bolt.',
          targetVar: 'V_sec',
          targetUnit: 'lbf',
          formulaLatex: 'V\'\' = \\frac{(F \\cdot e) r}{4 r^2}',
          templateExpr: 'V_sec = (F_load * e_arm) * (s_pitch * 0.70710678) / (4 * (s_pitch * 0.70710678)^2) to lbf',
          unitHint: 'On a square grid of spacing s, radial distance r = s/√2.',
          workedHint: 'Note r cancels into M / (4r).',
        },
        {
          id: 's3',
          title: 'Critical Bolt Shear Stress',
          prompt: 'Combine V′ and V″ vectorially on the right-hand critical bolt and divide by bolt area.',
          targetVar: 'tau_bolt',
          targetUnit: 'ksi',
          formulaLatex: '\\tau_{\\text{bolt}} = \\frac{\\sqrt{(V\' + V\'\'_y)^2 + (V\'\'_x)^2}}{\\pi d_b^2 / 4}',
          templateExpr: 'tau_bolt = V_tot / (pi * d_bolt^2 / 4) to ksi',
          unitHint: 'Right-hand bolts add downward component V″·cos(45°) to V′.',
          workedHint: 'Use the Pythagorean resultant V_tot divided by bolt shank area.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'tau_bolt', 'ksi');
      return {
        prompt: `A bracket is fastened by four ${d_bolt}-in diameter bolts arranged in a ${s_pitch} in × ${s_pitch} in square pattern. A vertical downward load of ${F_load.toLocaleString()} lbf acts at an eccentricity of ${e_arm} in to the right of the bolt group centroid. Find the single-shear stress (ksi) in the most heavily loaded bolt shank.`,
        findLabel: 'Critical Bolt Shear Stress',
        findSymbol: 'τ_bolt',
        targetValue,
        targetUnit: 'ksi',
        tolerancePct: 2.0,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Vector sum direct + torsional shear', latex: 'V_{\\max} = |\\vec{V}\' + \\vec{V}\'\'|', isCorrect: true },
          { id: 'f2', label: 'Scalar addition only', latex: 'V = V\' + V\'\'', isCorrect: false },
          { id: 'f3', label: 'Direct shear only', latex: '\\tau = \\frac{F}{4 A_b}', isCorrect: false },
          { id: 'f4', label: 'Double shear area', latex: '\\tau = \\frac{V_{\\max}}{2 A_b}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'V_{\\text{tot}} = \\sqrt{(V\' + V\'\'\\cos 45^\\circ)^2 + (V\'\'\\sin 45^\\circ)^2}',
        coachedNotes: [
          'The centroid lies at the center of the square pattern.',
          'The clockwise moment adds downward shear components to the two right-hand bolts.',
        ],
        diagramParams: { F_load: `${(F_load / 1000).toFixed(0)} kip`, e_arm: `${e_arm} in`, s_pitch: `${s_pitch} in`, d_bolt: `${d_bolt} in` },
      };
    },
  },

  // 5. MDM V.A Thin-Walled Pressure Vessel Von Mises
  {
    id: 'mdm-pressure-vessel',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-V',
    subtopicId: 'MDM-V-A',
    subtopicCode: 'V.A',
    conceptTags: ['structures', 'fluids'],
    difficulty: 'Core',
    title: 'Thin-Walled Vessel von Mises Stress',
    unitSystem: 'SI',
    diagramKind: 'pressure-vessel',
    build: (seed) => {
      const rng = createRng(seed);
      const P_MPa = pickDecimal(rng, 1.2, 4.0, 0.4, 1);
      const D_mm = pickChoice(rng, [600, 800, 1000, 1200]);
      const t_mm = pickChoice(rng, [10, 12, 15, 20]);

      const givens = [
        { symbol: 'P_int', label: 'Internal pressure', value: P_MPa, unit: 'MPa', seedExpr: `${P_MPa} MPa` },
        { symbol: 'D_in', label: 'Inner diameter', value: D_mm, unit: 'mm', seedExpr: `${D_mm} mm` },
        { symbol: 't_wall', label: 'Wall thickness', value: t_mm, unit: 'mm', seedExpr: `${t_mm} mm` },
      ];
      const solutionLines = [
        'sigma_h = P_int * (D_in / 2) / t_wall to MPa',
        'sigma_a = P_int * (D_in / 2) / (2 * t_wall) to MPa',
        'sigma_vm = sqrt(sigma_h^2 - sigma_h * sigma_a + sigma_a^2) to MPa',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Hoop Stress',
          prompt: 'Calculate the circumferential (hoop) stress σ_h.',
          targetVar: 'sigma_h',
          targetUnit: 'MPa',
          formulaLatex: '\\sigma_h = \\frac{p r}{t}',
          templateExpr: 'sigma_h = P_int * (D_in / 2) / t_wall to MPa',
          unitHint: 'Use inner radius r = D/2, not diameter.',
          workedHint: `${P_MPa} × (${D_mm}/2) / ${t_mm}.`,
        },
        {
          id: 's2',
          title: 'Longitudinal Stress',
          prompt: 'Calculate the axial (longitudinal) stress σ_a.',
          targetVar: 'sigma_a',
          targetUnit: 'MPa',
          formulaLatex: '\\sigma_a = \\frac{p r}{2t}',
          templateExpr: 'sigma_a = P_int * (D_in / 2) / (2 * t_wall) to MPa',
          unitHint: 'Longitudinal stress is exactly half the hoop stress.',
          workedHint: 'Divide σ_h by 2.',
        },
        {
          id: 's3',
          title: 'von Mises Equivalent Stress',
          prompt: 'Compute the 2D distortion-energy (von Mises) stress on the outer wall.',
          targetVar: 'sigma_vm',
          targetUnit: 'MPa',
          formulaLatex: '\\sigma\' = \\sqrt{\\sigma_h^2 - \\sigma_h\\sigma_a + \\sigma_a^2}',
          templateExpr: 'sigma_vm = sqrt(sigma_h^2 - sigma_h * sigma_a + sigma_a^2) to MPa',
          unitHint: 'Notice σ′ = (√3 / 2) · σ_h ≈ 0.866 · σ_h for a capped thin cylinder.',
          workedHint: 'Substitute σ_h and σ_a into the 2D von Mises formula.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'sigma_vm', 'MPa');
      return {
        prompt: `A closed-end cylindrical steel air receiver has an inner diameter of ${D_mm} mm and a wall thickness of ${t_mm} mm. At an internal gauge pressure of ${P_MPa} MPa, calculate the von Mises equivalent stress (MPa) at the outer surface.`,
        findLabel: 'von Mises Equivalent Stress',
        findSymbol: "σ'",
        targetValue,
        targetUnit: 'MPa',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Thin-wall + 2D von Mises', latex: '\\sigma\' = \\sqrt{\\sigma_h^2 - \\sigma_h\\sigma_a + \\sigma_a^2}', isCorrect: true },
          { id: 'f2', label: 'Add principal stresses error', latex: '\\sigma\' = \\sigma_h + \\sigma_a', isCorrect: false },
          { id: 'f3', label: 'Missing hoop factor', latex: '\\sigma_h = \\frac{pD}{t}', isCorrect: false },
          { id: 'f4', label: 'Euler buckling', latex: 'P = \\frac{\\pi^2 EI}{L^2}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: '\\sigma_h = \\frac{pr}{t}, \\; \\sigma_a = \\frac{pr}{2t}, \\; \\sigma\' = \\frac{\\sqrt{3}}{2}\\sigma_h',
        coachedNotes: [
          `Check thin-wall validity: r/t = ${((D_mm / 2) / t_mm).toFixed(1)} ≥ 10.`,
          'On the outer wall, radial stress σ_r = 0, so the biaxial von Mises equation applies cleanly.',
        ],
        diagramParams: { P_int: `${P_MPa} MPa`, D_in: `${D_mm} mm`, t_wall: `${t_mm} mm` },
      };
    },
  },

  // 6. MDM V.D Helical Compression Spring
  {
    id: 'mdm-helical-spring',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-V',
    subtopicId: 'MDM-V-D',
    subtopicCode: 'V.D',
    conceptTags: ['machines', 'structures'],
    difficulty: 'Standard',
    title: 'Helical Spring Wahl-Corrected Shear',
    unitSystem: 'USCS',
    diagramKind: 'helical-spring',
    build: (seed) => {
      const rng = createRng(seed);
      const d_wire = pickChoice(rng, [0.125, 0.148, 0.177, 0.207]);
      const D_mean = pickDecimal(rng, 1.0, 1.8, 0.2, 1);
      const F_load = pickInt(rng, 50, 140, 15);
      const N_a = pickInt(rng, 7, 12, 1);

      const givens = [
        { symbol: 'd_wire', label: 'Wire diameter', value: d_wire, unit: 'in', seedExpr: `${d_wire} in` },
        { symbol: 'D_mean', label: 'Mean coil dia.', value: D_mean, unit: 'in', seedExpr: `${D_mean} in` },
        { symbol: 'F_load', label: 'Axial load', value: F_load, unit: 'lbf', seedExpr: `${F_load} lbf` },
        { symbol: 'N_a', label: 'Active coils', value: N_a, unit: '', seedExpr: `${N_a}` },
      ];
      const solutionLines = [
        'C_idx = D_mean / d_wire',
        'K_wahl = (4 * C_idx - 1) / (4 * C_idx - 4) + 0.615 / C_idx',
        'tau_sp = K_wahl * (8 * F_load * D_mean) / (pi * d_wire^3) to ksi',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Spring Index C',
          prompt: 'Compute the dimensionless spring index C = D/d.',
          targetVar: 'C_idx',
          targetUnit: '',
          formulaLatex: 'C = \\frac{D}{d}',
          templateExpr: 'C_idx = D_mean / d_wire',
          unitHint: 'Typical helical springs have C between 4 and 12.',
          workedHint: `${D_mean} / ${d_wire}.`,
        },
        {
          id: 's2',
          title: 'Wahl Correction Factor',
          prompt: 'Calculate the Wahl stress-concentration factor K_w.',
          targetVar: 'K_wahl',
          targetUnit: '',
          formulaLatex: 'K_w = \\frac{4C-1}{4C-4} + \\frac{0.615}{C}',
          templateExpr: 'K_wahl = (4 * C_idx - 1) / (4 * C_idx - 4) + 0.615 / C_idx',
          unitHint: 'K_w is dimensionless and slightly greater than 1.0.',
          workedHint: 'Plug C_idx into both terms and sum.',
        },
        {
          id: 's3',
          title: 'Peak Spring Shear Stress',
          prompt: 'Find maximum torsional + direct shear stress in ksi.',
          targetVar: 'tau_sp',
          targetUnit: 'ksi',
          formulaLatex: '\\tau = K_w \\frac{8 F D}{\\pi d^3}',
          templateExpr: 'tau_sp = K_wahl * (8 * F_load * D_mean) / (pi * d_wire^3) to ksi',
          unitHint: 'Wire diameter d is cubed in the denominator.',
          workedHint: 'Convert psi to ksi (÷1000).',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'tau_sp', 'ksi');
      return {
        prompt: `A helical compression spring has wire diameter d = ${d_wire} in, mean coil diameter D = ${D_mean} in, and ${N_a} active coils. Under an axial load of ${F_load} lbf, determine the Wahl-corrected maximum shear stress (ksi) in the wire.`,
        findLabel: 'Max Shear Stress',
        findSymbol: 'τ_max',
        targetValue,
        targetUnit: 'ksi',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Wahl-corrected spring shear', latex: '\\tau = K_w \\frac{8FD}{\\pi d^3}', isCorrect: true },
          { id: 'f2', label: 'Missing Wahl factor', latex: '\\tau = \\frac{4FD}{\\pi d^3}', isCorrect: false },
          { id: 'f3', label: 'Spring rate formula', latex: 'k = \\frac{Gd^4}{8D^3N_a}', isCorrect: false },
          { id: 'f4', label: 'Axial stress', latex: '\\sigma = \\frac{4F}{\\pi d^2}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'C = D/d, \\; K_w = \\frac{4C-1}{4C-4} + \\frac{0.615}{C}, \\; \\tau = K_w\\frac{8FD}{\\pi d^3}',
        coachedNotes: [
          'The Wahl factor combines curvature and direct transverse shear into one multiplier.',
          'Note that active coil count N_a affects spring rate k and deflection, not peak wire stress.',
        ],
        diagramParams: { d_wire: `${d_wire} in`, D_mean: `${D_mean} in`, F_load: `${F_load} lbf`, N_a },
      };
    },
  },

  // 7. MDM IV.A Compound Spur Gear Train
  {
    id: 'mdm-gear-train',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-IV',
    subtopicId: 'MDM-IV-A',
    subtopicCode: 'IV.A',
    conceptTags: ['machines'],
    difficulty: 'Standard',
    title: 'Compound Spur Gear Output Torque',
    unitSystem: 'SI',
    diagramKind: 'gear-train',
    build: (seed) => {
      const rng = createRng(seed);
      const T_in = pickInt(rng, 25, 75, 5);
      const N2 = pickChoice(rng, [18, 20, 24]);
      const N3 = pickChoice(rng, [54, 60, 72]);
      const N4 = pickChoice(rng, [16, 20]);
      const N5 = pickChoice(rng, [48, 60, 64]);
      const eta_m = pickChoice(rng, [0.96, 0.97, 0.98]);

      const givens = [
        { symbol: 'T_in', label: 'Input torque', value: T_in, unit: 'N*m', seedExpr: `${T_in} N*m` },
        { symbol: 'N_2', label: 'Pinion 2 teeth', value: N2, unit: '', seedExpr: `${N2}` },
        { symbol: 'N_3', label: 'Gear 3 teeth', value: N3, unit: '', seedExpr: `${N3}` },
        { symbol: 'N_4', label: 'Pinion 4 teeth', value: N4, unit: '', seedExpr: `${N4}` },
        { symbol: 'N_5', label: 'Output gear 5 teeth', value: N5, unit: '', seedExpr: `${N5}` },
        { symbol: 'eta_mesh', label: 'Efficiency per mesh', value: eta_m, unit: '', seedExpr: `${eta_m}` },
      ];
      const solutionLines = [
        'GR_tot = (N_3 / N_2) * (N_5 / N_4)',
        'eta_tot = eta_mesh^2',
        'T_out = T_in * GR_tot * eta_tot to N*m',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Overall Gear Ratio',
          prompt: 'Compute total speed reduction ratio (driven / driver teeth).',
          targetVar: 'GR_tot',
          targetUnit: '',
          formulaLatex: 'GR = \\frac{N_3}{N_2} \\cdot \\frac{N_5}{N_4}',
          templateExpr: 'GR_tot = (N_3 / N_2) * (N_5 / N_4)',
          unitHint: 'Driven gear teeth go in the numerator for torque amplification.',
          workedHint: `(${N3}/${N2}) × (${N5}/${N4}).`,
        },
        {
          id: 's2',
          title: 'Total Train Efficiency',
          prompt: 'Combine the two gear-mesh efficiencies.',
          targetVar: 'eta_tot',
          targetUnit: '',
          formulaLatex: '\\eta_{\\text{tot}} = \\eta_m^2',
          templateExpr: 'eta_tot = eta_mesh^2',
          unitHint: 'Two meshing stages multiply efficiencies (not subtract or average).',
          workedHint: `${eta_m}².`,
        },
        {
          id: 's3',
          title: 'Output Shaft Torque',
          prompt: 'Find output torque in N·m.',
          targetVar: 'T_out',
          targetUnit: 'N*m',
          formulaLatex: 'T_{\\text{out}} = T_{\\text{in}} \\cdot GR \\cdot \\eta_{\\text{tot}}',
          templateExpr: 'T_out = T_in * GR_tot * eta_tot to N*m',
          unitHint: 'Efficiency reduces output torque below ideal T_in × GR.',
          workedHint: 'Multiply T_in × GR_tot × eta_tot.',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'T_out', 'N*m');
      return {
        prompt: `A two-stage compound spur gear reducer receives ${T_in} N·m on input pinion 2 (${N2} teeth), meshing with gear 3 (${N3} teeth). Pinion 4 (${N4} teeth) shares a shaft with gear 3 and drives output gear 5 (${N5} teeth). If each mesh is ${(eta_m * 100).toFixed(0)}% efficient, calculate the output shaft torque (N·m).`,
        findLabel: 'Output Shaft Torque',
        findSymbol: 'T_out',
        targetValue,
        targetUnit: 'N*m',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Driven/driver × η²', latex: 'T_{\\text{out}} = T_{\\text{in}}\\frac{N_3 N_5}{N_2 N_4}\\eta^2', isCorrect: true },
          { id: 'f2', label: 'Inverted gear ratio', latex: 'T_{\\text{out}} = T_{\\text{in}}\\frac{N_2 N_4}{N_3 N_5}', isCorrect: false },
          { id: 'f3', label: 'Single mesh loss', latex: 'T_{\\text{out}} = T_{\\text{in}} GR \\cdot \\eta', isCorrect: false },
          { id: 'f4', label: 'Additive gear ratios', latex: 'GR = \\frac{N_3}{N_2} + \\frac{N_5}{N_4}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'T_{\\text{out}} = T_{\\text{in}} \\left(\\frac{N_3 N_5}{N_2 N_4}\\right) \\eta_m^2',
        coachedNotes: [
          'Gears 3 and 4 share a shaft, so they rotate at the exact same speed.',
          'Each gear mesh incurs a separate efficiency factor, so 2 stages give η².',
        ],
        diagramParams: { N2, N3, N4, N5, T_in: `${T_in} N·m` },
      };
    },
  },

  // 8. MDM V.E SDOF Undamped Natural Frequency
  {
    id: 'mdm-sdof-vibration',
    examId: 'MDM',
    knowledgeAreaId: 'MDM-V',
    subtopicId: 'MDM-V-E',
    subtopicCode: 'V.E',
    conceptTags: ['machines'],
    difficulty: 'Core',
    title: 'Machine Mount Natural Frequency',
    unitSystem: 'SI',
    diagramKind: 'sdof-mass',
    build: (seed) => {
      const rng = createRng(seed);
      const m_kg = pickInt(rng, 120, 480, 40);
      const k_one = pickInt(rng, 40, 120, 20);
      const n_iso = pickChoice(rng, [2, 4]);

      const givens = [
        { symbol: 'm_body', label: 'Equipment mass', value: m_kg, unit: 'kg', seedExpr: `${m_kg} kg` },
        { symbol: 'k_iso', label: 'Each isolator stiffness', value: k_one, unit: 'kN/m', seedExpr: `${k_one} kN/m` },
        { symbol: 'n_iso', label: 'Parallel mounts', value: n_iso, unit: '', seedExpr: `${n_iso}` },
      ];
      const solutionLines = [
        'k_eff = n_iso * k_iso to N/m',
        'w_n = sqrt(k_eff / m_body) to s^-1',
        'f_n = w_n / (2 * pi) to Hz',
      ];
      const steps = [
        {
          id: 's1',
          title: 'Effective Stiffness',
          prompt: 'Combine the parallel isolator springs into k_eff (N/m).',
          targetVar: 'k_eff',
          targetUnit: 'N/m',
          formulaLatex: 'k_{\\text{eff}} = n \\cdot k',
          templateExpr: 'k_eff = n_iso * k_iso to N/m',
          unitHint: 'Convert kN/m to N/m (×1,000) before dividing by kg.',
          workedHint: `${n_iso} × ${k_one} kN/m × 1,000.`,
        },
        {
          id: 's2',
          title: 'Circular Natural Frequency',
          prompt: 'Compute ω_n in rad/s (s⁻¹).',
          targetVar: 'w_n',
          targetUnit: 's^-1',
          formulaLatex: '\\omega_n = \\sqrt{\\frac{k_{\\text{eff}}}{m}}',
          templateExpr: 'w_n = sqrt(k_eff / m_body) to s^-1',
          unitHint: '√((N/m)/kg) = √(1/s²) = rad/s.',
          workedHint: 'Take the square root of k_eff / m_body.',
        },
        {
          id: 's3',
          title: 'Natural Frequency (Hz)',
          prompt: 'Convert ω_n to cycles per second (Hz).',
          targetVar: 'f_n',
          targetUnit: 'Hz',
          formulaLatex: 'f_n = \\frac{\\omega_n}{2\\pi}',
          templateExpr: 'f_n = w_n / (2 * pi) to Hz',
          unitHint: 'Divide rad/s by 2π to obtain Hz.',
          workedHint: 'f_n = w_n / (2π).',
        },
      ];
      const { targetValue, resolvedSteps } = solveTemplateSpec(givens, solutionLines, steps, 'f_n', 'Hz');
      return {
        prompt: `A ${m_kg} kg industrial pump skid is supported symmetrically by ${n_iso} identical vertical spring isolators acting in parallel, each with stiffness ${k_one} kN/m. Neglecting damping, calculate the vertical natural frequency (Hz).`,
        findLabel: 'Natural Frequency',
        findSymbol: 'f_n',
        targetValue,
        targetUnit: 'Hz',
        tolerancePct: 1.5,
        givens,
        formulaOptions: [
          { id: 'f1', label: 'Parallel SDOF natural frequency', latex: 'f_n = \\frac{1}{2\\pi}\\sqrt{\\frac{nk}{m}}', isCorrect: true },
          { id: 'f2', label: 'Series spring error', latex: 'k_{\\text{eff}} = k / n', isCorrect: false },
          { id: 'f3', label: 'Forgot 2π conversion', latex: 'f_n = \\sqrt{\\frac{k_{\\text{eff}}}{m}}', isCorrect: false },
          { id: 'f4', label: 'Inverted m/k', latex: 'f_n = \\frac{1}{2\\pi}\\sqrt{\\frac{m}{k}}', isCorrect: false },
        ],
        steps: resolvedSteps,
        solutionLines,
        solutionSummaryLatex: 'k_{\\text{eff}} = n k, \\quad f_n = \\frac{1}{2\\pi}\\sqrt{\\frac{k_{\\text{eff}}}{m}}',
        coachedNotes: [
          'Mounts supporting the same skid load in parallel add stiffnesses directly.',
          'Always convert kN/m → N/m so units cancel cleanly against mass in kg.',
        ],
        diagramParams: { m_body: `${m_kg} kg`, k_iso: `${k_one} kN/m`, n_iso },
      };
    },
  },
];
