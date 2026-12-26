(function() {
	// src/shared/messages.ts
	var UI_TYPES = /* @__PURE__ */ new Set([
		"ui-ready",
		"request-selection",
		"insert-stamp",
		"run-quick-check",
		"set-theme",
		"resize",
		"close"
	]);
	function isUiToPluginMessage(value) {
		if (!value || typeof value !== "object" || !("type" in value)) return false;
		return UI_TYPES.has(String(value.type));
	}
	// src/rules/contrast.ts
	var HEX_PATTERN = /^#?[0-9a-fA-F]{6}$/;
	function parseHex(color) {
		const trimmed = color.trim();
		if (!HEX_PATTERN.test(trimmed)) throw new Error(`Expected a 6-digit hex color, received "${color}"`);
		const hex = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
		return {
			r: Number.parseInt(hex.slice(0, 2), 16),
			g: Number.parseInt(hex.slice(2, 4), 16),
			b: Number.parseInt(hex.slice(4, 6), 16)
		};
	}
	function channelLuminance(channel) {
		const value = channel / 255;
		return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
	}
	function relativeLuminance(color) {
		const rgb = typeof color === "string" ? parseHex(color) : color;
		return .2126 * channelLuminance(rgb.r) + .7152 * channelLuminance(rgb.g) + .0722 * channelLuminance(rgb.b);
	}
	function contrastRatio(foreground, background) {
		const l1 = relativeLuminance(foreground);
		const l2 = relativeLuminance(background);
		const lighter = Math.max(l1, l2);
		const darker = Math.min(l1, l2);
		return (lighter + .05) / (darker + .05);
	}
	function formatRatio(ratio) {
		return `${ratio.toFixed(2)}:1`;
	}
	function evaluateContrast(foreground, background) {
		const ratio = contrastRatio(foreground, background);
		return {
			ratio,
			aaNormal: ratio >= 4.5 ? "pass" : "fail",
			aaLarge: ratio >= 3 ? "pass" : "fail",
			aaaNormal: ratio >= 7 ? "pass" : "fail",
			aaaLarge: ratio >= 4.5 ? "pass" : "fail",
			uiComponent: ratio >= 3 ? "pass" : "fail"
		};
	}
	// src/rules/headings.ts
	function parseHeadingLevel(value) {
		if (typeof value === "number") return value >= 1 && value <= 6 && Number.isInteger(value) ? value : null;
		const match = value.trim().toUpperCase().match(/^H([1-6])$/);
		if (!(match === null || match === void 0 ? void 0 : match[1])) return null;
		return Number.parseInt(match[1], 10);
	}
	function validateHeadingOrder(levels) {
		const issues = [];
		const parsed = [];
		if (levels.length === 0) return {
			levels: [],
			issues: [{
				kind: "missing-h1",
				index: 0,
				message: "No headings were provided. A page outline needs an H1."
			}],
			valid: false
		};
		levels.forEach((raw, index) => {
			const level = parseHeadingLevel(raw);
			if (level === null) {
				const issue = {
					kind: "invalid-level",
					index,
					message: `Heading ${index + 1} is not a valid H1–H6 level.`
				};
				if (typeof raw === "number") issue.actual = raw;
				issues.push(issue);
				parsed.push(typeof raw === "number" ? raw : NaN);
				return;
			}
			parsed.push(level);
		});
		const firstValid = parsed.find((level) => level >= 1 && level <= 6);
		if (firstValid !== 1) {
			const issue = {
				kind: "missing-h1",
				index: 0,
				message: "The outline does not start with an H1.",
				expected: 1
			};
			if (firstValid !== void 0) issue.actual = firstValid;
			issues.push(issue);
		}
		for (let index = 1; index < parsed.length; index += 1) {
			const previous = parsed[index - 1];
			const current = parsed[index];
			if (previous === void 0 || current === void 0 || previous < 1 || previous > 6 || current < 1 || current > 6) continue;
			if (current > previous + 1) issues.push({
				kind: "skipped-level",
				index,
				message: `Heading H${current} skips H${previous + 1}.`,
				expected: previous + 1,
				actual: current
			});
		}
		return {
			levels: parsed,
			issues,
			valid: issues.length === 0
		};
	}
	function checkTargetSize(width, height) {
		if (!Number.isFinite(width) || !Number.isFinite(height) || width < 0 || height < 0) throw new Error("Target size requires non-negative finite width and height");
		return {
			width,
			height,
			aaMinimum: 24,
			aaaMinimum: 44,
			aa: width >= 24 && height >= 24 ? "pass" : "fail",
			aaa: width >= 44 && height >= 44 ? "pass" : "fail",
			shortestSide: Math.min(width, height)
		};
	}
	// src/plugin/quick-check.ts
	function runQuickCheck(selection) {
		const findings = [];
		if (selection.nodes.length === 0) {
			findings.push({
				id: "selection",
				title: "Selection",
				status: "info",
				detail: "Select a frame, control, or text layer to measure size, contrast, and heading hints."
			});
			return findings;
		}
		for (const node of selection.nodes) {
			const size = checkTargetSize(node.width, node.height);
			findings.push({
				id: `${node.id}-target`,
				title: `${node.name} target size`,
				status: size.aa === "pass" ? "pass" : "fail",
				detail: `${Math.round(node.width)}×${Math.round(node.height)} px · AA ${size.aa} · AAA ${size.aaa}`
			});
			if (node.fill && node.background) {
				const contrast = evaluateContrast(node.fill, node.background);
				findings.push({
					id: `${node.id}-contrast`,
					title: `${node.name} contrast`,
					status: contrast.aaNormal === "pass" ? "pass" : "fail",
					detail: `${formatRatio(contrast.ratio)} · AA normal ${contrast.aaNormal} · AAA ${contrast.aaaNormal}`
				});
			}
		}
		const headingHints = selection.nodes.map((node) => {
			var _node$name$match$, _node$name$match, _node$characters;
			return (_node$name$match$ = (_node$name$match = node.name.match(/\bH([1-6])\b/i)) === null || _node$name$match === void 0 ? void 0 : _node$name$match[0]) !== null && _node$name$match$ !== void 0 ? _node$name$match$ : (_node$characters = node.characters) === null || _node$characters === void 0 || (_node$characters = _node$characters.match(/^H([1-6])\b/i)) === null || _node$characters === void 0 ? void 0 : _node$characters[0];
		}).filter((value) => Boolean(value));
		if (headingHints.length > 0) {
			const validation = validateHeadingOrder(headingHints);
			findings.push({
				id: "headings",
				title: "Heading sequence",
				status: validation.valid ? "pass" : "fail",
				detail: validation.valid ? `Outline ${headingHints.join(" → ")} is sequential.` : validation.issues.map((issue) => issue.message).join(" ")
			});
		}
		return findings;
	}
	// src/plugin/selection.ts
	function rgbToHex(color) {
		const toByte = (value) => Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, "0");
		return `#${toByte(color.r)}${toByte(color.g)}${toByte(color.b)}`.toUpperCase();
	}
	function solidFill(node) {
		if (!("fills" in node) || node.fills === figma.mixed || !Array.isArray(node.fills)) return;
		const paint = node.fills.find((fill) => fill.type === "SOLID" && fill.visible !== false);
		if (!paint || paint.type !== "SOLID") return;
		return rgbToHex(paint.color);
	}
	function parentBackground(node) {
		let current = node.parent;
		while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
			if ("fills" in current) {
				const hex = solidFill(current);
				if (hex) return hex;
			}
			current = current.parent;
		}
		return "#FFFFFF";
	}
	function serializeNode(node) {
		const snapshot = {
			id: node.id,
			name: node.name,
			type: node.type,
			width: "width" in node ? node.width : 0,
			height: "height" in node ? node.height : 0,
			x: "x" in node ? node.x : 0,
			y: "y" in node ? node.y : 0
		};
		if (node.type === "TEXT") {
			snapshot.characters = node.characters;
			const fill = solidFill(node);
			if (fill) snapshot.fill = fill;
			const background = parentBackground(node);
			if (background) snapshot.background = background;
		} else {
			const fill = solidFill(node);
			if (fill) snapshot.fill = fill;
		}
		return snapshot;
	}
	function readSelection(nextFocusIndex) {
		return {
			pageName: figma.currentPage.name,
			editorType: figma.editorType === "dev" ? "dev" : "figma",
			canMutateCanvas: figma.editorType !== "dev",
			nodes: figma.currentPage.selection.map(serializeNode),
			nextFocusIndex
		};
	}
	// src/rules/apca.ts
	/**
	* Advisory APCA (Accessible Perceptual Contrast Algorithm) Lc score.
	* WCAG 2.2 conformance still uses the 2.x contrast ratio. APCA is reported
	* as extra designer guidance and is not a WCAG pass/fail gate.
	*
	* Constants follow the public APCA-W3 0.1.9 / 0.0.98G model.
	*/
	var MAIN_TRC = 2.4;
	var SRGB_R = .2126729;
	var SRGB_G = .7151522;
	var SRGB_B = .072175;
	var NORM_BG = .56;
	var NORM_TXT = .57;
	var REV_TXT = .62;
	var REV_BG = .65;
	var BLK_THRS = .022;
	var BLK_CLMP = 1.414;
	var SCALE_BOW = 1.14;
	var SCALE_WOB = 1.14;
	var LO_BOW_OFFSET = .027;
	var LO_WOB_OFFSET = .027;
	var DELTA_Y_MIN = 5e-4;
	var LO_CLIP = .1;
	function srgbToY(color) {
		const rgb = typeof color === "string" ? parseHex(color) : color;
		const r = (rgb.r / 255) ** MAIN_TRC;
		const g = (rgb.g / 255) ** MAIN_TRC;
		const b = (rgb.b / 255) ** MAIN_TRC;
		return SRGB_R * r + SRGB_G * g + SRGB_B * b;
	}
	function clampBlack(y) {
		return y > BLK_THRS ? y : y + (BLK_THRS - y) ** BLK_CLMP;
	}
	function apcaLc(text, background) {
		const txtY = clampBlack(srgbToY(text));
		const bgY = clampBlack(srgbToY(background));
		if (Math.abs(bgY - txtY) < DELTA_Y_MIN) return 0;
		let sapc;
		let output;
		if (bgY > txtY) {
			sapc = (bgY ** NORM_BG - txtY ** NORM_TXT) * SCALE_BOW;
			output = sapc < LO_CLIP ? 0 : sapc - LO_BOW_OFFSET;
		} else {
			sapc = (bgY ** REV_BG - txtY ** REV_TXT) * SCALE_WOB;
			output = sapc > -.1 ? 0 : sapc + LO_WOB_OFFSET;
		}
		return output * 100;
	}
	function formatApca(lc) {
		return `Lc ${(Math.round(lc * 10) / 10).toFixed(1)}`;
	}
	// src/tokens/palette.ts
	var PALETTE = {
		light: {
			ink: "#10202B",
			inkMuted: "#3D4F5C",
			canvas: "#F3F6F7",
			surface: "#FFFFFF",
			surfaceRaised: "#E7EEEF",
			border: "#5A6E7A",
			primary: "#0C5F5A",
			primaryOn: "#FFFFFF",
			accent: "#3A3480",
			accentOn: "#FFFFFF",
			pass: "#0B6A42",
			passOn: "#FFFFFF",
			warning: "#7A4E00",
			warningOn: "#FFFFFF",
			fail: "#9A1830",
			failOn: "#FFFFFF",
			focus: "#0C5F5A",
			focusHalo: "#FFFFFF"
		},
		dark: {
			ink: "#E7EEF2",
			inkMuted: "#B7C4CE",
			canvas: "#0C141C",
			surface: "#15202B",
			surfaceRaised: "#1D2B38",
			border: "#8AA0AE",
			primary: "#5ED4C8",
			primaryOn: "#0C141C",
			accent: "#B7B2F0",
			accentOn: "#0C141C",
			pass: "#5DDBA0",
			passOn: "#0C141C",
			warning: "#F0C14A",
			warningOn: "#0C141C",
			fail: "#FF8A9A",
			failOn: "#0C141C",
			focus: "#5ED4C8",
			focusHalo: "#0C141C"
		},
		"high-contrast": {
			ink: "#000000",
			inkMuted: "#000000",
			canvas: "#FFFFFF",
			surface: "#FFFFFF",
			surfaceRaised: "#FFFFFF",
			border: "#000000",
			primary: "#004D48",
			primaryOn: "#FFFFFF",
			accent: "#1A1466",
			accentOn: "#FFFFFF",
			pass: "#004D2A",
			passOn: "#FFFFFF",
			warning: "#5C3B00",
			warningOn: "#FFFFFF",
			fail: "#7A0018",
			failOn: "#FFFFFF",
			focus: "#000000",
			focusHalo: "#FFE500"
		}
	};
	function hexToRgb01(hex) {
		const value = hex.replace("#", "");
		return {
			r: Number.parseInt(value.slice(0, 2), 16) / 255,
			g: Number.parseInt(value.slice(2, 4), 16) / 255,
			b: Number.parseInt(value.slice(4, 6), 16) / 255
		};
	}
	// src/annotations/layout.ts
	function nextFocusIndex(existingNames) {
		const numbers = existingNames.map((name) => {
			const match = name.match(/Focus\s+(\d+)/i);
			return (match === null || match === void 0 ? void 0 : match[1]) ? Number.parseInt(match[1], 10) : 0;
		}).filter((value) => value > 0);
		return numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
	}
	// src/annotations/specs.ts
	var LIGHT = PALETTE.light;
	function toneForVerdict(pass) {
		return pass ? "pass" : "fail";
	}
	function buildStampSpec(request, context = { nextFocusIndex: 1 }) {
		switch (request.kind) {
			case "landmark": {
				const label = request.label.trim() || request.role;
				return {
					kind: "landmark",
					name: `Practa11y / Region / ${request.role}`,
					eyebrow: "Region pin",
					title: request.role,
					body: "Landmark for structure and skip navigation. Source frames stay unchanged.",
					rows: [{
						label: "Role",
						value: request.role
					}, {
						label: "Name",
						value: label
					}],
					pill: {
						text: "1.3.1",
						tone: "primary"
					},
					accent: LIGHT.primary,
					width: 280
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
					body: validation.valid ? "Heading sequence is intact." : issues || "Heading sequence needs review.",
					rows: [
						{
							label: "Level",
							value: request.level
						},
						{
							label: "Outline",
							value: outline.join(" → ")
						},
						{
							label: "Sequence",
							value: validation.valid ? "Pass" : "Review"
						}
					],
					pill: {
						text: validation.valid ? "Sequence pass" : "Sequence review",
						tone: validation.valid ? "pass" : "warning"
					},
					accent: LIGHT.accent,
					width: 300
				};
			}
			case "focus": {
				var _ref, _request$index, _context$existingFocu;
				const index = (_ref = (_request$index = request.index) !== null && _request$index !== void 0 ? _request$index : nextFocusIndex((_context$existingFocu = context.existingFocusNames) !== null && _context$existingFocu !== void 0 ? _context$existingFocu : [])) !== null && _ref !== void 0 ? _ref : context.nextFocusIndex;
				return {
					kind: "focus",
					name: `Practa11y / Focus ${index}`,
					eyebrow: "Path number",
					title: `Focus ${index}`,
					body: request.note.trim() || "Keyboard stop in the intended Tab order.",
					rows: [{
						label: "Order",
						value: String(index)
					}, {
						label: "Key",
						value: request.keyNote
					}],
					pill: {
						text: request.keyNote,
						tone: "accent"
					},
					accent: LIGHT.accent,
					width: 260
				};
			}
			case "speech": return {
				kind: "speech",
				name: "Practa11y / Speech",
				eyebrow: "Voice card",
				title: request.accessibleName.trim() || "Unnamed control",
				body: "Screen reader name, role, and state for developer handoff.",
				rows: [
					{
						label: "Name",
						value: request.accessibleName.trim() || "—"
					},
					{
						label: "Role",
						value: request.role.trim() || "—"
					},
					{
						label: "State",
						value: request.state.trim() || "—"
					},
					{
						label: "Live",
						value: request.live
					}
				],
				pill: {
					text: "4.1.2",
					tone: "primary"
				},
				accent: LIGHT.primary,
				width: 300
			};
			case "media": return {
				kind: "media",
				name: `Practa11y / Media / ${request.mediaKind}`,
				eyebrow: "Media note",
				title: {
					informative: "Informative image",
					decorative: "Decorative image",
					complex: "Complex image",
					captions: "Captions or transcript"
				}[request.mediaKind],
				body: request.mediaKind === "decorative" ? "Mark as decorative so assistive technology can skip it." : request.altText.trim() || "Add the text equivalent before handoff.",
				rows: [{
					label: "Kind",
					value: request.mediaKind
				}, {
					label: request.mediaKind === "captions" ? "Transcript" : "Alt text",
					value: request.mediaKind === "decorative" ? "(empty / skip)" : request.altText.trim() || "—"
				}],
				pill: {
					text: "1.1.1",
					tone: "primary"
				},
				accent: LIGHT.primary,
				width: 300
			};
			case "target": {
				const result = checkTargetSize(request.width, request.height);
				return {
					kind: "target",
					name: "Practa11y / Target size",
					eyebrow: "Hit area",
					title: `${Math.round(request.width)} × ${Math.round(request.height)} px`,
					body: result.aa === "pass" ? "Meets the 24×24 CSS pixel AA minimum." : "Below the 24×24 CSS pixel AA minimum. Check spacing or enlarge the target.",
					rows: [
						{
							label: "AA 24×24",
							value: result.aa
						},
						{
							label: "AAA 44×44",
							value: result.aaa
						},
						{
							label: "Dragging alternative",
							value: request.draggingAlternative.trim() || "Not specified"
						}
					],
					pill: {
						text: result.aa === "pass" ? "AA pass" : "AA fail",
						tone: toneForVerdict(result.aa === "pass")
					},
					accent: result.aa === "pass" ? LIGHT.pass : LIGHT.fail,
					width: 300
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
						{
							label: "Foreground",
							value: request.foreground
						},
						{
							label: "Background",
							value: request.background
						},
						{
							label: "AA normal",
							value: result.aaNormal
						},
						{
							label: "AA large / UI",
							value: result.aaLarge
						},
						{
							label: "AAA normal",
							value: result.aaaNormal
						}
					],
					pill: {
						text: result.aaNormal === "pass" ? "AA pass" : "AA fail",
						tone: toneForVerdict(result.aaNormal === "pass")
					},
					accent: result.aaNormal === "pass" ? LIGHT.pass : LIGHT.fail,
					width: 300
				};
			}
		}
	}
	// src/plugin/layer.ts
	var ANNOTATION_LAYER_NAME = "Practa11y Annotations";
	async function ensureAnnotationLayer() {
		const existing = figma.currentPage.findOne((node) => node.type === "FRAME" && node.name === "Practa11y Annotations");
		if (existing && existing.type === "FRAME") return existing;
		const layer = figma.createFrame();
		layer.name = ANNOTATION_LAYER_NAME;
		layer.layoutMode = "VERTICAL";
		layer.primaryAxisSizingMode = "AUTO";
		layer.counterAxisSizingMode = "AUTO";
		layer.itemSpacing = 16;
		layer.paddingTop = 24;
		layer.paddingRight = 24;
		layer.paddingBottom = 24;
		layer.paddingLeft = 24;
		layer.fills = [{
			type: "SOLID",
			color: hexToRgb01(PALETTE.light.canvas)
		}];
		layer.cornerRadius = 16;
		layer.x = placementOrigin().x;
		layer.y = placementOrigin().y;
		figma.currentPage.appendChild(layer);
		return layer;
	}
	function placementOrigin() {
		const selection = figma.currentPage.selection[0];
		if (selection && "x" in selection && "width" in selection) return {
			x: selection.x + selection.width + 48,
			y: selection.y
		};
		return {
			x: 80,
			y: 80
		};
	}
	// src/plugin/stamps.ts
	var FONT_REGULAR = {
		family: "Inter",
		style: "Regular"
	};
	var FONT_MEDIUM = {
		family: "Inter",
		style: "Medium"
	};
	var FONT_BOLD = {
		family: "Inter",
		style: "Bold"
	};
	async function loadFonts() {
		await Promise.all([
			figma.loadFontAsync(FONT_REGULAR),
			figma.loadFontAsync(FONT_MEDIUM),
			figma.loadFontAsync(FONT_BOLD)
		]);
	}
	function toneColor(tone) {
		return hexToRgb01({
			primary: PALETTE.light.primary,
			accent: PALETTE.light.accent,
			pass: PALETTE.light.pass,
			warning: PALETTE.light.warning,
			fail: PALETTE.light.fail,
			ink: PALETTE.light.ink
		}[tone]);
	}
	function toneOn(tone) {
		return hexToRgb01({
			primary: PALETTE.light.primaryOn,
			accent: PALETTE.light.accentOn,
			pass: PALETTE.light.passOn,
			warning: PALETTE.light.warningOn,
			fail: PALETTE.light.failOn,
			ink: PALETTE.light.surface
		}[tone]);
	}
	function createText(characters, size, font, color) {
		const text = figma.createText();
		text.fontName = font;
		text.fontSize = size;
		text.characters = characters;
		text.fills = [{
			type: "SOLID",
			color
		}];
		text.textAutoResize = "HEIGHT";
		return text;
	}
	function createPill(text, tone) {
		const pill = figma.createFrame();
		pill.name = "Pill";
		pill.layoutMode = "HORIZONTAL";
		pill.primaryAxisSizingMode = "AUTO";
		pill.counterAxisSizingMode = "AUTO";
		pill.paddingLeft = 8;
		pill.paddingRight = 8;
		pill.paddingTop = 4;
		pill.paddingBottom = 4;
		pill.cornerRadius = 999;
		pill.fills = [{
			type: "SOLID",
			color: toneColor(tone)
		}];
		const label = createText(text, 11, FONT_MEDIUM, toneOn(tone));
		pill.appendChild(label);
		return pill;
	}
	function createRow(label, value, width) {
		const row = figma.createFrame();
		row.name = label;
		row.layoutMode = "VERTICAL";
		row.primaryAxisSizingMode = "AUTO";
		row.counterAxisSizingMode = "FIXED";
		row.resize(width, 10);
		row.itemSpacing = 2;
		row.fills = [];
		const key = createText(label.toUpperCase(), 10, FONT_MEDIUM, hexToRgb01(PALETTE.light.inkMuted));
		key.resize(width, key.height);
		const val = createText(value, 12, FONT_REGULAR, hexToRgb01(PALETTE.light.ink));
		val.resize(width, val.height);
		row.appendChild(key);
		row.appendChild(val);
		return row;
	}
	function renderStampCard(spec) {
		const card = figma.createFrame();
		card.name = spec.name;
		card.layoutMode = "VERTICAL";
		card.primaryAxisSizingMode = "AUTO";
		card.counterAxisSizingMode = "FIXED";
		card.resize(spec.width, 10);
		card.paddingTop = 14;
		card.paddingRight = 14;
		card.paddingBottom = 14;
		card.paddingLeft = 14;
		card.itemSpacing = 8;
		card.cornerRadius = 12;
		card.fills = [{
			type: "SOLID",
			color: hexToRgb01(PALETTE.light.surface)
		}];
		card.strokes = [{
			type: "SOLID",
			color: hexToRgb01(spec.accent)
		}];
		card.strokeWeight = 2;
		const innerWidth = spec.width - 28;
		const eyebrow = createText(spec.eyebrow.toUpperCase(), 10, FONT_BOLD, hexToRgb01(spec.accent));
		eyebrow.resize(innerWidth, eyebrow.height);
		const title = createText(spec.title, 16, FONT_BOLD, hexToRgb01(PALETTE.light.ink));
		title.resize(innerWidth, title.height);
		const body = createText(spec.body, 12, FONT_REGULAR, hexToRgb01(PALETTE.light.inkMuted));
		body.resize(innerWidth, body.height);
		card.appendChild(eyebrow);
		card.appendChild(title);
		if (spec.pill) card.appendChild(createPill(spec.pill.text, spec.pill.tone));
		card.appendChild(body);
		for (const row of spec.rows) card.appendChild(createRow(row.label, row.value, innerWidth));
		return card;
	}
	function currentFocusIndex() {
		const layer = figma.currentPage.findOne((node) => node.type === "FRAME" && node.name === "Practa11y Annotations");
		if (!layer || layer.type !== "FRAME") return 1;
		return nextFocusIndex(layer.children.map((child) => child.name));
	}
	async function insertStamp(request) {
		if (figma.editorType === "dev") throw new Error("Dev Mode can inspect stamps. Switch to Design Mode to insert annotations.");
		await loadFonts();
		const layer = await ensureAnnotationLayer();
		const spec = buildStampSpec(request, {
			nextFocusIndex: currentFocusIndex(),
			existingFocusNames: layer.children.map((child) => child.name)
		});
		const card = renderStampCard(spec);
		layer.appendChild(card);
		figma.currentPage.selection = [card];
		figma.viewport.scrollAndZoomIntoView([layer, card]);
		return {
			spec,
			nextFocusIndex: currentFocusIndex()
		};
	}
	// src/plugin/main.ts
	var THEME_KEY = "practa11y-theme";
	function post(message) {
		figma.ui.postMessage(message);
	}
	function currentTheme() {
		const stored = figma.root.getPluginData(THEME_KEY);
		if (stored === "dark" || stored === "high-contrast" || stored === "light") return stored;
		return "light";
	}
	function publishSelection() {
		post({
			type: "selection-changed",
			selection: readSelection(currentFocusIndex())
		});
	}
	figma.showUI(__html__, {
		width: 420,
		height: 680,
		themeColors: true,
		title: "Practa11y A11y Kit"
	});
	figma.on("selectionchange", () => {
		publishSelection();
	});
	figma.ui.onmessage = async (raw) => {
		const message = raw !== null && raw !== void 0 ? raw : {};
		if (!isUiToPluginMessage(message)) {
			post({
				type: "error",
				message: "The plugin received an unknown message."
			});
			return;
		}
		try {
			switch (message.type) {
				case "ui-ready":
					post({
						type: "plugin-ready",
						selection: readSelection(currentFocusIndex()),
						theme: currentTheme()
					});
					break;
				case "request-selection":
					publishSelection();
					break;
				case "insert-stamp": {
					const result = await insertStamp(message.payload);
					post({
						type: "stamp-inserted",
						kind: result.spec.kind,
						name: result.spec.name,
						nextFocusIndex: result.nextFocusIndex
					});
					post({
						type: "status",
						message: `Inserted ${result.spec.name} on the Practa11y Annotations layer.`
					});
					publishSelection();
					break;
				}
				case "run-quick-check": {
					const findings = runQuickCheck(readSelection(currentFocusIndex()));
					post({
						type: "quick-check-result",
						findings
					});
					post({
						type: "status",
						message: `Quick Check finished with ${findings.length} finding${findings.length === 1 ? "" : "s"}.`
					});
					break;
				}
				case "set-theme":
					figma.root.setPluginData(THEME_KEY, message.theme);
					break;
				case "resize":
					figma.ui.resize(Math.max(360, message.width), Math.max(480, message.height));
					break;
				case "close": figma.closePlugin();
			}
		} catch (error) {
			post({
				type: "error",
				message: error instanceof Error ? error.message : "Something went wrong while updating the canvas."
			});
		}
	};
})();
