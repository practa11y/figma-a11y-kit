import { makeFinding } from "./finding";
import { annotationHaystack, nodeText, walkNodes } from "./tree";
import type { DesignCheckFinding, DesignDocument, DesignNode } from "./types";

const AUTH_PATTERN = /\b(sign[- ]?in|log[- ]?in|login|password|passcode|otp|one[- ]time|verification code|2fa|mfa|captcha|authenticate)\b/i;
const COGNITIVE_PATTERN =
  /\b(captcha|puzzle|riddle|select all (?:images|squares)|i.?m not a robot|memory test|cognitive)\b/i;
const OBJECT_PATTERN = /\b(select the (?:photo|picture|image)|object recognition|pick the matching photo)\b/i;
const PASTE_PATTERN = /\b(paste allowed|password manager|autocomplete|one[- ]time code paste|copy[- ]paste)\b/i;
const STEP_PATTERN = /\b(step\s*[1-9]|checkout|shipping|billing|review order)\b/i;
const PERSONAL_PATTERN = /\b(e-?mail|full name|phone|address|postcode|zip|date of birth)\b/i;
const REUSE_PATTERN = /\b(same as shipping|prefilled|use previous|reuse details)\b/i;

function collect(document: DesignDocument): DesignNode[] {
  return walkNodes(document.children).map((visit) => visit.node);
}

function looksLikeAuth(document: DesignDocument): boolean {
  return AUTH_PATTERN.test(`${document.name} ${annotationHaystack(document)}`);
}

function personalFields(nodes: DesignNode[]): DesignNode[] {
  return nodes.filter((node) => PERSONAL_PATTERN.test(nodeText(node)));
}

export function checkAuthAndRedundantEntry(document: DesignDocument): DesignCheckFinding[] {
  const findings: DesignCheckFinding[] = [];
  const nodes = collect(document);
  const haystack = `${document.name} ${annotationHaystack(document)}`;
  const auth = looksLikeAuth(document);

  if (auth) {
    const cognitive = nodes.filter((node) => COGNITIVE_PATTERN.test(nodeText(node)));
    const objects = nodes.filter((node) => OBJECT_PATTERN.test(nodeText(node)));
    const secrets = nodes.filter((node) => /\b(password|otp|one[- ]time|verification code|passcode)\b/i.test(nodeText(node)));
    const pasteNoted = PASTE_PATTERN.test(haystack);

    if (cognitive.length > 0) {
      for (const node of cognitive) {
        findings.push(
          makeFinding({
            id: `${node.id}-auth-cognitive`,
            category: "auth",
            criterionIds: ["3.3.8", "3.3.9"],
            title: `${node.name} cognitive authentication`,
            outcome: "fail",
            detail: "This authentication step looks like a puzzle, CAPTCHA, or other cognitive function test.",
            guidance:
              "Offer a path that does not require solving a puzzle or remembering a transcribed code. Allow paste and password managers. AAA also rules out picture-identification as the only path.",
            nodeId: node.id,
            nodeName: node.name,
            stamp: {
              kind: "speech",
              accessibleName: node.name,
              role: "form",
              state: "cognitive test",
              live: "off",
            },
          }),
        );
      }
    }

    if (objects.length > 0) {
      for (const node of objects) {
        findings.push(
          makeFinding({
            id: `${node.id}-auth-object`,
            category: "auth",
            criterionIds: ["3.3.8", "3.3.9"],
            title: `${node.name} object recognition`,
            outcome: "needs-review",
            detail: "Object recognition can satisfy AA only when it is not a cognitive puzzle. AAA does not allow this exception.",
            guidance: "Prefer a magic link, passkey, or copy-paste code. Do not make picture matching the only sign-in path.",
            nodeId: node.id,
            nodeName: node.name,
          }),
        );
      }
    }

    if (secrets.length > 0) {
      for (const node of secrets) {
        findings.push(
          makeFinding({
            id: `${node.id}-auth-paste`,
            category: "auth",
            criterionIds: ["3.3.8", "3.3.9"],
            title: `${node.name} paste and password manager`,
            outcome: pasteNoted ? "pass" : "needs-review",
            detail: pasteNoted
              ? "A paste or password-manager note is present for this authentication field."
              : "Password or one-time-code fields need confirmation that paste and password managers are not blocked.",
            guidance: "Do not block paste. Support password managers and autocomplete on password and code fields.",
            nodeId: node.id,
            nodeName: node.name,
            stamp: {
              kind: "speech",
              accessibleName: node.characters ?? node.name,
              role: "textbox",
              state: pasteNoted ? "paste allowed" : "confirm paste support",
              live: "off",
            },
          }),
        );
      }
    }

    if (findings.length === 0) {
      findings.push(
        makeFinding({
          id: `${document.id}-auth-pass`,
          category: "auth",
          criterionIds: ["3.3.8", "3.3.9"],
          title: "Accessible authentication",
          outcome: pasteNoted ? "pass" : "needs-review",
          detail: pasteNoted
            ? "This authentication frame does not show a cognitive test, and paste support is noted."
            : "This looks like an authentication frame. Confirm there is no cognitive test and that paste works.",
          guidance: "Keep sign-in free of puzzles. Allow password managers and pasted codes.",
        }),
      );
    }
  }

  const steps = nodes.filter((node) => STEP_PATTERN.test(nodeText(node)));
  const fields = personalFields(nodes);
  const multiStep = steps.length >= 2 || /\bstep\s*1\b/i.test(haystack);

  if (multiStep || fields.length >= 2) {
    const labels = fields.map((node) => (node.characters ?? node.name).toLowerCase());
    const repeated = labels.filter((label, index) => labels.findIndex((item) => similarField(item, label)) !== index);
    const reuse = REUSE_PATTERN.test(haystack);

    if (repeated.length > 0 && !reuse) {
      const node = fields.find((item) => similarField((item.characters ?? item.name).toLowerCase(), repeated[0] ?? ""));
      const redundant = makeFinding({
        id: `${document.id}-redundant-entry`,
        category: "auth",
        criterionIds: ["3.3.7"],
        title: "Redundant personal data entry",
        outcome: "fail",
        detail: `The same personal field appears more than once (${repeated[0]}).`,
        guidance:
          "Prefill information already collected in this process, or offer a “same as previous step” choice, unless re-entry is essential or required for security.",
        stamp: {
          kind: "speech",
          accessibleName: node?.name ?? "Repeated field",
          role: "textbox",
          state: "repeated entry",
          live: "off",
        },
      });
      if (node) {
        redundant.nodeId = node.id;
        redundant.nodeName = node.name;
      }
      findings.push(redundant);
    } else if (multiStep && fields.length > 0 && !reuse) {
      findings.push(
        makeFinding({
          id: `${document.id}-redundant-review`,
          category: "auth",
          criterionIds: ["3.3.7"],
          title: "Redundant entry across steps",
          outcome: "needs-review",
          detail: "This looks like a multi-step form with personal fields. Confirm later steps reuse earlier answers.",
          guidance: "Carry shipping, contact, and account details forward instead of asking people to type them again.",
        }),
      );
    } else if (reuse) {
      findings.push(
        makeFinding({
          id: `${document.id}-redundant-pass`,
          category: "auth",
          criterionIds: ["3.3.7"],
          title: "Redundant entry",
          outcome: "pass",
          detail: "A reuse or prefill note is present for information already entered in this process.",
          guidance: "Keep previously entered values visible and editable.",
        }),
      );
    }
  }

  if (findings.length === 0) {
    findings.push(
      makeFinding({
        id: `${document.id}-auth-none`,
        category: "auth",
        criterionIds: ["3.3.7", "3.3.8", "3.3.9"],
        title: "Authentication and redundant entry",
        outcome: "pass",
        detail: "No login, CAPTCHA, or repeated personal-data pattern was found.",
        guidance: "If this frame later becomes a sign-in or multi-step form, re-run the check.",
      }),
    );
  }

  return findings;
}

function similarField(a: string, b: string): boolean {
  const normalize = (value: string) => value.replace(/[^a-z0-9]+/g, " ").trim();
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) {
    return false;
  }
  return left === right || left.includes(right) || right.includes(left);
}
