import { apcaLc, formatApca } from "../rules/apca";
import { evaluateContrast, formatRatio } from "../rules/contrast";
import { validateHeadingOrder } from "../rules/headings";
import { checkTargetSize } from "../rules/target-size";
import { PALETTE } from "../tokens/palette";
import type { StampRequest } from "../shared/messages";
import { nextFocusIndex } from "./layout";
import type { StampSpec, StampTone } from "./types";

const LIGHT = PALETTE.light;

function toneForVerdict(pass: boolean): StampTone {
  return pass ? "pass" : "fail";
}

export function buildStampSpec(
  request: StampRequest,
  context: { nextFocusIndex: number; existingFocusNames?: string[] } = { nextFocusIndex: 1 },
): StampSpec {
  switch (request.kind) {
    case "landmark": {
      const label = request.label.trim() || request.role;
      return {
        kind: "landmark",
        name: `Practa11y / Region / ${request.role}`,
        eyebrow: "Region pin",
        title: request.role,
        body: "Landmark for structure and skip navigation. Source frames stay unchanged.",
        rows: [
          { label: "Role", value: request.role },
          { label: "Name", value: label },
        ],
        pill: { text: "1.3.1", tone: "primary" },
        accent: LIGHT.primary,
        width: 280,
      };
    }
    case "heading": {
      const outline = request.outline.length > 0 ? request.outline : [request.level];
      const validation = validateHeadingOrder(outline);
      const issues = validation.issues.map((issue) => issue.message).join(" ");
      return {
        kind: "heading",
        name: `Practa11y / Heading / ${request.level}`,
        eyebrow: "Outline mark",
        title: `${request.level} · ${request.text.trim() || "Untitled heading"}`,
        body: validation.valid
          ? "Heading sequence is intact."
          : issues || "Heading sequence needs review.",
        rows: [
          { label: "Level", value: request.level },
          { label: "Outline", value: outline.join(" → ") },
          { label: "Sequence", value: validation.valid ? "Pass" : "Review" },
        ],
        pill: { text: validation.valid ? "Sequence pass" : "Sequence review", tone: validation.valid ? "pass" : "warning" },
        accent: LIGHT.accent,
        width: 300,
      };
    }
    case "focus": {
      const index =
        request.index ??
        nextFocusIndex(context.existingFocusNames ?? []) ??
        context.nextFocusIndex;
      return {
        kind: "focus",
        name: `Practa11y / Focus ${index}`,
        eyebrow: "Path number",
        title: `Focus ${index}`,
        body: request.note.trim() || "Keyboard stop in the intended Tab order.",
        rows: [
          { label: "Order", value: String(index) },
          { label: "Key", value: request.keyNote },
        ],
        pill: { text: request.keyNote, tone: "accent" },
        accent: LIGHT.accent,
        width: 260,
      };
    }
    case "speech": {
      return {
        kind: "speech",
        name: "Practa11y / Speech",
        eyebrow: "Voice card",
        title: request.accessibleName.trim() || "Unnamed control",
        body: "Screen reader name, role, and state for developer handoff.",
        rows: [
          { label: "Name", value: request.accessibleName.trim() || "—" },
          { label: "Role", value: request.role.trim() || "—" },
          { label: "State", value: request.state.trim() || "—" },
          { label: "Live", value: request.live },
        ],
        pill: { text: "4.1.2", tone: "primary" },
        accent: LIGHT.primary,
        width: 300,
      };
    }
    case "media": {
      const titles = {
        informative: "Informative image",
        decorative: "Decorative image",
        complex: "Complex image",
        captions: "Captions or transcript",
      } as const;
      return {
        kind: "media",
        name: `Practa11y / Media / ${request.mediaKind}`,
        eyebrow: "Media note",
        title: titles[request.mediaKind],
        body:
          request.mediaKind === "decorative"
            ? "Mark as decorative so assistive technology can skip it."
            : request.altText.trim() || "Add the text equivalent before handoff.",
        rows: [
          { label: "Kind", value: request.mediaKind },
          {
            label: request.mediaKind === "captions" ? "Transcript" : "Alt text",
            value: request.mediaKind === "decorative" ? "(empty / skip)" : request.altText.trim() || "—",
          },
        ],
        pill: { text: "1.1.1", tone: "primary" },
        accent: LIGHT.primary,
        width: 300,
      };
    }
    case "target": {
      const result = checkTargetSize(request.width, request.height);
      return {
        kind: "target",
        name: "Practa11y / Target size",
        eyebrow: "Hit area",
        title: `${Math.round(request.width)} × ${Math.round(request.height)} px`,
        body:
          result.aa === "pass"
            ? "Meets the 24×24 CSS pixel AA minimum."
            : "Below the 24×24 CSS pixel AA minimum. Check spacing or enlarge the target.",
        rows: [
          { label: "AA 24×24", value: result.aa },
          { label: "AAA 44×44", value: result.aaa },
          {
            label: "Dragging alternative",
            value: request.draggingAlternative.trim() || "Not specified",
          },
        ],
        pill: { text: result.aa === "pass" ? "AA pass" : "AA fail", tone: toneForVerdict(result.aa === "pass") },
        accent: result.aa === "pass" ? LIGHT.pass : LIGHT.fail,
        width: 300,
      };
    }
    case "contrast": {
      const result = evaluateContrast(request.foreground, request.background);
      const lc = apcaLc(request.foreground, request.background);
      return {
        kind: "contrast",
        name: "Practa11y / Contrast",
        eyebrow: "Contrast seal",
        title: formatRatio(result.ratio),
        body: `${request.sampleLabel.trim() || "Sample pair"} · APCA advisory ${formatApca(lc)}`,
        rows: [
          { label: "Foreground", value: request.foreground },
          { label: "Background", value: request.background },
          { label: "AA normal", value: result.aaNormal },
          { label: "AA large / UI", value: result.aaLarge },
          { label: "AAA normal", value: result.aaaNormal },
        ],
        pill: {
          text: result.aaNormal === "pass" ? "AA pass" : "AA fail",
          tone: toneForVerdict(result.aaNormal === "pass"),
        },
        accent: result.aaNormal === "pass" ? LIGHT.pass : LIGHT.fail,
        width: 300,
      };
    }
  }
}
