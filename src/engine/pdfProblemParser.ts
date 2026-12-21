export interface ParsedGiven {
  symbol: string;
  label: string;
  value: string;
  unit: string;
}

export interface ParsedProblemDraft {
  title: string;
  prompt: string;
  choices: Array<{ label: string; text: string }>;
  givens: ParsedGiven[];
  guessedUnit: string;
}

const KNOWN_UNITS =
  'psi|ksi|psf|kPa|MPa|GPa|Pa|bar|atm|inH2O|in\\.?\\s*w\\.?g\\.?|ftH2O|inHg|' +
  'lbf[·*.-]?in|lbf[·*.-]?ft|N[·*.-]?m|kN[·*.-]?m|lbf|lbm|kip|kips|kg|kN|N|' +
  'Btu\\/hr|BTU\\/hr|BTU\\/h|Btu\\/lbm|Btu\\/lb|MBH|tons?\\s+of\\s+refrigeration|tons?|hp|BHP|kW|MW|W|' +
  'cfm|CFM|gpm|GPM|cfs|CFS|cfh|CFH|m\\/s|ft\\/s|fpm|' +
  'rpm|RPM|Hz|rad\\/s|' +
  '°F|°C|°R|degF|degC|degR|K|dF|dC|' +
  'in\\^?[234]|ft\\^?[234]|mm\\^?[234]|m\\^?[234]|in|ft|mm|cm|m|hr|min|s';

const UNIT_VALUE_REGEX = new RegExp(
  `(?<![A-Za-z0-9_])(\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)\\s*(${KNOWN_UNITS})(?![A-Za-z])`,
  'g'
);

function normalizeParsedUnit(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^in\.?\s*w\.?g\.?$/i.test(s)) return 'inH2O';
  if (/^tons?(\s+of\s+refrigeration)?$/i.test(s)) return 'ton_ref';
  if (/^BTU\/h$/i.test(s) || /^Btu\/hr$/i.test(s)) return 'Btu_hr';
  if (/^°F$/.test(s)) return 'degF';
  if (/^°C$/.test(s)) return 'degC';
  if (/^°R$/.test(s)) return 'degR';
  if (/^kips$/i.test(s)) return 'kip';
  if (/^lbf[·.-]in$/i.test(s)) return 'lbf*in';
  if (/^lbf[·.-]ft$/i.test(s)) return 'lbf*ft';
  if (/^N[·.-]m$/i.test(s)) return 'N*m';
  if (/^kN[·.-]m$/i.test(s)) return 'kN*m';
  return s;
}

function guessSymbolPrefix(unit: string): string {
  if (/psi|ksi|psf|Pa|bar|atm|inH2O|Hg/i.test(unit)) return 'P';
  if (/cfm|gpm|cfs|cfh/i.test(unit)) return 'Q';
  if (/degF|degC|degR|^K$|dF|dC/i.test(unit)) return 'T';
  if (/lbf|kip|^N$|kN/i.test(unit)) return 'F';
  if (/^hp$|BHP|kW|MW|^W$|Btu_hr|MBH|ton_ref/i.test(unit)) return 'P_rate';
  if (/rpm|Hz|rad/i.test(unit)) return 'N_spd';
  if (/m\/s|ft\/s|fpm/i.test(unit)) return 'V';
  if (/in|ft|mm|cm|^m$/i.test(unit)) return 'L';
  return 'x';
}

/**
 * Splits raw extracted PDF text into candidate problem blocks and extracts
 * multiple-choice options and numeric Givens with engineering units.
 */
export function parsePdfProblemText(rawText: string): ParsedProblemDraft[] {
  const cleaned = rawText.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!cleaned) return [];

  // Split on numbered problem headers like "1.", "12.", "Problem 3:"
  const chunks = cleaned
    .split(/(?=(?:^|\n)\s*(?:Problem\s+\d+[:.)]|\d{1,3}[.)]\s+[A-Z]))/)
    .map((c) => c.trim())
    .filter((c) => c.length > 20);

  const blocks = chunks.length > 0 ? chunks : [cleaned];

  return blocks.map((block, blockIdx) => {
    // Extract (A)-(D) options if present
    const choices: Array<{ label: string; text: string }> = [];
    const choiceRegex = /(?:^|\n|\s)\(?([A-D])[.)]\s+([^\n(]+)/g;
    let firstChoiceIdx = block.length;
    let m: RegExpExecArray | null;
    while ((m = choiceRegex.exec(block)) !== null) {
      if (choices.length === 0) firstChoiceIdx = m.index;
      choices.push({ label: m[1], text: m[2].trim() });
    }

    const promptBody = block.slice(0, firstChoiceIdx).replace(/^\s*(?:Problem\s+\d+[:.)]|\d{1,3}[.)])\s*/i, '').trim();
    const firstSentence = promptBody.split(/[.?\n]/)[0]?.trim() || `Imported Problem ${blockIdx + 1}`;
    const title = firstSentence.length > 68 ? `${firstSentence.slice(0, 65)}…` : firstSentence;

    // Extract unique numeric + unit Givens from the prompt body
    const givens: ParsedGiven[] = [];
    const seen = new Set<string>();
    const symbolCounts = new Map<string, number>();

    UNIT_VALUE_REGEX.lastIndex = 0;
    let uMatch: RegExpExecArray | null;
    while ((uMatch = UNIT_VALUE_REGEX.exec(promptBody)) !== null) {
      const value = uMatch[1].replaceAll(',', '');
      const unit = normalizeParsedUnit(uMatch[2]);
      const dedupeKey = `${value}|${unit}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const prefix = guessSymbolPrefix(unit);
      const count = (symbolCounts.get(prefix) ?? 0) + 1;
      symbolCounts.set(prefix, count);
      const symbol = `${prefix}_${count}`;

      // Pull short preceding context as label
      const start = Math.max(0, uMatch.index - 22);
      const context = promptBody.slice(start, uMatch.index).trim().split(/[,.;]/).pop()?.trim() || `Value ${count}`;
      givens.push({
        symbol,
        label: context.length > 20 ? context.slice(-20) : context,
        value,
        unit,
      });
    }

    const guessedUnit = choices[0]?.text.match(new RegExp(`(${KNOWN_UNITS})`))?.[1]
      ? normalizeParsedUnit(choices[0].text.match(new RegExp(`(${KNOWN_UNITS})`))![1])
      : givens[0]?.unit ?? '';

    return {
      title,
      prompt: promptBody,
      choices,
      givens: givens.slice(0, 10),
      guessedUnit,
    };
  });
}
