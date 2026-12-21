import { CONCEPT_TAGS, EXAM_SPECS, type ConceptTag, type ExamId } from '../../data/nceesTaxonomy';

interface SubsetStripProps {
  activeExamId: ExamId;
  activeAreaId: string | null;
  activeConceptTag: ConceptTag | null;
  onSelectArea: (areaId: string | null) => void;
  onSelectConceptTag: (tag: ConceptTag | null) => void;
}

export function SubsetStrip({
  activeExamId,
  activeAreaId,
  activeConceptTag,
  onSelectArea,
  onSelectConceptTag,
}: SubsetStripProps) {
  const exam = EXAM_SPECS[activeExamId];

  return (
    <div className="subset-bar" aria-label="NCEES knowledge area and concept filters">
      <div className="subset-row" role="group" aria-label="NCEES Knowledge Areas">
        <button
          type="button"
          className={`chip ${!activeAreaId && !activeConceptTag ? 'is-active' : ''}`}
          onClick={() => {
            onSelectArea(null);
            onSelectConceptTag(null);
          }}
        >
          All {exam.id}
        </button>
        {exam.knowledgeAreas.map((area) => (
          <button
            key={area.id}
            type="button"
            className={`chip ${activeAreaId === area.id && !activeConceptTag ? 'is-active' : ''}`}
            onClick={() => {
              onSelectConceptTag(null);
              onSelectArea(activeAreaId === area.id ? null : area.id);
            }}
          >
            {area.romanNumeral}. {area.shortTitle}
          </button>
        ))}
      </div>

      <div className="subset-row" role="group" aria-label="Cross-exam concept tags">
        {CONCEPT_TAGS.filter((t) => t.id !== 'supportive').map((tag) => (
          <button
            key={tag.id}
            type="button"
            className={`chip chip-concept ${activeConceptTag === tag.id ? 'is-active' : ''}`}
            onClick={() => {
              onSelectArea(null);
              onSelectConceptTag(activeConceptTag === tag.id ? null : tag.id);
            }}
          >
            {tag.shortLabel}
          </button>
        ))}
      </div>
    </div>
  );
}
