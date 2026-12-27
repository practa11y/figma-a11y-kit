export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type HeadingIssueKind =
  | "missing-h1"
  | "skipped-level"
  | "invalid-level"
  | "multiple-h1"
  | "empty-heading"
  | "duplicate-heading";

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

export type HeadingOutlineEntry = {
  level: string | number;
  text?: string;
};

export type HeadingFix = {
  kind: HeadingIssueKind;
  index: number;
  suggestion: string;
};

export type HeadingAudit = HeadingValidation & {
  outline: Array<{ level: number; text: string }>;
  fixes: HeadingFix[];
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

export function auditHeadingOutline(entries: HeadingOutlineEntry[]): HeadingAudit {
  const levels = entries.map((entry) => entry.level);
  const base = validateHeadingOrder(levels);
  const issues = [...base.issues];
  const outline = entries.map((entry, index) => ({
    level: base.levels[index] ?? Number.NaN,
    text: (entry.text ?? "").trim(),
  }));

  const h1Indexes = outline
    .map((item, index) => (item.level === 1 ? index : -1))
    .filter((index) => index >= 0);
  if (h1Indexes.length > 1) {
    issues.push({
      kind: "multiple-h1",
      index: h1Indexes[1] ?? 0,
      message: "The outline has more than one H1. Keep a single page title unless the extra H1 is intentional.",
      expected: 1,
      actual: 1,
    });
  }

  const seen = new Map<string, number>();
  outline.forEach((item, index) => {
    if (!item.text) {
      issues.push({
        kind: "empty-heading",
        index,
        message: `Heading ${index + 1} has no readable text.`,
      });
      return;
    }
    const key = item.text.toLowerCase();
    const previous = seen.get(key);
    if (previous !== undefined) {
      issues.push({
        kind: "duplicate-heading",
        index,
        message: `Heading “${item.text}” repeats the heading at position ${previous + 1}.`,
      });
    } else {
      seen.set(key, index);
    }
  });

  const blocking = issues.filter(
    (issue) => issue.kind !== "multiple-h1" && issue.kind !== "duplicate-heading",
  );

  const fixes: HeadingFix[] = issues.map((issue) => {
    switch (issue.kind) {
      case "missing-h1":
        return { kind: issue.kind, index: issue.index, suggestion: "Add an H1 that names the page or frame purpose." };
      case "skipped-level":
        return {
          kind: issue.kind,
          index: issue.index,
          suggestion: `Insert H${issue.expected ?? "n"} before this heading, or lower the heading to the next sequential level.`,
        };
      case "invalid-level":
        return { kind: issue.kind, index: issue.index, suggestion: "Rename the layer to H1–H6 or stamp a heading level." };
      case "multiple-h1":
        return { kind: issue.kind, index: issue.index, suggestion: "Keep one H1 and demote the extra title to H2." };
      case "empty-heading":
        return { kind: issue.kind, index: issue.index, suggestion: "Give the heading visible text that describes the section." };
      case "duplicate-heading":
        return { kind: issue.kind, index: issue.index, suggestion: "Make each heading unique so the outline distinguishes sections." };
    }
  });

  return {
    levels: base.levels,
    issues,
    valid: blocking.length === 0,
    outline,
    fixes,
  };
}
