import type { ConceptTag, ExamId, UnitSystem } from '../data/nceesTaxonomy';

export interface ProblemGiven {
  symbol: string;
  label: string;
  value: number | string;
  unit: string;
  seedExpr: string; // e.g. "25000 lbf" or "1.4"
}

export interface GuidedStepSpec {
  id: string;
  title: string;
  prompt: string;
  targetVar: string;
  targetUnit: string;
  formulaLatex: string;
  templateExpr: string;
  unitHint: string;
  workedHint: string;
  tolerancePct?: number;
}

export interface FormulaOption {
  id: string;
  label: string;
  latex: string;
  isCorrect: boolean;
}

export type DiagramKind =
  | 'eccentric-bracket'
  | 'column-buckling'
  | 'power-shaft'
  | 'bolted-joint'
  | 'pressure-vessel'
  | 'helical-spring'
  | 'gear-train'
  | 'sdof-mass'
  | 'pipe-friction'
  | 'pump-loop'
  | 'composite-wall'
  | 'heat-exchanger'
  | 'turbine'
  | 'rankine-cycle'
  | 'duct-mach'
  | 'cooling-tower'
  | 'air-coil'
  | 'mixing-box'
  | 'fan-duct'
  | 'refrigeration-cycle'
  | 'boiler'
  | 'enthalpy-wheel'
  | 'custom';

export interface GeneratedProblemInstance {
  instanceKey: string; // `${templateId}#${seed}`
  templateId: string;
  seed: number;
  isCustom: boolean;
  examId: ExamId;
  knowledgeAreaId: string;
  subtopicId: string;
  subtopicCode: string;
  conceptTags: ConceptTag[];
  unitSystem: UnitSystem;
  difficulty: 'Core' | 'Standard' | 'Challenge';
  title: string;
  sourceTag?: string;
  prompt: string;
  findLabel: string;
  findSymbol: string;
  targetValue: number;
  targetUnit: string;
  tolerancePct: number;
  givens: ProblemGiven[];
  formulaOptions: FormulaOption[];
  steps: Array<
    GuidedStepSpec & {
      expectedValue: number;
      expectedFormatted: string;
    }
  >;
  solutionLines: string[]; // Canonical worksheet lines
  solutionSummaryLatex: string;
  coachedNotes: string[];
  diagramKind: DiagramKind;
  diagramParams: Record<string, string | number>;
  customFigureDataUrl?: string;
  choices?: Array<{ label: string; text: string }>;
  hasAnswerKey: boolean;
}

export interface ParameterizedProblemTemplate {
  id: string;
  examId: ExamId;
  knowledgeAreaId: string;
  subtopicId: string;
  subtopicCode: string;
  conceptTags: ConceptTag[];
  difficulty: 'Core' | 'Standard' | 'Challenge';
  title: string;
  unitSystem: UnitSystem;
  diagramKind: DiagramKind;
  build: (seed: number) => Omit<GeneratedProblemInstance, 'instanceKey' | 'templateId' | 'seed' | 'isCustom' | 'examId' | 'knowledgeAreaId' | 'subtopicId' | 'subtopicCode' | 'conceptTags' | 'difficulty' | 'title' | 'unitSystem' | 'diagramKind' | 'hasAnswerKey'>;
}
