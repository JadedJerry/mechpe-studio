export type ExamId = 'MDM' | 'TFS' | 'HVACR';
export type UnitPolicy = 'SI_AND_USCS' | 'USCS_ONLY';
export type UnitSystem = 'USCS' | 'SI';

export type ConceptTag =
  | 'structures'
  | 'fluids'
  | 'thermo'
  | 'heat-transfer'
  | 'machines'
  | 'psychrometrics'
  | 'supportive';

export interface ConceptTagMeta {
  id: ConceptTag;
  label: string;
  shortLabel: string;
}

export interface Subtopic {
  id: string;
  code: string;
  title: string;
  keywords: string[];
}

export interface KnowledgeArea {
  id: string;
  examId: ExamId;
  romanNumeral: string;
  title: string;
  shortTitle: string;
  questionRange: [number, number];
  conceptTags: ConceptTag[];
  subtopics: Subtopic[];
}

export interface ExamSpec {
  id: ExamId;
  name: string;
  shortName: string;
  effectiveDate: string;
  totalQuestions: number;
  examHours: number;
  appointmentHours: number;
  unitPolicy: UnitPolicy;
  defaultCondition: string;
  description: string;
  knowledgeAreas: KnowledgeArea[];
}

export const CONCEPT_TAGS: ConceptTagMeta[] = [
  { id: 'structures', label: 'Structures & Stress', shortLabel: 'Structures' },
  { id: 'fluids', label: 'Fluids & Piping', shortLabel: 'Fluids' },
  { id: 'thermo', label: 'Thermo & Cycles', shortLabel: 'Thermo' },
  { id: 'heat-transfer', label: 'Heat Transfer', shortLabel: 'Heat Transfer' },
  { id: 'machines', label: 'Machines & Vibration', shortLabel: 'Machines' },
  { id: 'psychrometrics', label: 'Psychrometrics & Loads', shortLabel: 'Psychrometrics' },
  { id: 'supportive', label: 'Practice & Codes', shortLabel: 'Supportive' },
];

export const EXAM_SPECS: Record<ExamId, ExamSpec> = {
  MDM: {
    id: 'MDM',
    name: 'Machine Design and Materials',
    shortName: 'Machine Design',
    effectiveDate: 'October 2025',
    totalQuestions: 80,
    examHours: 8,
    appointmentHours: 9,
    unitPolicy: 'SI_AND_USCS',
    defaultCondition: 'Standard conditions unless stated',
    description:
      'Mechanics of materials, mechanical attachments, power transmission, pressure vessels, vibrations, and manufacturing design.',
    knowledgeAreas: [
      {
        id: 'MDM-I',
        examId: 'MDM',
        romanNumeral: 'I',
        title: 'Basic Engineering Practice',
        shortTitle: 'Basic Practice',
        questionRange: [11, 17],
        conceptTags: ['supportive'],
        subtopics: [
          {
            id: 'MDM-I-A',
            code: 'I.A',
            title: 'Engineering Terms, Symbols, and Drawings',
            keywords: ['GD&T', 'orthographic', 'datums', 'section view'],
          },
          {
            id: 'MDM-I-B',
            code: 'I.B',
            title: 'Project Management and Economic Analysis',
            keywords: ['NPV', 'payback', 'critical path', 'engineering economics'],
          },
          {
            id: 'MDM-I-C',
            code: 'I.C',
            title: 'Design Methodology',
            keywords: ['requirements', 'risk assessment', 'FMEA', 'validation'],
          },
          {
            id: 'MDM-I-D',
            code: 'I.D',
            title: 'Physical Properties of Materials',
            keywords: ['yield strength', 'modulus', 'hardness', 'density'],
          },
        ],
      },
      {
        id: 'MDM-II',
        examId: 'MDM',
        romanNumeral: 'II',
        title: 'Mechanics of Materials',
        shortTitle: 'Mechanics',
        questionRange: [17, 26],
        conceptTags: ['structures'],
        subtopics: [
          {
            id: 'MDM-II-A',
            code: 'II.A',
            title: 'Axial Loading',
            keywords: ['tensile', 'compressive', 'elongation', 'stress'],
          },
          {
            id: 'MDM-II-B',
            code: 'II.B',
            title: 'Shear and Transverse Loading',
            keywords: ['VQ/It', 'direct shear', 'transverse shear'],
          },
          {
            id: 'MDM-II-C',
            code: 'II.C',
            title: 'Bending',
            keywords: ['Mc/I', 'section modulus', 'flexure', 'deflection'],
          },
          {
            id: 'MDM-II-D',
            code: 'II.D',
            title: 'Buckling',
            keywords: ['Euler', 'slenderness', 'critical load', 'Johnson'],
          },
          {
            id: 'MDM-II-E',
            code: 'II.E',
            title: 'Torsion',
            keywords: ['Tr/J', 'polar moment', 'angle of twist', 'shear'],
          },
          {
            id: 'MDM-II-F',
            code: 'II.F',
            title: 'Combined Loading',
            keywords: ['Mohr circle', 'principal stress', 'eccentric load'],
          },
          {
            id: 'MDM-II-G',
            code: 'II.G',
            title: 'Static Failure',
            keywords: ['von Mises', 'Tresca', 'brittle', 'factor of safety'],
          },
          {
            id: 'MDM-II-H',
            code: 'II.H',
            title: 'Fatigue Failure',
            keywords: ['Goodman', 'endurance limit', 'Soderberg', 'S-N'],
          },
          {
            id: 'MDM-II-I',
            code: 'II.I',
            title: 'Thermal Stresses and Interference Stresses',
            keywords: ['thermal expansion', 'press fit', 'shrink fit'],
          },
        ],
      },
      {
        id: 'MDM-III',
        examId: 'MDM',
        romanNumeral: 'III',
        title: 'Mechanical Attachments',
        shortTitle: 'Attachments',
        questionRange: [9, 14],
        conceptTags: ['structures', 'machines'],
        subtopics: [
          {
            id: 'MDM-III-A',
            code: 'III.A',
            title: 'Bonds (Welds, Brazing, Adhesives)',
            keywords: ['fillet weld', 'throat', 'chemical bond'],
          },
          {
            id: 'MDM-III-B',
            code: 'III.B',
            title: 'Non-threaded Fasteners',
            keywords: ['pins', 'rivets', 'retaining rings', 'lugs', 'shackles'],
          },
          {
            id: 'MDM-III-C',
            code: 'III.C',
            title: 'Threaded Fasteners',
            keywords: ['bolts', 'screws', 'preload', 'eccentric shear', 'proof load'],
          },
        ],
      },
      {
        id: 'MDM-IV',
        examId: 'MDM',
        romanNumeral: 'IV',
        title: 'Power Transmission',
        shortTitle: 'Power Trans.',
        questionRange: [9, 14],
        conceptTags: ['machines'],
        subtopics: [
          {
            id: 'MDM-IV-A',
            code: 'IV.A',
            title: 'Gears and Gear Trains',
            keywords: ['spur gear', 'train value', 'pitch velocity', 'torque'],
          },
          {
            id: 'MDM-IV-B',
            code: 'IV.B',
            title: 'Bearings',
            keywords: ['L10 life', 'dynamic load rating', 'journal bearing'],
          },
          {
            id: 'MDM-IV-C',
            code: 'IV.C',
            title: 'Belts, Chains, Clutches, Brakes, and Power Screws',
            keywords: ['belt tension', 'lead', 'self-locking', 'clutch'],
          },
          {
            id: 'MDM-IV-D',
            code: 'IV.D',
            title: 'Shafts and Keys',
            keywords: ['torque', 'keyway', 'critical speed', 'power'],
          },
          {
            id: 'MDM-IV-E',
            code: 'IV.E',
            title: 'Motors and Engines',
            keywords: ['efficiency', 'speed-torque', 'brake power'],
          },
        ],
      },
      {
        id: 'MDM-V',
        examId: 'MDM',
        romanNumeral: 'V',
        title: 'Mechanical Components and Assemblies',
        shortTitle: 'Components',
        questionRange: [16, 24],
        conceptTags: ['structures', 'machines', 'fluids'],
        subtopics: [
          {
            id: 'MDM-V-A',
            code: 'V.A',
            title: 'Pressurized Vessels and Piping',
            keywords: ['hoop stress', 'longitudinal stress', 'thin wall', 'thick wall'],
          },
          {
            id: 'MDM-V-B',
            code: 'V.B',
            title: 'Hydraulic and Pneumatic Components',
            keywords: ['cylinder force', 'accumulator', 'Pascal law'],
          },
          {
            id: 'MDM-V-C',
            code: 'V.C',
            title: 'Beams, Trusses, and Frames',
            keywords: ['reactions', 'shear diagram', 'moment diagram', 'truss'],
          },
          {
            id: 'MDM-V-D',
            code: 'V.D',
            title: 'Springs',
            keywords: ['spring rate', 'Wahl factor', 'helical compression'],
          },
          {
            id: 'MDM-V-E',
            code: 'V.E',
            title: 'Vibrating Systems',
            keywords: ['natural frequency', 'damping ratio', 'resonance', 'transmissibility'],
          },
          {
            id: 'MDM-V-F',
            code: 'V.F',
            title: 'Basic Machines and Mechanisms',
            keywords: ['four-bar', 'flywheel', 'kinematics', 'cam'],
          },
          {
            id: 'MDM-V-G',
            code: 'V.G',
            title: 'Basic Mechatronics',
            keywords: ['sensors', 'basic circuits', 'strain gauge', 'controls'],
          },
        ],
      },
      {
        id: 'MDM-VI',
        examId: 'MDM',
        romanNumeral: 'VI',
        title: 'Supportive Knowledge (MDM)',
        shortTitle: 'Supportive',
        questionRange: [8, 12],
        conceptTags: ['supportive'],
        subtopics: [
          {
            id: 'MDM-VI-A',
            code: 'VI.A',
            title: 'Manufacturing Methods',
            keywords: ['machining', 'heat treatment', 'additive', 'forming'],
          },
          {
            id: 'MDM-VI-B',
            code: 'VI.B',
            title: 'Fits and Tolerances',
            keywords: ['clearance', 'interference', 'tolerance stack'],
          },
          {
            id: 'MDM-VI-C',
            code: 'VI.C',
            title: 'Codes and Standards',
            keywords: ['ASME', 'ASTM', 'ANSI', 'OSHA'],
          },
          {
            id: 'MDM-VI-D',
            code: 'VI.D',
            title: 'Computational Methods',
            keywords: ['FEA', 'boundary conditions', 'mesh convergence'],
          },
          {
            id: 'MDM-VI-E',
            code: 'VI.E',
            title: 'Instrumentation, Testing, Inspection, and Quality',
            keywords: ['Cp', 'Cpk', 'NDT', 'calibration'],
          },
          {
            id: 'MDM-VI-F',
            code: 'VI.F',
            title: 'Chemical Processes',
            keywords: ['corrosion', 'oxidation', 'embrittlement', 'galvanic'],
          },
        ],
      },
    ],
  },

  TFS: {
    id: 'TFS',
    name: 'Thermal and Fluid Systems',
    shortName: 'Thermal & Fluids',
    effectiveDate: 'October 2025',
    totalQuestions: 80,
    examHours: 8,
    appointmentHours: 9,
    unitPolicy: 'SI_AND_USCS',
    defaultCondition: 'Sea level unless otherwise noted',
    description:
      'Thermodynamics, fluid mechanics, pipe distribution, pumps, power cycles, heat exchangers, and cooling towers.',
    knowledgeAreas: [
      {
        id: 'TFS-I',
        examId: 'TFS',
        romanNumeral: 'I',
        title: 'Thermal/Fluid Principles',
        shortTitle: 'Principles',
        questionRange: [19, 29],
        conceptTags: ['thermo', 'fluids', 'heat-transfer'],
        subtopics: [
          {
            id: 'TFS-I-A',
            code: 'I.A',
            title: 'Heat Transfer Principles',
            keywords: ['conduction', 'convection', 'radiation', 'thermal resistance'],
          },
          {
            id: 'TFS-I-B',
            code: 'I.B',
            title: 'Thermodynamic Principles',
            keywords: ['steam tables', 'First Law', 'Second Law', 'entropy', 'psychrometrics'],
          },
          {
            id: 'TFS-I-C',
            code: 'I.C',
            title: 'Fluid Principles',
            keywords: ['Bernoulli', 'Moody', 'Mach number', 'shock', 'hydrostatics'],
          },
        ],
      },
      {
        id: 'TFS-II',
        examId: 'TFS',
        romanNumeral: 'II',
        title: 'Fluid Equipment and Distribution Systems',
        shortTitle: 'Fluid Equip.',
        questionRange: [17, 26],
        conceptTags: ['fluids'],
        subtopics: [
          {
            id: 'TFS-II-A',
            code: 'II.A',
            title: 'Piping Components and Connections',
            keywords: ['valves', 'fittings', 'Cv', 'K-factor', 'pressure vessels'],
          },
          {
            id: 'TFS-II-B',
            code: 'II.B',
            title: 'Fluid Distribution Systems',
            keywords: ['Darcy-Weisbach', 'head loss', 'friction factor', 'pipe flow'],
          },
          {
            id: 'TFS-II-C',
            code: 'II.C',
            title: 'Pumps and Fans',
            keywords: ['NPSH', 'affinity laws', 'hydraulic power', 'cavitation'],
          },
          {
            id: 'TFS-II-D',
            code: 'II.D',
            title: 'Compressors, Nozzles, and Diffusers',
            keywords: ['isentropic flow', 'stagnation', 'bleed air', 'compressor'],
          },
        ],
      },
      {
        id: 'TFS-III',
        examId: 'TFS',
        romanNumeral: 'III',
        title: 'Power Systems and Components',
        shortTitle: 'Power Systems',
        questionRange: [17, 26],
        conceptTags: ['thermo'],
        subtopics: [
          {
            id: 'TFS-III-A',
            code: 'III.A',
            title: 'Turbines',
            keywords: ['steam turbine', 'gas turbine', 'isentropic efficiency', 'hydraulic'],
          },
          {
            id: 'TFS-III-B',
            code: 'III.B',
            title: 'Boilers, Steam Generators, and Waste Heat Recovery',
            keywords: ['heat rate', 'boiler efficiency', 'economizer'],
          },
          {
            id: 'TFS-III-C',
            code: 'III.C',
            title: 'Condensers',
            keywords: ['duty', 'surface area', 'cooling water flow'],
          },
          {
            id: 'TFS-III-D',
            code: 'III.D',
            title: 'Power Cycles',
            keywords: ['Rankine', 'Brayton', 'combined cycle', 'CHP', 'combustion'],
          },
        ],
      },
      {
        id: 'TFS-IV',
        examId: 'TFS',
        romanNumeral: 'IV',
        title: 'Cooling/Heating Systems and Components',
        shortTitle: 'Cooling/Heat',
        questionRange: [12, 18],
        conceptTags: ['heat-transfer', 'thermo'],
        subtopics: [
          {
            id: 'TFS-IV-A',
            code: 'IV.A',
            title: 'Heat Exchangers',
            keywords: ['LMTD', 'NTU', 'shell and tube', 'overall U'],
          },
          {
            id: 'TFS-IV-B',
            code: 'IV.B',
            title: 'Cooling Towers',
            keywords: ['approach', 'range', 'drift', 'blowdown', 'makeup water'],
          },
          {
            id: 'TFS-IV-C',
            code: 'IV.C',
            title: 'Refrigeration Cycles and Heat Pumps',
            keywords: ['vapor compression', 'COP', 'absorption', 'thermal storage'],
          },
        ],
      },
      {
        id: 'TFS-V',
        examId: 'TFS',
        romanNumeral: 'V',
        title: 'Supportive Knowledge (TFS)',
        shortTitle: 'Supportive',
        questionRange: [5, 8],
        conceptTags: ['supportive', 'structures'],
        subtopics: [
          {
            id: 'TFS-V-A',
            code: 'V.A',
            title: 'Economic Analysis',
            keywords: ['ROI', 'break-even', 'present worth'],
          },
          {
            id: 'TFS-V-B',
            code: 'V.B',
            title: 'Project Planning and Scheduling',
            keywords: ['Gantt', 'critical path', 'float'],
          },
          {
            id: 'TFS-V-C',
            code: 'V.C',
            title: 'Electrical Concepts',
            keywords: ['three-phase motor', 'kW', 'power factor'],
          },
          {
            id: 'TFS-V-D',
            code: 'V.D',
            title: 'Material and Stress Analysis',
            keywords: ['safety factor', 'elastic', 'pressure vessel'],
          },
          {
            id: 'TFS-V-E',
            code: 'V.E',
            title: 'Interpretation and Application of Codes and Standards',
            keywords: ['ASME BPVC', 'B31.3', 'NFPA'],
          },
        ],
      },
    ],
  },

  HVACR: {
    id: 'HVACR',
    name: 'HVAC and Refrigeration',
    shortName: 'HVAC & Refrig.',
    effectiveDate: 'October 2025',
    totalQuestions: 80,
    examHours: 8,
    appointmentHours: 9,
    unitPolicy: 'USCS_ONLY',
    defaultCondition: 'Sea level (USCS units only)',
    description:
      'Psychrometrics, heating/cooling loads, air & hydronic distribution, HVAC equipment, refrigeration, and energy recovery.',
    knowledgeAreas: [
      {
        id: 'HVACR-I',
        examId: 'HVACR',
        romanNumeral: 'I',
        title: 'HVAC Loads and Psychrometrics',
        shortTitle: 'Loads & Psych.',
        questionRange: [18, 27],
        conceptTags: ['psychrometrics', 'heat-transfer'],
        subtopics: [
          {
            id: 'HVACR-I-A',
            code: 'I.A',
            title: 'Heating/Cooling Loads',
            keywords: ['sensible', 'latent', 'SHR', '1.08', '4.5'],
          },
          {
            id: 'HVACR-I-B',
            code: 'I.B',
            title: 'Heating/Cooling Processes (Sea Level, 5,000-ft, Low Temp)',
            keywords: ['mixing', 'elevation factor', 'density correction', 'dry bulb'],
          },
          {
            id: 'HVACR-I-C',
            code: 'I.C',
            title: 'Humidification/Dehumidification Processes',
            keywords: ['humidity ratio', '0.68', 'dew point', 'steam humidifier'],
          },
        ],
      },
      {
        id: 'HVACR-II',
        examId: 'HVACR',
        romanNumeral: 'II',
        title: 'HVAC and Refrigeration Distribution and Systems',
        shortTitle: 'Distribution',
        questionRange: [20, 30],
        conceptTags: ['fluids', 'psychrometrics', 'thermo'],
        subtopics: [
          {
            id: 'HVACR-II-A',
            code: 'II.A',
            title: 'Air Distribution Systems and Ductwork',
            keywords: ['equivalent diameter', 'friction rate', 'terminal device', 'diffuser'],
          },
          {
            id: 'HVACR-II-B',
            code: 'II.B',
            title: 'Air Quality and Ventilation',
            keywords: ['dilution', 'outdoor air', 'filtration', 'ASHRAE 62.1'],
          },
          {
            id: 'HVACR-II-C',
            code: 'II.C',
            title: 'Fluid Distribution Systems and Piping',
            keywords: ['hydronic', '500 gpm dT', 'steam', 'fuel gas'],
          },
          {
            id: 'HVACR-II-D',
            code: 'II.D',
            title: 'Control Concepts',
            keywords: ['PID', 'dampers', 'valves', 'temperature reset'],
          },
          {
            id: 'HVACR-II-E',
            code: 'II.E',
            title: 'Refrigeration and Refrigeration Systems',
            keywords: ['vapor compression', 'superheat', 'subcooling', 'COP'],
          },
        ],
      },
      {
        id: 'HVACR-III',
        examId: 'HVACR',
        romanNumeral: 'III',
        title: 'HVAC Equipment and Components',
        shortTitle: 'Equipment',
        questionRange: [24, 36],
        conceptTags: ['thermo', 'heat-transfer', 'fluids'],
        subtopics: [
          {
            id: 'HVACR-III-A',
            code: 'III.A',
            title: 'Cooling Towers and Fluid Coolers',
            keywords: ['range', 'approach', 'evaporation', 'makeup'],
          },
          {
            id: 'HVACR-III-B',
            code: 'III.B',
            title: 'Boilers and Furnaces',
            keywords: ['AFUE', 'combustion', 'MBH', 'HHV'],
          },
          {
            id: 'HVACR-III-C',
            code: 'III.C',
            title: 'Heat Exchangers',
            keywords: ['shell and tube', 'plate and frame', 'LMTD'],
          },
          {
            id: 'HVACR-III-D',
            code: 'III.D',
            title: 'Condensers/Evaporators',
            keywords: ['chillers', 'VRF', 'heat pump', 'tons'],
          },
          {
            id: 'HVACR-III-E',
            code: 'III.E',
            title: 'Pumps, Compressors, and Fans',
            keywords: ['fan BHP', '6356', '3960', 'affinity laws', 'NPSH'],
          },
          {
            id: 'HVACR-III-F',
            code: 'III.F',
            title: 'Cooling and Heating Coils',
            keywords: ['bypass factor', 'ADP', 'face velocity'],
          },
          {
            id: 'HVACR-III-G',
            code: 'III.G',
            title: 'Energy Recovery',
            keywords: ['enthalpy wheel', 'effectiveness', 'heat pipe', 'run-around'],
          },
        ],
      },
      {
        id: 'HVACR-IV',
        examId: 'HVACR',
        romanNumeral: 'IV',
        title: 'Supportive Knowledge (HVACR)',
        shortTitle: 'Supportive',
        questionRange: [8, 12],
        conceptTags: ['supportive'],
        subtopics: [
          {
            id: 'HVACR-IV-A',
            code: 'IV.A',
            title: 'Codes and Standards',
            keywords: ['ASHRAE 90.1', 'IMC', 'NFPA', 'IFGC'],
          },
          {
            id: 'HVACR-IV-B',
            code: 'IV.B',
            title: 'Acoustics and Vibration Control',
            keywords: ['dB', 'NC curves', 'attenuators', 'isolation'],
          },
          {
            id: 'HVACR-IV-C',
            code: 'IV.C',
            title: 'Economic Analysis',
            keywords: ['lifecycle cost', 'simple payback', 'operating cost'],
          },
          {
            id: 'HVACR-IV-D',
            code: 'IV.D',
            title: 'Electrical Concepts',
            keywords: ['amperage', 'motor heat gain', 'kW', 'power factor'],
          },
        ],
      },
    ],
  },
};

export const EXAM_LIST: ExamSpec[] = [EXAM_SPECS.MDM, EXAM_SPECS.TFS, EXAM_SPECS.HVACR];

export function getKnowledgeAreaById(id: string): KnowledgeArea | undefined {
  for (const exam of EXAM_LIST) {
    const found = exam.knowledgeAreas.find((ka) => ka.id === id);
    if (found) return found;
  }
  return undefined;
}

export function getSubtopicById(id: string): {
  exam: ExamSpec;
  area: KnowledgeArea;
  subtopic: Subtopic;
} | undefined {
  for (const exam of EXAM_LIST) {
    for (const area of exam.knowledgeAreas) {
      const subtopic = area.subtopics.find((s) => s.id === id);
      if (subtopic) return { exam, area, subtopic };
    }
  }
  return undefined;
}

export function getAreasByConceptTag(tag: ConceptTag): KnowledgeArea[] {
  return EXAM_LIST.flatMap((exam) =>
    exam.knowledgeAreas.filter((ka) => ka.conceptTags.includes(tag))
  );
}
