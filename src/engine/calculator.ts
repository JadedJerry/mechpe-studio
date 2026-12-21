import {
  CONSTANT_SCOPE,
  RESERVED_UNIT_SYMBOLS,
  formatEngineeringNumber,
  getDimensionLabel,
  isUnitObject,
  mechMath,
  normalizeEngineeringExpr,
  normalizeUnitString,
} from './units';

export interface CalcDiagnostic {
  code: 'UNIT_MISMATCH' | 'UNDEFINED_VAR' | 'SYNTAX' | 'LBM_LBF_HINT' | 'RESERVED_VAR';
  message: string;
  suggestion?: string;
}

export interface CalcLineResult {
  lineNumber: number;
  raw: string;
  variableName?: string;
  formattedValue?: string;
  numericValue?: number;
  unit?: string;
  dimensionLabel?: string;
  status: 'ok' | 'empty' | 'comment' | 'error';
  diagnostic?: CalcDiagnostic;
}

export interface WorksheetEvaluation {
  lines: CalcLineResult[];
  scope: Record<string, unknown>;
  namedResults: Record<string, { numericValue: number; unit: string; formatted: string }>;
}

/**
 * Splits a trailing `to <unit>` directive from an expression outside inline comments.
 */
function splitConversionDirective(expr: string): { exprPart: string; targetUnit?: string } {
  const match = expr.match(/^(.*?)\s+to\s+([^#]+)$/i);
  if (!match) {
    return { exprPart: expr.trim() };
  }
  return {
    exprPart: match[1].trim(),
    targetUnit: normalizeUnitString(match[2].trim()),
  };
}

function stripComment(line: string): string {
  const hashIdx = line.indexOf('#');
  const slashIdx = line.indexOf('//');
  let cut = line.length;
  if (hashIdx >= 0) cut = Math.min(cut, hashIdx);
  if (slashIdx >= 0) cut = Math.min(cut, slashIdx);
  return line.slice(0, cut).trim();
}

function buildUserErrorDiagnostic(
  err: unknown,
  rawLine: string,
  targetUnit?: string
): CalcDiagnostic {
  const msg = err instanceof Error ? err.message : String(err);

  if (/do not match/i.test(msg) || /units do not match/i.test(msg) || /cannot convert/i.test(msg)) {
    const involvesMassForce = /\b(lbm|lbf)\b/i.test(rawLine) || /\b(lbm|lbf)\b/i.test(msg);
    if (involvesMassForce) {
      return {
        code: 'LBM_LBF_HINT',
        message: 'Mass (lbm) and force (lbf) mismatch — USCS requires g_c or explicit gravity.',
        suggestion: 'Try dividing by `g_c` (32.174 lbm·ft/(lbf·s²)) or multiplying mass by `g_us`.',
      };
    }
    return {
      code: 'UNIT_MISMATCH',
      message: targetUnit
        ? `Cannot convert result to \`${targetUnit}\`: incompatible physical dimensions.`
        : 'Incompatible physical dimensions in this expression.',
      suggestion: 'Check that added/subtracted terms share dimensions and check ΔT (`dF`/`dC`).',
    };
  }

  const undefMatch = msg.match(/Undefined symbol\s+([A-Za-z_][A-Za-z0-9_]*)/i);
  if (undefMatch) {
    const sym = undefMatch[1];
    return {
      code: 'UNDEFINED_VAR',
      message: `Undefined variable or unit: \`${sym}\`.`,
      suggestion: 'Tap a Given chip above or define it on an earlier line (e.g. `' + sym + ' = ...`).',
    };
  }

  return {
    code: 'SYNTAX',
    message: msg.replace(/\s*\(char \d+\)/g, ''),
    suggestion: 'Check parentheses, multiplication signs (`*`), and unit spacing (e.g. `120 psi`).',
  };
}

/**
 * Evaluates a sequential engineering worksheet line-by-line with custom mechanical units
 * and dimensional checking. Pure and side-effect free (no `eval`).
 */
export function evaluateWorksheet(
  lines: string[],
  seedVariables: Record<string, string> = {}
): WorksheetEvaluation {
  const scope: Record<string, unknown> = { ...CONSTANT_SCOPE };
  const namedResults: Record<string, { numericValue: number; unit: string; formatted: string }> = {};

  // Seed problem givens into scope first
  for (const [key, valueExpr] of Object.entries(seedVariables)) {
    const cleanedKey = key.trim();
    if (!cleanedKey) continue;
    try {
      const normalized = normalizeEngineeringExpr(valueExpr);
      const val = mechMath.evaluate(normalized, { ...CONSTANT_SCOPE });
      scope[cleanedKey] = val;
      if (isUnitObject(val)) {
        const u = val.formatUnits();
        const num = val.toNumber(u);
        namedResults[cleanedKey] = {
          numericValue: num,
          unit: u,
          formatted: `${formatEngineeringNumber(num)} ${u}`.trim(),
        };
      } else if (typeof val === 'number') {
        namedResults[cleanedKey] = {
          numericValue: val,
          unit: '',
          formatted: formatEngineeringNumber(val),
        };
      }
    } catch {
      // Ignore malformed seed value; worksheet lines will report if referenced
    }
  }

  const results: CalcLineResult[] = lines.map((rawLine, idx) => {
    const lineNumber = idx + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) {
      return { lineNumber, raw: rawLine, status: 'empty' };
    }
    if (trimmed.startsWith('#') || trimmed.startsWith('//')) {
      return { lineNumber, raw: rawLine, status: 'comment' };
    }

    const uncommented = stripComment(trimmed);
    const assignMatch = uncommented.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);

    let variableName: string | undefined;
    let body = uncommented;

    if (assignMatch) {
      variableName = assignMatch[1];
      body = assignMatch[2].trim();
    }

    if (variableName && RESERVED_UNIT_SYMBOLS.has(variableName)) {
      return {
        lineNumber,
        raw: rawLine,
        variableName,
        status: 'error',
        diagnostic: {
          code: 'RESERVED_VAR',
          message: `\`${variableName}\` conflicts with a reserved unit or math symbol.`,
          suggestion: `Rename to a descriptive variable like \`${variableName}_val\` or \`${variableName}_load\`.`,
        },
      };
    }

    const { exprPart, targetUnit } = splitConversionDirective(body);
    const normalizedExpr = normalizeEngineeringExpr(exprPart);

    try {
      let evaluated = mechMath.evaluate(normalizedExpr, { ...scope });

      if (targetUnit) {
        if (!isUnitObject(evaluated)) {
          throw new Error(`Cannot convert dimensionless value to '${targetUnit}' — units do not match`);
        }
        // Evaluate target unit in a clean unit-only context so user variables never shadow it
        const target = mechMath.unit(targetUnit);
        evaluated = evaluated.to(target);
      }

      if (isUnitObject(evaluated)) {
        const unitStr = targetUnit || evaluated.formatUnits();
        const numericValue = targetUnit
          ? evaluated.toNumber(targetUnit)
          : evaluated.toNumber(unitStr);
        const formattedNumber = formatEngineeringNumber(numericValue);
        const displayUnit = (targetUnit || unitStr)
          .replaceAll('Btuhr', 'Btu/hr')
          .replaceAll('tonref', 'ton_ref');
        const formattedValue = displayUnit ? `${formattedNumber} ${displayUnit}` : formattedNumber;
        const dimensionLabel = getDimensionLabel(evaluated);

        if (variableName) {
          scope[variableName] = evaluated;
          namedResults[variableName] = {
            numericValue,
            unit: displayUnit,
            formatted: formattedValue,
          };
        }

        return {
          lineNumber,
          raw: rawLine,
          variableName,
          formattedValue,
          numericValue,
          unit: displayUnit,
          dimensionLabel,
          status: 'ok',
        };
      }

      if (typeof evaluated === 'number') {
        if (!Number.isFinite(evaluated)) {
          return {
            lineNumber,
            raw: rawLine,
            variableName,
            status: 'error',
            diagnostic: {
              code: 'SYNTAX',
              message: 'Result is not finite (check for division by zero or negative sqrt).',
            },
          };
        }
        const formattedValue = formatEngineeringNumber(evaluated);
        if (variableName) {
          scope[variableName] = evaluated;
          namedResults[variableName] = {
            numericValue: evaluated,
            unit: '',
            formatted: formattedValue,
          };
        }
        return {
          lineNumber,
          raw: rawLine,
          variableName,
          formattedValue,
          numericValue: evaluated,
          unit: '',
          dimensionLabel: 'Dimensionless',
          status: 'ok',
        };
      }

      return {
        lineNumber,
        raw: rawLine,
        variableName,
        formattedValue: String(evaluated),
        status: 'ok',
      };
    } catch (err) {
      return {
        lineNumber,
        raw: rawLine,
        variableName,
        status: 'error',
        diagnostic: buildUserErrorDiagnostic(err, rawLine, targetUnit),
      };
    }
  });

  return { lines: results, scope, namedResults };
}
