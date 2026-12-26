export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type HeadingIssueKind = "missing-h1" | "skipped-level" | "invalid-level";

export type HeadingIssue = {
  kind: HeadingIssueKind;
  index: number;
  message: string;
  expected?: HeadingLevel;
  actual?: number;
};

export type HeadingValidation = {
  levels: number[];
  issues: HeadingIssue[];
  valid: boolean;
};

export function parseHeadingLevel(value: string | number): HeadingLevel | null {
  if (typeof value === "number") {
    return value >= 1 && value <= 6 && Number.isInteger(value) ? (value as HeadingLevel) : null;
  }
  const match = value.trim().toUpperCase().match(/^H([1-6])$/);
  if (!match?.[1]) {
    return null;
  }
  return Number.parseInt(match[1], 10) as HeadingLevel;
}

export function validateHeadingOrder(levels: Array<string | number>): HeadingValidation {
  const issues: HeadingIssue[] = [];
  const parsed: number[] = [];

  if (levels.length === 0) {
    return {
      levels: [],
      issues: [
        {
          kind: "missing-h1",
          index: 0,
          message: "No headings were provided. A page outline needs an H1.",
        },
      ],
      valid: false,
    };
  }

  levels.forEach((raw, index) => {
    const level = parseHeadingLevel(raw);
    if (level === null) {
      const issue: HeadingIssue = {
        kind: "invalid-level",
        index,
        message: `Heading ${index + 1} is not a valid H1–H6 level.`,
      };
      if (typeof raw === "number") {
        issue.actual = raw;
      }
      issues.push(issue);
      parsed.push(typeof raw === "number" ? raw : Number.NaN);
      return;
    }
    parsed.push(level);
  });

  const firstValid = parsed.find((level) => level >= 1 && level <= 6);
  if (firstValid !== 1) {
    const issue: HeadingIssue = {
      kind: "missing-h1",
      index: 0,
      message: "The outline does not start with an H1.",
      expected: 1,
    };
    if (firstValid !== undefined) {
      issue.actual = firstValid;
    }
    issues.push(issue);
  }

  for (let index = 1; index < parsed.length; index += 1) {
    const previous = parsed[index - 1];
    const current = parsed[index];
    if (
      previous === undefined ||
      current === undefined ||
      previous < 1 ||
      previous > 6 ||
      current < 1 ||
      current > 6
    ) {
      continue;
    }
    if (current > previous + 1) {
      issues.push({
        kind: "skipped-level",
        index,
        message: `Heading H${current} skips H${previous + 1}.`,
        expected: (previous + 1) as HeadingLevel,
        actual: current,
      });
    }
  }

  return {
    levels: parsed,
    issues,
    valid: issues.length === 0,
  };
}
