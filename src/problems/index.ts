import type { ConceptTag, ExamId } from '../data/nceesTaxonomy';
import { HVACR_PROBLEMS } from './hvacrProblems';
import { MDM_PROBLEMS } from './mdmProblems';
import { TFS_PROBLEMS } from './tfsProblems';
import { instantiateProblem } from './generator';
import type { GeneratedProblemInstance, ParameterizedProblemTemplate } from './types';

export const ALL_PROBLEM_TEMPLATES: ParameterizedProblemTemplate[] = [
  ...MDM_PROBLEMS,
  ...TFS_PROBLEMS,
  ...HVACR_PROBLEMS,
];

export function getTemplatesByExam(examId: ExamId): ParameterizedProblemTemplate[] {
  return ALL_PROBLEM_TEMPLATES.filter((t) => t.examId === examId);
}

export function getTemplatesByFilter(options: {
  examId?: ExamId;
  knowledgeAreaId?: string | null;
  subtopicId?: string | null;
  conceptTag?: ConceptTag | null;
}): ParameterizedProblemTemplate[] {
  return ALL_PROBLEM_TEMPLATES.filter((t) => {
    if (options.conceptTag) {
      return t.conceptTags.includes(options.conceptTag);
    }
    if (options.examId && t.examId !== options.examId) return false;
    if (options.knowledgeAreaId && t.knowledgeAreaId !== options.knowledgeAreaId) return false;
    if (options.subtopicId && t.subtopicId !== options.subtopicId) return false;
    return true;
  });
}

export function getTemplateById(id: string): ParameterizedProblemTemplate | undefined {
  return ALL_PROBLEM_TEMPLATES.find((t) => t.id === id);
}

export { instantiateProblem };
export type { GeneratedProblemInstance, ParameterizedProblemTemplate };
