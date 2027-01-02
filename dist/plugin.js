(function() {
	// src/shared/messages.ts
	var UI_TYPES = /* @__PURE__ */ new Set([
		"ui-ready",
		"request-selection",
		"insert-stamp",
		"insert-kit-component",
		"run-quick-check",
		"run-design-checks",
		"write-native-annotations",
		"export-handoff",
		"focus-node",
		"set-theme",
		"resize",
		"close"
	]);
	function isUiToPluginMessage(value) {
		if (!value || typeof value !== "object" || !("type" in value)) return false;
		return UI_TYPES.has(String(value.type));
	}
	// src/checks/finding.ts
	function makeFinding(input) {
		const finding = {
			id: input.id,
			category: input.category,
			criterionIds: input.criterionIds,
			title: input.title,
			outcome: input.outcome,
			detail: input.detail,
			guidance: input.guidance
		};
		if (input.nodeId) finding.nodeId = input.nodeId;
		if (input.nodeName) finding.nodeName = input.nodeName;
		if (input.stamp) finding.stamp = input.stamp;
		return finding;
	}
	// src/checks/tree.ts
	var INTERACTIVE_NAME = /\b(button|btn|link|checkbox|radio|switch|toggle|tab|input|select|combobox|slider|icon[- ]?button|close|menu item|cta|submit|hit[- ]?area)\b/i;
	var FOCUSABLE_NAME = /\b(button|btn|link|checkbox|radio|switch|toggle|tab|input|select|combobox|slider|textbox|field|icon[- ]?button|close|menu)\b/i;
	var STICKY_NAME = /\b(sticky|fixed|pinned|cookie|consent|banner|toast|chat launcher|snackbar)\b/i;
	var CHROME_NAME = /\b(header|footer|masthead|top bar|bottom bar|app bar)\b/i;
	var INLINE_NAME = /\b(inline|in[- ]sentence|text link)\b/i;
	var ESSENTIAL_NAME = /\b(essential|required by law|map pin)\b/i;
	var HEADING_NAME = /(?:^|\b)(?:H|heading\s*)([1-6])\b/i;
	function isDesignDocument(value) {
		return Boolean(value && typeof value === "object" && "children" in value && "fills" in value && "pageName" in value && !("type" in value && "opacity" in value));
	}
	function documentFromNode(node, pageName = "Page") {
		const document = {
			id: node.id,
			name: node.name,
			pageName,
			width: node.width,
			height: node.height,
			fills: node.fills,
			children: node.children
		};
		if (node.notes) document.notes = node.notes;
		if (node.kitComponentId) document.kitComponentId = node.kitComponentId;
		if (node.kitVariant) document.kitVariant = node.kitVariant;
		return document;
	}
	function normalizeDocuments(input) {
		return (Array.isArray(input) ? input : [input]).map((item, index) => {
			if (isDesignDocument(item)) return item;
			if (item.type === "FRAME" || item.type === "COMPONENT" || item.type === "INSTANCE" || item.children.length > 0) return documentFromNode(item);
			return {
				id: `selection-${index + 1}`,
				name: item.name,
				pageName: "Selection",
				width: item.width,
				height: item.height,
				fills: item.fills,
				children: [item]
			};
		});
	}
	function walkNodes(nodes, ancestors = []) {
		const visits = [];
		for (const node of nodes) {
			if (!node.visible) continue;
			visits.push({
				node,
				ancestors,
				depth: ancestors.length
			});
			visits.push(...walkNodes(node.children, [...ancestors, node]));
		}
		return visits;
	}
	function nodeText(node) {
		var _node$characters, _node$notes, _node$componentName;
		return `${node.name} ${(_node$characters = node.characters) !== null && _node$characters !== void 0 ? _node$characters : ""} ${(_node$notes = node.notes) !== null && _node$notes !== void 0 ? _node$notes : ""} ${(_node$componentName = node.componentName) !== null && _node$componentName !== void 0 ? _node$componentName : ""}`.trim();
	}
	function isInteractive(node) {
		if (node.interactive === true) return true;
		if (node.interactive === false) return false;
		if (node.type === "INSTANCE" || node.type === "COMPONENT") {
			var _node$componentName2;
			return INTERACTIVE_NAME.test(nodeText(node)) || FOCUSABLE_NAME.test((_node$componentName2 = node.componentName) !== null && _node$componentName2 !== void 0 ? _node$componentName2 : "");
		}
		return INTERACTIVE_NAME.test(nodeText(node));
	}
	function isFocusable(node) {
		if (node.focusable === true) return true;
		if (node.focusable === false) return false;
		return isInteractive(node) || FOCUSABLE_NAME.test(nodeText(node));
	}
	function isStickyChrome(node, document) {
		if (node.sticky === true) return true;
		if (STICKY_NAME.test(nodeText(node))) return true;
		if (!CHROME_NAME.test(node.name)) return false;
		const nearTop = node.y <= document.height * .08;
		const nearBottom = node.y + node.height >= document.height * .92;
		return nearTop || nearBottom;
	}
	function isInlineTarget(node) {
		return node.inline === true || INLINE_NAME.test(nodeText(node));
	}
	function isEssentialTarget(node) {
		return node.essential === true || ESSENTIAL_NAME.test(nodeText(node));
	}
	function headingLevelFromNode(node) {
		var _node$characters2;
		if (node.headingLevel) return node.headingLevel;
		const fromName = node.name.match(HEADING_NAME);
		if (fromName === null || fromName === void 0 ? void 0 : fromName[1]) return Number.parseInt(fromName[1], 10);
		const fromText = (_node$characters2 = node.characters) === null || _node$characters2 === void 0 ? void 0 : _node$characters2.match(HEADING_NAME);
		if (fromText === null || fromText === void 0 ? void 0 : fromText[1]) return Number.parseInt(fromText[1], 10);
		return null;
	}
	function headingText(node) {
		var _node$characters3;
		return ((_node$characters3 = node.characters) !== null && _node$characters3 !== void 0 ? _node$characters3 : node.name).replace(HEADING_NAME, "").replace(/^[\s:·|-]+/, "").trim();
	}
	function boxesOverlap(a, b) {
		return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
	}
	function fullyCovered(inner, outer) {
		return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
	}
	function annotationHaystack(document) {
		return walkNodes(document.children).map((visit) => nodeText(visit.node)).join(" \n ").toLowerCase();
	}
	// src/checks/auth-check.ts
	var AUTH_PATTERN = /\b(sign[- ]?in|log[- ]?in|login|password|passcode|otp|one[- ]time|verification code|2fa|mfa|captcha|authenticate)\b/i;
	var COGNITIVE_PATTERN = /\b(captcha|puzzle|riddle|select all (?:images|squares)|i.?m not a robot|memory test|cognitive)\b/i;
	var OBJECT_PATTERN = /\b(select the (?:photo|picture|image)|object recognition|pick the matching photo)\b/i;
	var PASTE_PATTERN = /\b(paste allowed|password manager|autocomplete|one[- ]time code paste|copy[- ]paste)\b/i;
	var STEP_PATTERN = /\b(step\s*[1-9]|checkout|shipping|billing|review order)\b/i;
	var PERSONAL_PATTERN = /\b(e-?mail|full name|phone|address|postcode|zip|date of birth)\b/i;
	var REUSE_PATTERN = /\b(same as shipping|prefilled|use previous|reuse details)\b/i;
	function collect(document) {
		return walkNodes(document.children).map((visit) => visit.node);
	}
	function looksLikeAuth(document) {
		return AUTH_PATTERN.test(`${document.name} ${annotationHaystack(document)}`);
	}
	function personalFields(nodes) {
		return nodes.filter((node) => PERSONAL_PATTERN.test(nodeText(node)));
	}
	function checkAuthAndRedundantEntry(document) {
		const findings = [];
		const nodes = collect(document);
		const haystack = `${document.name} ${annotationHaystack(document)}`;
		if (looksLikeAuth(document)) {
			const cognitive = nodes.filter((node) => COGNITIVE_PATTERN.test(nodeText(node)));
			const objects = nodes.filter((node) => OBJECT_PATTERN.test(nodeText(node)));
			const secrets = nodes.filter((node) => /\b(password|otp|one[- ]time|verification code|passcode)\b/i.test(nodeText(node)));
			const pasteNoted = PASTE_PATTERN.test(haystack);
			if (cognitive.length > 0) for (const node of cognitive) findings.push(makeFinding({
				id: `${node.id}-auth-cognitive`,
				category: "auth",
				criterionIds: ["3.3.8", "3.3.9"],
				title: `${node.name} cognitive authentication`,
				outcome: "fail",
				detail: "This authentication step looks like a puzzle, CAPTCHA, or other cognitive function test.",
				guidance: "Offer a path that does not require solving a puzzle or remembering a transcribed code. Allow paste and password managers. AAA also rules out picture-identification as the only path.",
				nodeId: node.id,
				nodeName: node.name,
				stamp: {
					kind: "speech",
					accessibleName: node.name,
					role: "form",
					state: "cognitive test",
					live: "off"
				}
			}));
			if (objects.length > 0) for (const node of objects) findings.push(makeFinding({
				id: `${node.id}-auth-object`,
				category: "auth",
				criterionIds: ["3.3.8", "3.3.9"],
				title: `${node.name} object recognition`,
				outcome: "needs-review",
				detail: "Object recognition can satisfy AA only when it is not a cognitive puzzle. AAA does not allow this exception.",
				guidance: "Prefer a magic link, passkey, or copy-paste code. Do not make picture matching the only sign-in path.",
				nodeId: node.id,
				nodeName: node.name
			}));
			if (secrets.length > 0) for (const node of secrets) {
				var _node$characters;
				findings.push(makeFinding({
					id: `${node.id}-auth-paste`,
					category: "auth",
					criterionIds: ["3.3.8", "3.3.9"],
					title: `${node.name} paste and password manager`,
					outcome: pasteNoted ? "pass" : "needs-review",
					detail: pasteNoted ? "A paste or password-manager note is present for this authentication field." : "Password or one-time-code fields need confirmation that paste and password managers are not blocked.",
					guidance: "Do not block paste. Support password managers and autocomplete on password and code fields.",
					nodeId: node.id,
					nodeName: node.name,
					stamp: {
						kind: "speech",
						accessibleName: (_node$characters = node.characters) !== null && _node$characters !== void 0 ? _node$characters : node.name,
						role: "textbox",
						state: pasteNoted ? "paste allowed" : "confirm paste support",
						live: "off"
					}
				}));
			}
			if (findings.length === 0) findings.push(makeFinding({
				id: `${document.id}-auth-pass`,
				category: "auth",
				criterionIds: ["3.3.8", "3.3.9"],
				title: "Accessible authentication",
				outcome: pasteNoted ? "pass" : "needs-review",
				detail: pasteNoted ? "This authentication frame does not show a cognitive test, and paste support is noted." : "This looks like an authentication frame. Confirm there is no cognitive test and that paste works.",
				guidance: "Keep sign-in free of puzzles. Allow password managers and pasted codes."
			}));
		}
		const steps = nodes.filter((node) => STEP_PATTERN.test(nodeText(node)));
		const fields = personalFields(nodes);
		const multiStep = steps.length >= 2 || /\bstep\s*1\b/i.test(haystack);
		if (multiStep || fields.length >= 2) {
			const labels = fields.map((node) => {
				var _node$characters2;
				return ((_node$characters2 = node.characters) !== null && _node$characters2 !== void 0 ? _node$characters2 : node.name).toLowerCase();
			});
			const repeated = labels.filter((label, index) => labels.findIndex((item) => similarField(item, label)) !== index);
			const reuse = REUSE_PATTERN.test(haystack);
			if (repeated.length > 0 && !reuse) {
				var _node$name;
				const node = fields.find((item) => {
					var _item$characters, _repeated$;
					return similarField(((_item$characters = item.characters) !== null && _item$characters !== void 0 ? _item$characters : item.name).toLowerCase(), (_repeated$ = repeated[0]) !== null && _repeated$ !== void 0 ? _repeated$ : "");
				});
				const redundant = makeFinding({
					id: `${document.id}-redundant-entry`,
					category: "auth",
					criterionIds: ["3.3.7"],
					title: "Redundant personal data entry",
					outcome: "fail",
					detail: `The same personal field appears more than once (${repeated[0]}).`,
					guidance: "Prefill information already collected in this process, or offer a “same as previous step” choice, unless re-entry is essential or required for security.",
					stamp: {
						kind: "speech",
						accessibleName: (_node$name = node === null || node === void 0 ? void 0 : node.name) !== null && _node$name !== void 0 ? _node$name : "Repeated field",
						role: "textbox",
						state: "repeated entry",
						live: "off"
					}
				});
				if (node) {
					redundant.nodeId = node.id;
					redundant.nodeName = node.name;
				}
				findings.push(redundant);
			} else if (multiStep && fields.length > 0 && !reuse) findings.push(makeFinding({
				id: `${document.id}-redundant-review`,
				category: "auth",
				criterionIds: ["3.3.7"],
				title: "Redundant entry across steps",
				outcome: "needs-review",
				detail: "This looks like a multi-step form with personal fields. Confirm later steps reuse earlier answers.",
				guidance: "Carry shipping, contact, and account details forward instead of asking people to type them again."
			}));
			else if (reuse) findings.push(makeFinding({
				id: `${document.id}-redundant-pass`,
				category: "auth",
				criterionIds: ["3.3.7"],
				title: "Redundant entry",
				outcome: "pass",
				detail: "A reuse or prefill note is present for information already entered in this process.",
				guidance: "Keep previously entered values visible and editable."
			}));
		}
		if (findings.length === 0) findings.push(makeFinding({
			id: `${document.id}-auth-none`,
			category: "auth",
			criterionIds: [
				"3.3.7",
				"3.3.8",
				"3.3.9"
			],
			title: "Authentication and redundant entry",
			outcome: "pass",
			detail: "No login, CAPTCHA, or repeated personal-data pattern was found.",
			guidance: "If this frame later becomes a sign-in or multi-step form, re-run the check."
		}));
		return findings;
	}
	function similarField(a, b) {
		const normalize = (value) => value.replace(/[^a-z0-9]+/g, " ").trim();
		const left = normalize(a);
		const right = normalize(b);
		if (!left || !right) return false;
		return left === right || left.includes(right) || right.includes(left);
	}
	// \0@oxc-project+runtime@0.164.0/helpers/esm/typeof.js
	function _typeof(o) {
		"@babel/helpers - typeof";
		return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
			return typeof o;
		} : function(o) {
			return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
		}, _typeof(o);
	}
	// \0@oxc-project+runtime@0.164.0/helpers/esm/toPrimitive.js
	function toPrimitive(t, e) {
		if ("object" != _typeof(t) || !t) return t;
		var r;
		if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) {
			var i = r.call(t, e || "default");
			if ("object" != _typeof(i)) return i;
			throw new TypeError("@@toPrimitive must return a primitive value.");
		}
		return ("string" === e ? String : Number)(t);
	}
	// \0@oxc-project+runtime@0.164.0/helpers/esm/toPropertyKey.js
	function toPropertyKey(t) {
		var i = toPrimitive(t, "string");
		return "symbol" == _typeof(i) ? i : i + "";
	}
	// \0@oxc-project+runtime@0.164.0/helpers/esm/defineProperty.js
	function _defineProperty(e, r, t) {
		return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
			value: t,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = t, e;
	}
	// \0@oxc-project+runtime@0.164.0/helpers/esm/objectSpread2.js
	function ownKeys(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread2(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys(Object(t), !0).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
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
	function isLargeText(fontSizePx, fontWeight = 400) {
		if (fontSizePx >= 24) return true;
		return fontSizePx >= 18.66 && fontWeight >= 700;
	}
	function evaluateTextContrast(foreground, background, options = {}) {
		var _options$fontSizePx, _options$fontWeight;
		const result = evaluateContrast(foreground, background);
		const largeText = isLargeText((_options$fontSizePx = options.fontSizePx) !== null && _options$fontSizePx !== void 0 ? _options$fontSizePx : 16, (_options$fontWeight = options.fontWeight) !== null && _options$fontWeight !== void 0 ? _options$fontWeight : 400);
		const requiredAa = largeText ? 3 : 4.5;
		const requiredAaa = largeText ? 4.5 : 7;
		return _objectSpread2(_objectSpread2({}, result), {}, {
			largeText,
			requiredAa,
			requiredAaa,
			aa: result.ratio + Number.EPSILON >= requiredAa ? "pass" : "fail",
			aaa: result.ratio + Number.EPSILON >= requiredAaa ? "pass" : "fail"
		});
	}
	function evaluateUiContrast(foreground, background) {
		const ratio = contrastRatio(foreground, background);
		return {
			ratio,
			required: 3,
			uiComponent: ratio + Number.EPSILON >= 3 ? "pass" : "fail"
		};
	}
	// src/checks/paint.ts
	var PAGE_WHITE = {
		r: 255,
		g: 255,
		b: 255
	};
	function clamp01(value) {
		if (!Number.isFinite(value)) return 1;
		return Math.min(1, Math.max(0, value));
	}
	function hexToRgba(hex, alpha = 1) {
		const rgb = parseHex(hex);
		return {
			r: rgb.r,
			g: rgb.g,
			b: rgb.b,
			a: clamp01(alpha)
		};
	}
	function rgbToHex$1(color) {
		const toByte = (value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, "0").toUpperCase();
		return `#${toByte(color.r)}${toByte(color.g)}${toByte(color.b)}`;
	}
	function solidPaint(hex, alpha = 1) {
		return {
			kind: "solid",
			color: hexToRgba(hex, alpha),
			visible: true
		};
	}
	function compositeRgba(foreground, background) {
		const fgA = clamp01(foreground.a);
		const bgA = clamp01(background.a);
		const outA = fgA + bgA * (1 - fgA);
		if (outA <= 0) return {
			r: 0,
			g: 0,
			b: 0,
			a: 0
		};
		const blend = (fg, bg) => (fg * fgA + bg * bgA * (1 - fgA)) / outA;
		return {
			r: blend(foreground.r, background.r),
			g: blend(foreground.g, background.g),
			b: blend(foreground.b, background.b),
			a: outA
		};
	}
	function flattenOn(color, backdrop) {
		const composed = compositeRgba(color, {
			r: backdrop.r,
			g: backdrop.g,
			b: backdrop.b,
			a: 1
		});
		return {
			r: composed.r,
			g: composed.g,
			b: composed.b
		};
	}
	function visibleSolid(paints) {
		return [...paints].reverse().find((paint) => paint.visible !== false && paint.kind === "solid" && paint.color);
	}
	function hasUnmeasurablePaint(paints) {
		return paints.some((paint) => paint.visible !== false && (paint.kind === "gradient" || paint.kind === "image" || paint.kind === "unknown"));
	}
	function paintWithNodeOpacity(paint, opacity) {
		if (!paint.color) return;
		return {
			r: paint.color.r,
			g: paint.color.g,
			b: paint.color.b,
			a: clamp01(paint.color.a) * clamp01(opacity)
		};
	}
	function resolveBackdrop(ancestors, documentFills, fallback = PAGE_WHITE) {
		let current = {
			r: fallback.r,
			g: fallback.g,
			b: fallback.b,
			a: 1
		};
		let measurable = true;
		let reason;
		const stack = [{
			fills: documentFills,
			opacity: 1,
			name: "document"
		}, ...ancestors.map((node) => ({
			fills: node.fills,
			opacity: node.opacity,
			name: node.name
		}))];
		for (const layer of stack) {
			if (hasUnmeasurablePaint(layer.fills)) {
				measurable = false;
				reason = `${layer.name} uses a gradient, image, or mixed fill.`;
			}
			const solid = visibleSolid(layer.fills);
			if (!solid) continue;
			const rgba = paintWithNodeOpacity(solid, layer.opacity);
			if (!rgba) continue;
			current = compositeRgba(rgba, current);
		}
		return _objectSpread2({
			color: {
				r: current.r,
				g: current.g,
				b: current.b
			},
			measurable
		}, reason ? { reason } : {});
	}
	// src/checks/contrast-check.ts
	function textFill(node) {
		return visibleSolid(node.fills);
	}
	function checkContrast(document) {
		const findings = [];
		const visits = walkNodes(document.children);
		for (const visit of visits) {
			const { node, ancestors } = visit;
			if (node.type === "TEXT" || node.characters) findings.push(evaluateTextNode(document, node, ancestors));
			else if ((isInteractive(node) || node.strokes.length > 0) && !/\bfocus ring\b/i.test(node.name)) {
				const ui = evaluateUiNode(document, node, ancestors);
				if (ui) findings.push(ui);
			}
		}
		if (findings.length === 0) findings.push(makeFinding({
			id: `${document.id}-contrast-none`,
			category: "contrast",
			criterionIds: [
				"1.4.3",
				"1.4.6",
				"1.4.11"
			],
			title: "Contrast",
			outcome: "pass",
			detail: "No text or UI surfaces in this frame needed a contrast measurement.",
			guidance: "Add text or controls, then run the check again."
		}));
		return findings;
	}
	function evaluateTextNode(document, node, ancestors) {
		var _node$fontSize, _node$fontWeight, _node$characters2;
		const fill = textFill(node);
		const backdrop = resolveBackdrop(ancestors, document.fills);
		const measurable = Boolean(fill === null || fill === void 0 ? void 0 : fill.color) && backdrop.measurable && !hasUnmeasurablePaint(node.fills) && node.fontSize !== void 0;
		if (!(fill === null || fill === void 0 ? void 0 : fill.color) || !measurable) {
			var _backdrop$reason, _node$characters;
			return makeFinding({
				id: `${node.id}-contrast-text`,
				category: "contrast",
				criterionIds: ["1.4.3", "1.4.6"],
				title: `${node.name} text contrast`,
				outcome: "needs-review",
				detail: (_backdrop$reason = backdrop.reason) !== null && _backdrop$reason !== void 0 ? _backdrop$reason : "The text colour, size, or background could not be measured from solid fills.",
				guidance: "Sample the real foreground and background, including any translucent overlay, then stamp the ratio.",
				nodeId: node.id,
				nodeName: node.name,
				stamp: {
					kind: "contrast",
					foreground: (fill === null || fill === void 0 ? void 0 : fill.color) ? rgbToHex$1(fill.color) : "#10202B",
					background: rgbToHex$1(backdrop.color),
					sampleLabel: (_node$characters = node.characters) !== null && _node$characters !== void 0 ? _node$characters : node.name
				}
			});
		}
		const rgba = paintWithNodeOpacity(fill, node.opacity);
		if (!rgba) return makeFinding({
			id: `${node.id}-contrast-text`,
			category: "contrast",
			criterionIds: ["1.4.3", "1.4.6"],
			title: `${node.name} text contrast`,
			outcome: "needs-review",
			detail: "The text fill has no measurable colour.",
			guidance: "Use a solid text fill or stamp a sampled contrast pair.",
			nodeId: node.id,
			nodeName: node.name
		});
		const foreground = flattenOn(rgba, backdrop.color);
		const evaluation = evaluateTextContrast(foreground, backdrop.color, {
			fontSizePx: (_node$fontSize = node.fontSize) !== null && _node$fontSize !== void 0 ? _node$fontSize : 16,
			fontWeight: (_node$fontWeight = node.fontWeight) !== null && _node$fontWeight !== void 0 ? _node$fontWeight : 400
		});
		const sizeLabel = evaluation.largeText ? "large text" : "normal text";
		const fgHex = rgbToHex$1(foreground);
		const bgHex = rgbToHex$1(backdrop.color);
		let outcome = "pass";
		if (evaluation.aa === "fail") outcome = "fail";
		else if (evaluation.aaa === "fail") outcome = "needs-review";
		return makeFinding({
			id: `${node.id}-contrast-text`,
			category: "contrast",
			criterionIds: ["1.4.3", "1.4.6"],
			title: `${node.name} text contrast`,
			outcome,
			detail: `${formatRatio(evaluation.ratio)} · ${sizeLabel} · AA ${evaluation.aa} (needs ${evaluation.requiredAa}:1) · AAA ${evaluation.aaa} (needs ${evaluation.requiredAaa}:1) · ${fgHex} on ${bgHex}`,
			guidance: evaluation.aa === "fail" ? "Darken the text or lighten the background until the ratio meets 4.5:1, or 3:1 for large text." : evaluation.aaa === "fail" ? "AA is met. Raise the ratio to 7:1 for normal text, or 4.5:1 for large text, if this surface is aiming for AAA." : "This pair meets AA and AAA text contrast.",
			nodeId: node.id,
			nodeName: node.name,
			stamp: {
				kind: "contrast",
				foreground: fgHex,
				background: bgHex,
				sampleLabel: (_node$characters2 = node.characters) !== null && _node$characters2 !== void 0 ? _node$characters2 : node.name
			}
		});
	}
	function evaluateUiNode(document, node, ancestors) {
		const stroke = visibleSolid(node.strokes);
		const fill = visibleSolid(node.fills);
		const sample = stroke !== null && stroke !== void 0 ? stroke : fill;
		if (!(sample === null || sample === void 0 ? void 0 : sample.color) && !hasUnmeasurablePaint([...node.fills, ...node.strokes])) return null;
		const backdrop = resolveBackdrop(ancestors, document.fills);
		if (!(sample === null || sample === void 0 ? void 0 : sample.color) || hasUnmeasurablePaint([...node.fills, ...node.strokes]) || !backdrop.measurable) {
			var _backdrop$reason2;
			return makeFinding({
				id: `${node.id}-contrast-ui`,
				category: "contrast",
				criterionIds: ["1.4.11"],
				title: `${node.name} UI contrast`,
				outcome: "needs-review",
				detail: (_backdrop$reason2 = backdrop.reason) !== null && _backdrop$reason2 !== void 0 ? _backdrop$reason2 : "The control boundary uses a fill that cannot be measured automatically.",
				guidance: "Measure the control edge or icon against adjacent colours. Non-text UI needs at least 3:1.",
				nodeId: node.id,
				nodeName: node.name
			});
		}
		const rgba = paintWithNodeOpacity(sample, node.opacity);
		if (!rgba) return null;
		const foreground = flattenOn(rgba, backdrop.color);
		const evaluation = evaluateUiContrast(foreground, backdrop.color);
		return makeFinding({
			id: `${node.id}-contrast-ui`,
			category: "contrast",
			criterionIds: ["1.4.11"],
			title: `${node.name} UI contrast`,
			outcome: evaluation.uiComponent === "pass" ? "pass" : "fail",
			detail: `${formatRatio(evaluation.ratio)} · UI / graphical object · needs 3:1 · ${rgbToHex$1(foreground)} on ${rgbToHex$1(backdrop.color)}`,
			guidance: evaluation.uiComponent === "pass" ? "The control boundary meets 3:1 against the adjacent background." : "Strengthen the border, icon, or fill so the control reaches 3:1 against nearby colours.",
			nodeId: node.id,
			nodeName: node.name,
			stamp: {
				kind: "contrast",
				foreground: rgbToHex$1(foreground),
				background: rgbToHex$1(backdrop.color),
				sampleLabel: `${node.name} boundary`
			}
		});
	}
	// src/checks/dragging-check.ts
	var DRAG_PATTERN = /\b(drag(?:[- ]?handle)?|slider|reorder(?:able)?|sortable|kanban|map[- ]?pan|grabber|swipe|scrubber)\b/i;
	var ALTERNATIVE_PATTERN = /\b(move up|move down|move left|move right|increment|decrement|stepper|nudge|previous|next|single[- ]pointer|dragging alternative|use buttons|plus|minus|\+|−)\b/i;
	var MAP_PATTERN = /\b(map[- ]?pan|map)\b/i;
	function isDragNode(node) {
		return DRAG_PATTERN.test(nodeText(node));
	}
	function hasLocalAlternative(node, document) {
		if (ALTERNATIVE_PATTERN.test(nodeText(node))) return true;
		return walkNodes(document.children).map((visit) => visit.node).some((other) => other.id !== node.id && ALTERNATIVE_PATTERN.test(nodeText(other)));
	}
	function checkDragging(document) {
		const dragNodes = walkNodes(document.children).map((visit) => visit.node).filter((node) => isDragNode(node));
		if (dragNodes.length === 0) return [makeFinding({
			id: `${document.id}-drag-none`,
			category: "dragging",
			criterionIds: ["2.5.7"],
			title: "Dragging movements",
			outcome: "pass",
			detail: "No drag handles, sliders, or reorderable surfaces were found.",
			guidance: "If a later state adds dragging, pair it with a single-pointer control."
		})];
		const haystack = annotationHaystack(document);
		return dragNodes.map((node) => {
			const alternative = hasLocalAlternative(node, document) || ALTERNATIVE_PATTERN.test(haystack);
			const mapLike = MAP_PATTERN.test(nodeText(node));
			if (alternative) return makeFinding({
				id: `${node.id}-drag`,
				category: "dragging",
				criterionIds: ["2.5.7"],
				title: `${node.name} dragging alternative`,
				outcome: "pass",
				detail: "A single-pointer alternative is present beside this dragging action.",
				guidance: "Keep the buttons or fields available in every state that supports dragging.",
				nodeId: node.id,
				nodeName: node.name,
				stamp: {
					kind: "target",
					width: node.width,
					height: node.height,
					draggingAlternative: node.notes || "Single-pointer alternative present"
				}
			});
			if (mapLike) return makeFinding({
				id: `${node.id}-drag`,
				category: "dragging",
				criterionIds: ["2.5.7"],
				title: `${node.name} dragging alternative`,
				outcome: "needs-review",
				detail: "Map panning often relies on dragging. Confirm a single-pointer way to reach the same place or complete the task.",
				guidance: "Add zoom, search, or directional controls, or stamp why dragging is essential for this map.",
				nodeId: node.id,
				nodeName: node.name,
				stamp: {
					kind: "target",
					width: node.width,
					height: node.height,
					draggingAlternative: "Add pan buttons or search as a single-pointer alternative."
				}
			});
			return makeFinding({
				id: `${node.id}-drag`,
				category: "dragging",
				criterionIds: ["2.5.7"],
				title: `${node.name} dragging alternative`,
				outcome: "fail",
				detail: "This layer looks draggable and no single-pointer alternative was found.",
				guidance: "Add move, increment, or reorder buttons, or stamp an explicit dragging-alternative note.",
				nodeId: node.id,
				nodeName: node.name,
				stamp: {
					kind: "target",
					width: node.width,
					height: node.height,
					draggingAlternative: "Add a single-pointer alternative for this drag action."
				}
			});
		});
	}
	// src/checks/focus-check.ts
	var FOCUS_NAME = /\b(focus|focused|focus[- ]visible|focus ring|focus outline)\b/i;
	function variantLooksFocused(node) {
		var _node$variantProperti, _node$componentName;
		const values = Object.values((_node$variantProperti = node.variantProperties) !== null && _node$variantProperti !== void 0 ? _node$variantProperti : {}).join(" ");
		return FOCUS_NAME.test(`${node.name} ${values} ${(_node$componentName = node.componentName) !== null && _node$componentName !== void 0 ? _node$componentName : ""}`);
	}
	function findFocusRing(node) {
		if (FOCUS_NAME.test(node.name) && (node.strokeWeight > 0 || node.strokes.length > 0)) return node;
		for (const child of node.children) {
			const nested = findFocusRing(child);
			if (nested) return nested;
		}
	}
	function collectFocusTreatments(document) {
		return walkNodes(document.children).map((visit) => visit.node).filter((node) => variantLooksFocused(node) || Boolean(findFocusRing(node)));
	}
	function checkFocus(document) {
		const findings = [];
		const visits = walkNodes(document.children);
		const focusable = visits.map((visit) => visit.node).filter((node) => isFocusable(node));
		const treatments = collectFocusTreatments(document);
		const sticky = visits.map((visit) => visit.node).filter((node) => isStickyChrome(node, document));
		if (focusable.length === 0) {
			findings.push(makeFinding({
				id: `${document.id}-focus-none`,
				category: "focus",
				criterionIds: [
					"2.4.7",
					"2.4.13",
					"2.4.11",
					"2.4.12"
				],
				title: "Focus appearance",
				outcome: "pass",
				detail: "No focusable controls were found in this frame.",
				guidance: "Name buttons and fields so focus rings and sticky chrome can be checked."
			}));
			return findings;
		}
		for (const node of focusable) findings.push(evaluateFocusAppearance(document, node, treatments));
		findings.push(...evaluateObscuredFocus(document, focusable, sticky));
		return findings;
	}
	function evaluateFocusAppearance(document, node, treatments) {
		var _findFocusRing, _visibleSolid;
		const ownRing = findFocusRing(node);
		const related = treatments.find((item) => item.id !== node.id && (item.componentName === node.componentName || item.name.toLowerCase().includes(node.name.toLowerCase()) || node.name.toLowerCase().includes(item.name.replace(FOCUS_NAME, "").trim().toLowerCase())));
		const ring = ownRing !== null && ownRing !== void 0 ? ownRing : related ? (_findFocusRing = findFocusRing(related)) !== null && _findFocusRing !== void 0 ? _findFocusRing : related : void 0;
		if (!ring) return makeFinding({
			id: `${node.id}-focus-visible`,
			category: "focus",
			criterionIds: ["2.4.7", "2.4.13"],
			title: `${node.name} focus appearance`,
			outcome: "fail",
			detail: "No focus variant or focus ring was found for this control.",
			guidance: "Add a visible focus state with a ring at least 2 px thick and 3:1 contrast against adjacent colours.",
			nodeId: node.id,
			nodeName: node.name,
			stamp: {
				kind: "focus",
				keyNote: "Tab",
				note: `Add a visible focus ring for ${node.name}.`
			}
		});
		const thickness = ring.strokeWeight || (ring.width > 0 && ring.height > 0 ? Math.min(ring.width, ring.height) : 0);
		const stroke = (_visibleSolid = visibleSolid(ring.strokes)) !== null && _visibleSolid !== void 0 ? _visibleSolid : visibleSolid(ring.fills);
		const backdrop = resolveBackdrop([], document.fills);
		let contrastDetail = "contrast not measured";
		let contrastOutcome = "needs-review";
		if (stroke === null || stroke === void 0 ? void 0 : stroke.color) {
			const rgba = paintWithNodeOpacity(stroke, ring.opacity);
			if (rgba) {
				const evaluation = evaluateUiContrast(flattenOn(rgba, backdrop.color), backdrop.color);
				contrastDetail = `${formatRatio(evaluation.ratio)} against ${rgbToHex$1(backdrop.color)}`;
				contrastOutcome = evaluation.uiComponent === "pass" ? "pass" : "fail";
			}
		}
		let outcome = "pass";
		if (thickness < 2 || contrastOutcome === "fail") outcome = "fail";
		else if (thickness < 3 || contrastOutcome === "needs-review") outcome = thickness >= 2 && contrastOutcome === "pass" ? "needs-review" : contrastOutcome;
		if (thickness >= 2 && contrastOutcome === "pass" && thickness < 3) outcome = "needs-review";
		if (thickness >= 3 && contrastOutcome === "pass") outcome = "pass";
		return makeFinding({
			id: `${node.id}-focus-visible`,
			category: "focus",
			criterionIds: ["2.4.7", "2.4.13"],
			title: `${node.name} focus appearance`,
			outcome,
			detail: `Focus ring ${thickness.toFixed(1)} px · ${contrastDetail}`,
			guidance: outcome === "pass" ? "The focus indicator is visible, at least 2 px thick, and meets 3:1 adjacent contrast." : "Draw a focus ring of at least 2 CSS pixels, preferably 3 px, with 3:1 contrast against neighbouring colours.",
			nodeId: node.id,
			nodeName: node.name,
			stamp: {
				kind: "focus",
				keyNote: "Tab",
				note: `${node.name} focus ring ${thickness.toFixed(1)} px`
			}
		});
	}
	function evaluateObscuredFocus(document, focusable, sticky) {
		if (sticky.length === 0) return [makeFinding({
			id: `${document.id}-focus-obscured`,
			category: "focus",
			criterionIds: ["2.4.11", "2.4.12"],
			title: "Focus not obscured",
			outcome: "pass",
			detail: "No sticky header, footer, or banner was found in this frame.",
			guidance: "If chrome becomes sticky at runtime, leave scroll padding so focused controls stay visible."
		})];
		const findings = [];
		for (const control of focusable) {
			const covering = sticky.filter((chrome) => chrome.id !== control.id && boxesOverlap(control, chrome));
			if (covering.length === 0) continue;
			const fullyHidden = covering.some((chrome) => fullyCovered(control, chrome));
			const names = covering.map((chrome) => chrome.name).join(", ");
			findings.push(makeFinding({
				id: `${control.id}-focus-obscured`,
				category: "focus",
				criterionIds: fullyHidden ? ["2.4.11", "2.4.12"] : ["2.4.11", "2.4.12"],
				title: `${control.name} focus not obscured`,
				outcome: fullyHidden ? "fail" : "needs-review",
				detail: fullyHidden ? `${control.name} sits completely under ${names}.` : `${control.name} is partly covered by ${names}. AA allows partial visibility; AAA asks for the whole control to remain visible.`,
				guidance: fullyHidden ? "Move the control out from under sticky chrome, or add scroll padding so keyboard focus is never fully hidden." : "Increase scroll padding or shrink the sticky region so the focused control stays fully visible.",
				nodeId: control.id,
				nodeName: control.name,
				stamp: {
					kind: "focus",
					keyNote: "Tab",
					note: `${control.name} must remain visible above ${names}.`
				}
			}));
		}
		if (findings.length === 0) findings.push(makeFinding({
			id: `${document.id}-focus-obscured`,
			category: "focus",
			criterionIds: ["2.4.11", "2.4.12"],
			title: "Focus not obscured",
			outcome: "pass",
			detail: `Sticky chrome (${sticky.map((node) => node.name).join(", ")}) does not overlap focusable controls.`,
			guidance: "Keep this clearance when the frame scrolls or when banners appear."
		}));
		return findings;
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
	function auditHeadingOutline(entries) {
		const base = validateHeadingOrder(entries.map((entry) => entry.level));
		const issues = [...base.issues];
		const outline = entries.map((entry, index) => {
			var _base$levels$index, _entry$text;
			return {
				level: (_base$levels$index = base.levels[index]) !== null && _base$levels$index !== void 0 ? _base$levels$index : NaN,
				text: ((_entry$text = entry.text) !== null && _entry$text !== void 0 ? _entry$text : "").trim()
			};
		});
		const h1Indexes = outline.map((item, index) => item.level === 1 ? index : -1).filter((index) => index >= 0);
		if (h1Indexes.length > 1) {
			var _h1Indexes$;
			issues.push({
				kind: "multiple-h1",
				index: (_h1Indexes$ = h1Indexes[1]) !== null && _h1Indexes$ !== void 0 ? _h1Indexes$ : 0,
				message: "The outline has more than one H1. Keep a single page title unless the extra H1 is intentional.",
				expected: 1,
				actual: 1
			});
		}
		const seen = /* @__PURE__ */ new Map();
		outline.forEach((item, index) => {
			if (!item.text) {
				issues.push({
					kind: "empty-heading",
					index,
					message: `Heading ${index + 1} has no readable text.`
				});
				return;
			}
			const key = item.text.toLowerCase();
			const previous = seen.get(key);
			if (previous !== void 0) issues.push({
				kind: "duplicate-heading",
				index,
				message: `Heading “${item.text}” repeats the heading at position ${previous + 1}.`
			});
			else seen.set(key, index);
		});
		const blocking = issues.filter((issue) => issue.kind !== "multiple-h1" && issue.kind !== "duplicate-heading");
		const fixes = issues.map((issue) => {
			switch (issue.kind) {
				case "missing-h1": return {
					kind: issue.kind,
					index: issue.index,
					suggestion: "Add an H1 that names the page or frame purpose."
				};
				case "skipped-level":
					var _issue$expected;
					return {
						kind: issue.kind,
						index: issue.index,
						suggestion: `Insert H${(_issue$expected = issue.expected) !== null && _issue$expected !== void 0 ? _issue$expected : "n"} before this heading, or lower the heading to the next sequential level.`
					};
				case "invalid-level": return {
					kind: issue.kind,
					index: issue.index,
					suggestion: "Rename the layer to H1–H6 or stamp a heading level."
				};
				case "multiple-h1": return {
					kind: issue.kind,
					index: issue.index,
					suggestion: "Keep one H1 and demote the extra title to H2."
				};
				case "empty-heading": return {
					kind: issue.kind,
					index: issue.index,
					suggestion: "Give the heading visible text that describes the section."
				};
				case "duplicate-heading": return {
					kind: issue.kind,
					index: issue.index,
					suggestion: "Make each heading unique so the outline distinguishes sections."
				};
			}
		});
		return {
			levels: base.levels,
			issues,
			valid: blocking.length === 0,
			outline,
			fixes
		};
	}
	// src/checks/heading-check.ts
	function collectHeadingOutline(document) {
		return walkNodes(document.children).map((visit) => visit.node).flatMap((node) => {
			const level = headingLevelFromNode(node);
			if (!level) return [];
			return [{
				nodeId: node.id,
				nodeName: node.name,
				level,
				text: headingText(node)
			}];
		});
	}
	function checkHeadings(document) {
		const outline = collectHeadingOutline(document);
		if (outline.length === 0) return {
			outline,
			findings: [makeFinding({
				id: `${document.id}-headings-missing`,
				category: "headings",
				criterionIds: [
					"1.3.1",
					"2.4.6",
					"2.4.10"
				],
				title: "Heading hierarchy",
				outcome: "fail",
				detail: "No H1–H6 headings were found in this frame.",
				guidance: "Mark the page title as H1 and stamp section headings in order."
			})]
		};
		const audit = auditHeadingOutline(outline.map((item) => ({
			level: item.level,
			text: item.text
		})));
		const findings = [];
		if (audit.issues.length === 0) {
			const passFinding = makeFinding({
				id: `${document.id}-headings`,
				category: "headings",
				criterionIds: [
					"1.3.1",
					"2.4.6",
					"2.4.10"
				],
				title: "Heading hierarchy",
				outcome: "pass",
				detail: `Outline ${outline.map((item) => `H${item.level} ${item.text}`).join(" → ")} is sequential.`,
				guidance: "Keep heading levels tied to structure, not visual size."
			});
			if (outline[0]) {
				passFinding.nodeId = outline[0].nodeId;
				passFinding.nodeName = outline[0].nodeName;
			}
			findings.push(passFinding);
			return {
				findings,
				outline
			};
		}
		for (const issue of audit.issues) {
			var _fix$suggestion;
			const item = outline[issue.index];
			const advisory = issue.kind === "multiple-h1" || issue.kind === "duplicate-heading";
			const fix = audit.fixes.find((entry) => entry.kind === issue.kind && entry.index === issue.index);
			const findingInput = {
				id: `${document.id}-headings-${issue.kind}-${issue.index}`,
				category: "headings",
				criterionIds: [
					"1.3.1",
					"2.4.6",
					"2.4.10"
				],
				title: `Heading ${issue.kind.replace(/-/g, " ")}`,
				outcome: advisory ? "needs-review" : "fail",
				detail: issue.message,
				guidance: (_fix$suggestion = fix === null || fix === void 0 ? void 0 : fix.suggestion) !== null && _fix$suggestion !== void 0 ? _fix$suggestion : "Repair the heading outline so it starts at H1 and never skips a level."
			};
			if (item) {
				findingInput.nodeId = item.nodeId;
				findingInput.nodeName = item.nodeName;
				findingInput.stamp = {
					kind: "heading",
					level: `H${item.level}`,
					text: item.text || item.nodeName,
					outline: outline.map((entry) => `H${entry.level}`)
				};
			}
			findings.push(makeFinding(findingInput));
		}
		return {
			findings,
			outline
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
	function center(box) {
		return {
			x: box.x + box.width / 2,
			y: box.y + box.height / 2
		};
	}
	function circleHitsRect(cx, cy, radius, box) {
		const nearestX = Math.min(Math.max(cx, box.x), box.x + box.width);
		const nearestY = Math.min(Math.max(cy, box.y), box.y + box.height);
		const dx = cx - nearestX;
		const dy = cy - nearestY;
		return dx * dx + dy * dy < radius * radius;
	}
	function circlesHit(ax, ay, ar, bx, by, br) {
		const dx = ax - bx;
		const dy = ay - by;
		const limit = ar + br;
		return dx * dx + dy * dy < limit * limit;
	}
	function isUndersized(box) {
		return box.width < 24 || box.height < 24;
	}
	function evaluateSpacingException(target, neighbours) {
		if (!isUndersized(target)) return {
			applies: false,
			nearestGap: null,
			blockedBy: []
		};
		const radius = 12;
		const origin = center(target);
		const blockedBy = [];
		let nearestGap = null;
		for (const neighbour of neighbours) {
			if (neighbour.id === target.id) continue;
			const other = center(neighbour);
			const gap = Math.hypot(origin.x - other.x, origin.y - other.y);
			nearestGap = nearestGap === null ? gap : Math.min(nearestGap, gap);
			if (isUndersized(neighbour)) {
				if (circlesHit(origin.x, origin.y, radius, other.x, other.y, radius)) blockedBy.push(neighbour.id);
			} else if (circleHitsRect(origin.x, origin.y, radius, neighbour)) blockedBy.push(neighbour.id);
		}
		return {
			applies: blockedBy.length === 0,
			nearestGap,
			blockedBy
		};
	}
	// src/checks/target-size-check.ts
	function checkTargetSizes(document) {
		const targets = walkNodes(document.children).map((visit) => visit.node).filter((node) => isInteractive(node));
		if (targets.length === 0) return [makeFinding({
			id: `${document.id}-target-none`,
			category: "target-size",
			criterionIds: ["2.5.8", "2.5.5"],
			title: "Target size",
			outcome: "pass",
			detail: "No interactive targets were found in this frame.",
			guidance: "Name buttons, links, and inputs clearly so the checker can measure hit areas."
		})];
		const boxes = targets.map((node) => ({
			id: node.id,
			x: node.x,
			y: node.y,
			width: node.width,
			height: node.height
		}));
		return targets.map((node) => {
			var _node$notes;
			const size = checkTargetSize(node.width, node.height);
			const spacing = evaluateSpacingException({
				id: node.id,
				x: node.x,
				y: node.y,
				width: node.width,
				height: node.height
			}, boxes);
			const inline = isInlineTarget(node);
			const essential = isEssentialTarget(node);
			const measured = `${Math.round(node.width)}×${Math.round(node.height)} px`;
			let outcome = "pass";
			let detail = `${measured} · AA ${size.aa} · AAA ${size.aaa}`;
			let guidance = "This target meets the 24×24 AA minimum.";
			if (inline || essential) {
				outcome = "needs-review";
				detail = `${measured} · ${inline ? "inline" : "essential"} exception may apply`;
				guidance = inline ? "Inline targets in a sentence can be exempt. Confirm the link sits in running text and is not a standalone control." : "Essential targets can be exempt. Record why the size cannot change.";
			} else if (size.aa === "fail") {
				if (spacing.applies) {
					var _spacing$nearestGap$t, _spacing$nearestGap;
					outcome = size.aaa === "pass" ? "pass" : "needs-review";
					detail = `${measured} · AA spacing exception applies · nearest centre gap ${(_spacing$nearestGap$t = (_spacing$nearestGap = spacing.nearestGap) === null || _spacing$nearestGap === void 0 ? void 0 : _spacing$nearestGap.toFixed(1)) !== null && _spacing$nearestGap$t !== void 0 ? _spacing$nearestGap$t : "n/a"} px · AAA ${size.aaa}`;
					guidance = "The target is under 24×24, but a 24 px circle around it does not collide with another target. Enlarge it to 44×44 if this flow is aiming for AAA.";
				} else {
					outcome = "fail";
					detail = `${measured} · AA fail · spacing blocked by ${spacing.blockedBy.join(", ") || "a neighbour"}`;
					guidance = "Enlarge the hit area to at least 24×24 CSS pixels, or leave 24 px of clear space around the undersized target.";
				}
			} else if (size.aaa === "fail") {
				outcome = "needs-review";
				detail = `${measured} · AA pass · AAA fail (needs 44×44)`;
				guidance = "AA is met. Grow icon buttons and compact controls to 44×44 CSS pixels for AAA target size.";
			}
			return makeFinding({
				id: `${node.id}-target`,
				category: "target-size",
				criterionIds: ["2.5.8", "2.5.5"],
				title: `${node.name} target size`,
				outcome,
				detail,
				guidance,
				nodeId: node.id,
				nodeName: node.name,
				stamp: {
					kind: "target",
					width: node.width,
					height: node.height,
					draggingAlternative: (_node$notes = node.notes) !== null && _node$notes !== void 0 ? _node$notes : ""
				}
			});
		});
	}
	// src/checks/runner.ts
	function groupFindings(findings) {
		return {
			pass: findings.filter((finding) => finding.outcome === "pass"),
			fail: findings.filter((finding) => finding.outcome === "fail"),
			needsReview: findings.filter((finding) => finding.outcome === "needs-review")
		};
	}
	function reportFor(document) {
		const headings = checkHeadings(document);
		const findings = [
			...checkContrast(document),
			...checkTargetSizes(document),
			...checkFocus(document),
			...headings.findings,
			...checkDragging(document),
			...checkAuthAndRedundantEntry(document)
		];
		const groups = groupFindings(findings);
		return {
			documentId: document.id,
			documentName: document.name,
			pageName: document.pageName,
			findings,
			counts: {
				pass: groups.pass.length,
				fail: groups.fail.length,
				needsReview: groups.needsReview.length
			},
			groups,
			headingOutline: headings.outline
		};
	}
	function runDesignChecks(frameOrSelection) {
		var _documents$0$pageName, _documents$;
		const documents = normalizeDocuments(frameOrSelection);
		if (documents.length === 1 && documents[0]) return reportFor(documents[0]);
		const reports = documents.map(reportFor);
		const findings = reports.flatMap((report) => report.findings);
		const groups = groupFindings(findings);
		const headingOutline = reports.flatMap((report) => report.headingOutline);
		return {
			documentId: documents.map((document) => document.id).join(","),
			documentName: documents.map((document) => document.name).join(", ") || "Selection",
			pageName: (_documents$0$pageName = (_documents$ = documents[0]) === null || _documents$ === void 0 ? void 0 : _documents$.pageName) !== null && _documents$0$pageName !== void 0 ? _documents$0$pageName : "Selection",
			findings,
			counts: {
				pass: groups.pass.length,
				fail: groups.fail.length,
				needsReview: groups.needsReview.length
			},
			groups,
			headingOutline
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
		layer.x = placementOrigin$1().x;
		layer.y = placementOrigin$1().y;
		figma.currentPage.appendChild(layer);
		return layer;
	}
	function placementOrigin$1() {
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
	// src/plugin/serialize.ts
	function rgbToBytes(color) {
		return {
			r: Math.round(Math.min(1, Math.max(0, color.r)) * 255),
			g: Math.round(Math.min(1, Math.max(0, color.g)) * 255),
			b: Math.round(Math.min(1, Math.max(0, color.b)) * 255)
		};
	}
	function serializePaints(paints) {
		if (paints === figma.mixed || !Array.isArray(paints)) return [{
			kind: "unknown",
			visible: true
		}];
		return paints.map((paint) => {
			if (paint.visible === false) return {
				kind: "solid",
				visible: false
			};
			if (paint.type === "SOLID") {
				var _paint$opacity;
				return {
					kind: "solid",
					color: _objectSpread2(_objectSpread2({}, rgbToBytes(paint.color)), {}, { a: (_paint$opacity = paint.opacity) !== null && _paint$opacity !== void 0 ? _paint$opacity : 1 }),
					visible: true
				};
			}
			if (paint.type === "IMAGE") return {
				kind: "image",
				visible: true
			};
			if (paint.type.startsWith("GRADIENT")) return {
				kind: "gradient",
				visible: true
			};
			return {
				kind: "unknown",
				visible: true
			};
		});
	}
	function absoluteBox(node) {
		var _positioned$x, _positioned$y;
		const width = "width" in node ? node.width : 0;
		const height = "height" in node ? node.height : 0;
		if ("absoluteTransform" in node) return {
			x: node.absoluteTransform[0][2],
			y: node.absoluteTransform[1][2],
			width,
			height
		};
		const positioned = node;
		return {
			x: (_positioned$x = positioned.x) !== null && _positioned$x !== void 0 ? _positioned$x : 0,
			y: (_positioned$y = positioned.y) !== null && _positioned$y !== void 0 ? _positioned$y : 0,
			width,
			height
		};
	}
	function readFontSize(node) {
		return typeof node.fontSize === "number" ? node.fontSize : void 0;
	}
	function readFontWeight(node) {
		if (typeof node.fontWeight === "number") return node.fontWeight;
		const style = typeof node.fontName === "object" ? node.fontName.style : "";
		if (/bold|black|heavy/i.test(style)) return 700;
		if (style) return 400;
	}
	function serializeDesignNode(node) {
		const box = absoluteBox(node);
		const serialized = {
			id: node.id,
			name: node.name,
			type: node.type,
			x: box.x,
			y: box.y,
			width: box.width,
			height: box.height,
			visible: node.visible,
			opacity: "opacity" in node ? node.opacity : 1,
			fills: "fills" in node ? serializePaints(node.fills) : [],
			strokes: "strokes" in node ? serializePaints(node.strokes) : [],
			strokeWeight: "strokeWeight" in node && typeof node.strokeWeight === "number" ? node.strokeWeight : 0,
			children: []
		};
		if (node.type === "TEXT") {
			serialized.characters = node.characters;
			const fontSize = readFontSize(node);
			if (fontSize !== void 0) serialized.fontSize = fontSize;
			const fontWeight = readFontWeight(node);
			if (fontWeight !== void 0) serialized.fontWeight = fontWeight;
		}
		if (node.type === "INSTANCE") {
			serialized.componentName = node.name;
			try {
				var _node$mainComponent;
				if ((_node$mainComponent = node.mainComponent) === null || _node$mainComponent === void 0 ? void 0 : _node$mainComponent.name) serialized.componentName = node.mainComponent.name;
			} catch (_unused) {
				serialized.componentName = node.name;
			}
			if (node.variantProperties) serialized.variantProperties = _objectSpread2({}, node.variantProperties);
		}
		if (node.type === "COMPONENT") {
			serialized.componentName = node.name;
			if (node.variantProperties) serialized.variantProperties = _objectSpread2({}, node.variantProperties);
		}
		const notes = node.getPluginData("practa11y-notes");
		if (notes) serialized.notes = notes;
		const kitComponentId = node.getPluginData("practa11y-kit-id");
		if (kitComponentId) serialized.kitComponentId = kitComponentId;
		const kitVariant = node.getPluginData("practa11y-kit-variant");
		if (kitVariant) serialized.kitVariant = kitVariant;
		if ("children" in node) serialized.children = node.children.filter((child) => child.name !== ANNOTATION_LAYER_NAME).map((child) => serializeDesignNode(child));
		return serialized;
	}
	function documentFromSceneNode(node) {
		const serialized = serializeDesignNode(node);
		const document = {
			id: serialized.id,
			name: serialized.name,
			pageName: figma.currentPage.name,
			width: serialized.width,
			height: serialized.height,
			fills: serialized.fills,
			children: serialized.children.length > 0 ? serialized.children : [serialized]
		};
		if (serialized.notes) document.notes = serialized.notes;
		if (serialized.kitComponentId) document.kitComponentId = serialized.kitComponentId;
		if (serialized.kitVariant) document.kitVariant = serialized.kitVariant;
		return document;
	}
	function readDesignSelection() {
		const selection = figma.currentPage.selection.filter((node) => node.name !== ANNOTATION_LAYER_NAME);
		if (selection.length > 0) return selection.map((node) => documentFromSceneNode(node));
		const frames = figma.currentPage.children.filter((node) => node.name !== "Practa11y Annotations" && "width" in node);
		if (frames.length === 0) return [{
			id: figma.currentPage.id,
			name: figma.currentPage.name,
			pageName: figma.currentPage.name,
			width: 0,
			height: 0,
			fills: [],
			children: []
		}];
		return frames.map((node) => documentFromSceneNode(node));
	}
	async function focusSceneNode(nodeId) {
		const node = await figma.getNodeByIdAsync(nodeId);
		if (!node || node.type === "DOCUMENT" || node.type === "PAGE") return false;
		const scene = node;
		figma.currentPage.selection = [scene];
		figma.viewport.scrollAndZoomIntoView([scene]);
		return true;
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
	// src/plugin/stamps.ts
	var FONT_REGULAR$1 = {
		family: "Inter",
		style: "Regular"
	};
	var FONT_MEDIUM = {
		family: "Inter",
		style: "Medium"
	};
	var FONT_BOLD$1 = {
		family: "Inter",
		style: "Bold"
	};
	async function loadFonts$1() {
		await Promise.all([
			figma.loadFontAsync(FONT_REGULAR$1),
			figma.loadFontAsync(FONT_MEDIUM),
			figma.loadFontAsync(FONT_BOLD$1)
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
		const val = createText(value, 12, FONT_REGULAR$1, hexToRgb01(PALETTE.light.ink));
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
		const eyebrow = createText(spec.eyebrow.toUpperCase(), 10, FONT_BOLD$1, hexToRgb01(spec.accent));
		eyebrow.resize(innerWidth, eyebrow.height);
		const title = createText(spec.title, 16, FONT_BOLD$1, hexToRgb01(PALETTE.light.ink));
		title.resize(innerWidth, title.height);
		const body = createText(spec.body, 12, FONT_REGULAR$1, hexToRgb01(PALETTE.light.inkMuted));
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
		await loadFonts$1();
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
	// src/kit/catalog.ts
	var KIT_CATALOG = [
		{
			id: "text-input",
			category: "forms",
			name: "Text input",
			summary: "Labelled single-line field with hint, error, disabled, and read-only states.",
			keywords: [
				"input",
				"textbox",
				"email",
				"form"
			],
			variants: [
				{
					id: "default",
					label: "Default"
				},
				{
					id: "focus",
					label: "Focus"
				},
				{
					id: "error",
					label: "Error"
				},
				{
					id: "disabled",
					label: "Disabled"
				},
				{
					id: "read-only",
					label: "Read-only"
				}
			],
			defaultVariant: "default"
		},
		{
			id: "textarea",
			category: "forms",
			name: "Textarea",
			summary: "Multi-line field with a visible label, hint, and 44 px minimum height.",
			keywords: [
				"textarea",
				"multiline",
				"notes"
			],
			variants: [
				{
					id: "default",
					label: "Default"
				},
				{
					id: "focus",
					label: "Focus"
				},
				{
					id: "error",
					label: "Error"
				},
				{
					id: "disabled",
					label: "Disabled"
				}
			],
			defaultVariant: "default"
		},
		{
			id: "select",
			category: "forms",
			name: "Select",
			summary: "Native-style dropdown with a persistent label and keyboard notes.",
			keywords: [
				"select",
				"dropdown",
				"combobox"
			],
			variants: [
				{
					id: "default",
					label: "Default"
				},
				{
					id: "focus",
					label: "Focus"
				},
				{
					id: "error",
					label: "Error"
				},
				{
					id: "disabled",
					label: "Disabled"
				}
			],
			defaultVariant: "default"
		},
		{
			id: "checkbox-group",
			category: "forms",
			name: "Checkbox group",
			summary: "Fieldset and legend grouping with 44 px option rows.",
			keywords: [
				"checkbox",
				"fieldset",
				"legend"
			],
			variants: [
				{
					id: "default",
					label: "Default"
				},
				{
					id: "error",
					label: "Error"
				},
				{
					id: "disabled",
					label: "Disabled"
				}
			],
			defaultVariant: "default"
		},
		{
			id: "radio-group",
			category: "forms",
			name: "Radio group",
			summary: "Fieldset and legend with exclusive choices and arrow-key notes.",
			keywords: [
				"radio",
				"fieldset",
				"legend"
			],
			variants: [
				{
					id: "default",
					label: "Default"
				},
				{
					id: "error",
					label: "Error"
				},
				{
					id: "disabled",
					label: "Disabled"
				}
			],
			defaultVariant: "default"
		},
		{
			id: "date-input",
			category: "forms",
			name: "Date input",
			summary: "Day, month, and year fields with legend, hint, and error.",
			keywords: [
				"date",
				"day",
				"month",
				"year"
			],
			variants: [{
				id: "default",
				label: "Default"
			}, {
				id: "error",
				label: "Error"
			}],
			defaultVariant: "default"
		},
		{
			id: "character-count",
			category: "forms",
			name: "Character count",
			summary: "Textarea with a live remaining or over-limit indicator.",
			keywords: [
				"count",
				"limit",
				"live"
			],
			variants: [{
				id: "default",
				label: "Default"
			}, {
				id: "over-limit",
				label: "Over limit"
			}],
			defaultVariant: "default"
		},
		{
			id: "error-summary",
			category: "forms",
			name: "Error summary",
			summary: "Top-of-form alert linking to fields, plus inline field errors.",
			keywords: [
				"error",
				"alert",
				"summary"
			],
			variants: [{
				id: "default",
				label: "Default"
			}],
			defaultVariant: "default"
		},
		{
			id: "hint-text",
			category: "forms",
			name: "Hint text",
			summary: "Programmatically associated guidance under a visible label.",
			keywords: [
				"hint",
				"help",
				"describedby"
			],
			variants: [{
				id: "default",
				label: "Default"
			}],
			defaultVariant: "default"
		},
		{
			id: "password-input",
			category: "forms",
			name: "Password input",
			summary: "Password field with show/hide toggle, paste support, and password-manager notes.",
			keywords: [
				"password",
				"show",
				"hide",
				"paste"
			],
			variants: [
				{
					id: "hidden",
					label: "Hidden"
				},
				{
					id: "visible",
					label: "Visible"
				},
				{
					id: "error",
					label: "Error"
				}
			],
			defaultVariant: "hidden"
		},
		{
			id: "file-upload",
			category: "forms",
			name: "File upload",
			summary: "Dropzone plus Choose file button, file list, remove control, and error state.",
			keywords: [
				"file",
				"upload",
				"dropzone"
			],
			variants: [
				{
					id: "default",
					label: "Default"
				},
				{
					id: "with-files",
					label: "With files"
				},
				{
					id: "error",
					label: "Error"
				}
			],
			defaultVariant: "default"
		},
		{
			id: "button",
			category: "forms",
			name: "Button",
			summary: "Primary, secondary, destructive, ghost, disabled, loading, and icon buttons.",
			keywords: [
				"button",
				"cta",
				"submit",
				"icon"
			],
			variants: [
				{
					id: "primary",
					label: "Primary"
				},
				{
					id: "secondary",
					label: "Secondary"
				},
				{
					id: "destructive",
					label: "Destructive"
				},
				{
					id: "ghost",
					label: "Ghost"
				},
				{
					id: "disabled",
					label: "Disabled"
				},
				{
					id: "loading",
					label: "Loading"
				},
				{
					id: "icon",
					label: "Icon"
				}
			],
			defaultVariant: "primary"
		},
		{
			id: "skip-link",
			category: "navigation",
			name: "Skip link",
			summary: "Skip to main content, visible on focus, with a 44 px target.",
			keywords: [
				"skip",
				"bypass",
				"main"
			],
			variants: [{
				id: "focus",
				label: "Visible on focus"
			}],
			defaultVariant: "focus"
		},
		{
			id: "header-nav",
			category: "navigation",
			name: "Primary navigation",
			summary: "Header and navigation landmarks, current page, and a responsive menu trigger.",
			keywords: [
				"header",
				"nav",
				"menu",
				"banner"
			],
			variants: [{
				id: "desktop",
				label: "Desktop"
			}, {
				id: "mobile",
				label: "Mobile"
			}],
			defaultVariant: "desktop"
		},
		{
			id: "breadcrumbs",
			category: "navigation",
			name: "Breadcrumbs",
			summary: "Navigation landmark with decorative separators and aria-current on the last item.",
			keywords: [
				"breadcrumb",
				"trail",
				"current"
			],
			variants: [{
				id: "default",
				label: "Default"
			}],
			defaultVariant: "default"
		},
		{
			id: "pagination",
			category: "navigation",
			name: "Pagination",
			summary: "Previous, next, and numbered pages with 44 px targets and current-page state.",
			keywords: [
				"pagination",
				"previous",
				"next",
				"page"
			],
			variants: [{
				id: "default",
				label: "Default"
			}],
			defaultVariant: "default"
		},
		{
			id: "side-nav",
			category: "navigation",
			name: "Side navigation",
			summary: "Grouped section links with nested hierarchy and an active state.",
			keywords: [
				"sidebar",
				"section",
				"nested"
			],
			variants: [{
				id: "default",
				label: "Default"
			}],
			defaultVariant: "default"
		},
		{
			id: "footer",
			category: "navigation",
			name: "Footer",
			summary: "Footer landmark with grouped links and high-contrast legal and accessibility links.",
			keywords: [
				"footer",
				"legal",
				"accessibility"
			],
			variants: [{
				id: "default",
				label: "Default"
			}],
			defaultVariant: "default"
		},
		{
			id: "back-link",
			category: "navigation",
			name: "Back link",
			summary: "Concise back link with a 44 px target and a visible focus indicator.",
			keywords: [
				"back",
				"return",
				"previous"
			],
			variants: [{
				id: "default",
				label: "Default"
			}],
			defaultVariant: "default"
		},
		{
			id: "dialog",
			category: "interactive",
			name: "Dialog",
			summary: "Modal dialog with a named title, focus trap notes, Escape to close, and alert or confirm variants.",
			keywords: [
				"modal",
				"dialog",
				"alertdialog",
				"overlay",
				"confirm"
			],
			variants: [
				{
					id: "trigger",
					label: "Trigger"
				},
				{
					id: "open",
					label: "Open"
				},
				{
					id: "alert",
					label: "Alert"
				},
				{
					id: "confirm",
					label: "Confirm"
				}
			],
			defaultVariant: "open"
		},
		{
			id: "combobox",
			category: "interactive",
			name: "Combobox",
			summary: "Editable combobox with a listbox popup, filtering, empty results, and arrow-key notes.",
			keywords: [
				"combobox",
				"autocomplete",
				"listbox",
				"typeahead"
			],
			variants: [
				{
					id: "collapsed",
					label: "Collapsed"
				},
				{
					id: "expanded",
					label: "Expanded"
				},
				{
					id: "filtered",
					label: "Filtered"
				},
				{
					id: "no-results",
					label: "No results"
				},
				{
					id: "error",
					label: "Error"
				}
			],
			defaultVariant: "expanded"
		},
		{
			id: "tabs",
			category: "interactive",
			name: "Tabs",
			summary: "Tab list with a selected tab, labelled panel, and arrow-key movement.",
			keywords: [
				"tabs",
				"tablist",
				"tabpanel"
			],
			variants: [
				{
					id: "overview",
					label: "Overview"
				},
				{
					id: "history",
					label: "History"
				},
				{
					id: "disabled",
					label: "Disabled tab"
				}
			],
			defaultVariant: "overview"
		},
		{
			id: "tooltip",
			category: "interactive",
			name: "Tooltip",
			summary: "Supplementary tooltip shown on focus or hover, dismissible with Escape.",
			keywords: [
				"tooltip",
				"describedby",
				"hover",
				"focus"
			],
			variants: [{
				id: "rest",
				label: "Rest"
			}, {
				id: "visible",
				label: "Visible"
			}],
			defaultVariant: "visible"
		},
		{
			id: "popover",
			category: "interactive",
			name: "Popover",
			summary: "Non-modal popover with a named title, Escape to close, and focus returned to the trigger.",
			keywords: [
				"popover",
				"non-modal",
				"popup"
			],
			variants: [{
				id: "closed",
				label: "Closed"
			}, {
				id: "open",
				label: "Open"
			}],
			defaultVariant: "open"
		},
		{
			id: "live-announcement",
			category: "interactive",
			name: "Toast and live announcement",
			summary: "Polite and assertive live announcements that do not steal focus, with a dismiss control.",
			keywords: [
				"toast",
				"live",
				"status",
				"alert",
				"announcement"
			],
			variants: [
				{
					id: "polite",
					label: "Polite"
				},
				{
					id: "assertive",
					label: "Assertive"
				},
				{
					id: "with-action",
					label: "With action"
				}
			],
			defaultVariant: "polite"
		},
		{
			id: "page-notice",
			category: "interactive",
			name: "Notification banner",
			summary: "In-page notice for information, success, warning, and error, with a dismiss control.",
			keywords: [
				"notification",
				"banner",
				"notice",
				"alert",
				"status"
			],
			variants: [
				{
					id: "info",
					label: "Information"
				},
				{
					id: "success",
					label: "Success"
				},
				{
					id: "warning",
					label: "Warning"
				},
				{
					id: "error",
					label: "Error"
				}
			],
			defaultVariant: "info"
		},
		{
			id: "sortable-table",
			category: "interactive",
			name: "Sortable table",
			summary: "Table with sortable headers, aria-sort, and Move up / Move down instead of drag-only reordering.",
			keywords: [
				"table",
				"sort",
				"sortable",
				"reorder",
				"grid"
			],
			variants: [
				{
					id: "unsorted",
					label: "Unsorted"
				},
				{
					id: "sorted",
					label: "Sorted"
				},
				{
					id: "reorder",
					label: "Reorder"
				}
			],
			defaultVariant: "sorted"
		},
		{
			id: "accordion",
			category: "disclosure",
			name: "Accordion",
			summary: "Stacked disclosures with header buttons, aria-expanded, and labelled panels.",
			keywords: [
				"accordion",
				"expand",
				"collapse",
				"sections"
			],
			variants: [
				{
					id: "collapsed",
					label: "Collapsed"
				},
				{
					id: "expanded",
					label: "Expanded"
				},
				{
					id: "multi",
					label: "Multiple open"
				}
			],
			defaultVariant: "expanded"
		},
		{
			id: "disclosure",
			category: "disclosure",
			name: "Details and disclosure",
			summary: "Single disclosure with a summary control, aria-expanded, and content in reading order.",
			keywords: [
				"details",
				"summary",
				"disclosure",
				"show",
				"hide"
			],
			variants: [{
				id: "closed",
				label: "Closed"
			}, {
				id: "open",
				label: "Open"
			}],
			defaultVariant: "open"
		},
		{
			id: "task-list",
			category: "content",
			name: "Task list",
			summary: "List of tasks with visible status text and named links.",
			keywords: [
				"task",
				"list",
				"status",
				"progress"
			],
			variants: [{
				id: "default",
				label: "Default"
			}, {
				id: "mixed",
				label: "Mixed status"
			}],
			defaultVariant: "default"
		},
		{
			id: "summary-list",
			category: "content",
			name: "Summary list",
			summary: "Key and value pairs with optional Change actions named for each row.",
			keywords: [
				"summary",
				"review",
				"answers",
				"change"
			],
			variants: [{
				id: "default",
				label: "Default"
			}, {
				id: "with-actions",
				label: "With actions"
			}],
			defaultVariant: "with-actions"
		},
		{
			id: "exit-safety",
			category: "safety",
			name: "Exit and safety",
			summary: "Unsaved-changes, timeout, and leave-page dialogs that warn before data loss.",
			keywords: [
				"exit",
				"unsaved",
				"timeout",
				"leave",
				"safety",
				"session"
			],
			variants: [
				{
					id: "unsaved",
					label: "Unsaved changes"
				},
				{
					id: "timeout",
					label: "Timeout warning"
				},
				{
					id: "confirm-leave",
					label: "Confirm leave"
				}
			],
			defaultVariant: "unsaved"
		}
	];
	function getKitItem(id) {
		return KIT_CATALOG.find((item) => item.id === id);
	}
	function isKitComponentId(value) {
		return KIT_CATALOG.some((item) => item.id === value);
	}
	function resolveVariant(item, variant) {
		if (variant && item.variants.some((entry) => entry.id === variant)) return variant;
		return item.defaultVariant;
	}
	// src/kit/tokens.ts
	function kitTheme(theme = "light") {
		const tokens = PALETTE[theme];
		return {
			name: theme,
			tokens,
			canvas: tokens.canvas,
			surface: tokens.surface,
			raised: tokens.surfaceRaised,
			ink: tokens.ink,
			muted: tokens.inkMuted,
			border: tokens.border,
			primary: tokens.primary,
			primaryOn: tokens.primaryOn,
			accent: tokens.accent,
			fail: tokens.fail,
			failOn: tokens.failOn,
			warning: tokens.warning,
			warningOn: tokens.warningOn,
			focus: tokens.accent
		};
	}
	// src/kit/primitives.ts
	function kitNode(partial) {
		return _objectSpread2({
			visible: true,
			opacity: 1,
			fills: [],
			strokes: [],
			strokeWeight: 0,
			children: []
		}, partial);
	}
	function decorative(node) {
		return _objectSpread2(_objectSpread2({}, node), {}, {
			interactive: false,
			focusable: false
		});
	}
	function kitText(partial) {
		var _partial$fontSize, _partial$fontWeight;
		const node = kitNode({
			id: partial.id,
			name: partial.name,
			type: "TEXT",
			x: partial.x,
			y: partial.y,
			width: partial.width,
			height: partial.height,
			fills: [solidPaint(partial.fill)],
			characters: partial.characters,
			fontSize: (_partial$fontSize = partial.fontSize) !== null && _partial$fontSize !== void 0 ? _partial$fontSize : 16,
			fontWeight: (_partial$fontWeight = partial.fontWeight) !== null && _partial$fontWeight !== void 0 ? _partial$fontWeight : 400,
			interactive: false,
			focusable: false
		});
		if (partial.headingLevel) node.headingLevel = partial.headingLevel;
		if (partial.notes) node.notes = partial.notes;
		return node;
	}
	function heading1(id, text, theme, y = 24) {
		return kitText({
			id,
			name: `H1 ${text}`,
			x: 24,
			y,
			width: 312,
			height: 36,
			characters: text,
			fill: theme.ink,
			fontSize: 28,
			fontWeight: 700,
			headingLevel: 1
		});
	}
	function heading2(id, text, theme, y, x = 24) {
		return kitText({
			id,
			name: `H2 ${text}`,
			x,
			y,
			width: 312,
			height: 28,
			characters: text,
			fill: theme.ink,
			fontSize: 20,
			fontWeight: 700,
			headingLevel: 2
		});
	}
	function focusRing(id, box, theme) {
		return decorative(kitNode({
			id,
			name: "Focus ring",
			type: "RECTANGLE",
			x: box.x - 3,
			y: box.y - 3,
			width: box.width + 6,
			height: box.height + 6,
			strokes: [solidPaint(theme.focus)],
			strokeWeight: 3
		}));
	}
	function labelText(id, text, theme, y, x = 24) {
		return kitText({
			id,
			name: `${text} label`,
			x,
			y,
			width: 312,
			height: 22,
			characters: text,
			fill: theme.ink,
			fontSize: 16,
			fontWeight: 700
		});
	}
	function hintText(id, text, theme, y, x = 24) {
		return kitText({
			id,
			name: "Hint text",
			x,
			y,
			width: 312,
			height: 22,
			characters: text,
			fill: theme.muted,
			fontSize: 16,
			notes: "Programmatically associated with the field through aria-describedby."
		});
	}
	function errorText(id, text, theme, y, x = 24) {
		return kitText({
			id,
			name: "Inline field error",
			x,
			y,
			width: 312,
			height: 22,
			characters: text,
			fill: theme.fail,
			fontSize: 16,
			fontWeight: 700,
			notes: "Inline error associated with the field. Also listed in the error summary."
		});
	}
	function bodyText(id, name, text, theme, box, options = {}) {
		var _options$weight;
		return kitText(_objectSpread2(_objectSpread2({
			id,
			name
		}, box), {}, {
			characters: text,
			fill: options.muted ? theme.muted : theme.ink,
			fontSize: 16,
			fontWeight: (_options$weight = options.weight) !== null && _options$weight !== void 0 ? _options$weight : 400
		}, options.notes ? { notes: options.notes } : {}));
	}
	function controlFrame(partial) {
		var _partial$interactive, _partial$focusable, _partial$fill, _partial$stroke, _partial$children;
		const interactive = (_partial$interactive = partial.interactive) !== null && _partial$interactive !== void 0 ? _partial$interactive : true;
		const focusable = (_partial$focusable = partial.focusable) !== null && _partial$focusable !== void 0 ? _partial$focusable : interactive;
		const node = kitNode({
			id: partial.id,
			name: partial.name,
			type: "FRAME",
			x: partial.x,
			y: partial.y,
			width: partial.width,
			height: partial.height,
			fills: [solidPaint((_partial$fill = partial.fill) !== null && _partial$fill !== void 0 ? _partial$fill : partial.theme.surface)],
			strokes: [solidPaint((_partial$stroke = partial.stroke) !== null && _partial$stroke !== void 0 ? _partial$stroke : partial.theme.border)],
			strokeWeight: 2,
			interactive,
			focusable,
			children: (_partial$children = partial.children) !== null && _partial$children !== void 0 ? _partial$children : []
		});
		if (partial.notes) node.notes = partial.notes;
		if (partial.componentName) node.componentName = partial.componentName;
		if (partial.variantProperties) node.variantProperties = partial.variantProperties;
		if (focusable) node.children = [...node.children, focusRing(`${partial.id}-focus`, partial, partial.theme)];
		return node;
	}
	function textControl(partial) {
		var _partial$valueFill;
		const value = kitText({
			id: `${partial.id}-value`,
			name: `${partial.name} value`,
			x: partial.x + 12,
			y: partial.y + 11,
			width: partial.width - 24,
			height: 22,
			characters: partial.value,
			fill: (_partial$valueFill = partial.valueFill) !== null && _partial$valueFill !== void 0 ? _partial$valueFill : partial.theme.ink,
			fontSize: 16
		});
		return controlFrame(_objectSpread2(_objectSpread2({}, partial), {}, { children: [value] }));
	}
	function actionButton(partial) {
		var _partial$name, _partial$stroke2;
		const width = Math.max(partial.width, 44);
		const height = Math.max(partial.height, 44);
		const label = kitText({
			id: `${partial.id}-label`,
			name: `${partial.label} label`,
			x: partial.x + 12,
			y: partial.y + 11,
			width: width - 24,
			height: 22,
			characters: partial.label,
			fill: partial.labelFill,
			fontSize: 16,
			fontWeight: 700
		});
		return controlFrame(_objectSpread2(_objectSpread2(_objectSpread2({
			id: partial.id,
			name: (_partial$name = partial.name) !== null && _partial$name !== void 0 ? _partial$name : `${partial.label} button`,
			x: partial.x,
			y: partial.y,
			width,
			height,
			theme: partial.theme,
			fill: partial.fill,
			stroke: (_partial$stroke2 = partial.stroke) !== null && _partial$stroke2 !== void 0 ? _partial$stroke2 : partial.fill,
			children: [label]
		}, partial.notes ? { notes: partial.notes } : {}), partial.interactive !== void 0 ? { interactive: partial.interactive } : {}), partial.focusable !== void 0 ? { focusable: partial.focusable } : {}));
	}
	function linkControl(partial) {
		var _partial$name2, _partial$notes;
		const width = Math.max(partial.width, 44);
		const height = Math.max(partial.height, 44);
		const name = (_partial$name2 = partial.name) !== null && _partial$name2 !== void 0 ? _partial$name2 : `${partial.label} link`;
		const label = kitText({
			id: `${partial.id}-label`,
			name: `${partial.label} link label`,
			x: partial.x + 8,
			y: partial.y + 11,
			width: width - 16,
			height: 22,
			characters: partial.label,
			fill: partial.theme.primary,
			fontSize: 16,
			fontWeight: partial.current ? 700 : 400,
			notes: partial.current ? "aria-current=\"page\"" : "Underline the link so colour is not the only cue."
		});
		return controlFrame({
			id: partial.id,
			name,
			x: partial.x,
			y: partial.y,
			width,
			height,
			theme: partial.theme,
			fill: partial.theme.surface,
			stroke: partial.current ? partial.theme.primary : partial.theme.border,
			children: [label],
			notes: (_partial$notes = partial.notes) !== null && _partial$notes !== void 0 ? _partial$notes : partial.current ? "Current page. aria-current=\"page\"." : "Standalone navigation link."
		});
	}
	function wrapComponent(id, name, theme, height, children, notes, width = 360) {
		const node = kitNode({
			id,
			name,
			type: "COMPONENT",
			x: 0,
			y: 0,
			width,
			height,
			fills: [solidPaint(theme.canvas)],
			interactive: false,
			focusable: false,
			componentName: name,
			children
		});
		if (notes) node.notes = notes;
		return node;
	}
	function maxBottom(nodes) {
		return nodes.reduce((bottom, node) => Math.max(bottom, node.y + node.height), 0);
	}
	// src/kit/forms.ts
	function fieldStroke(theme, state) {
		if (state === "error") return theme.fail;
		if (state === "focus") return theme.focus;
		return theme.border;
	}
	function fieldFill(theme, state) {
		if (state === "disabled" || state === "read-only") return theme.raised;
		return theme.surface;
	}
	function labelledField(options) {
		var _options$height, _options$notes;
		const nodes = [];
		let y = options.y;
		nodes.push(labelText(`${options.prefix}-label`, options.label, options.theme, y));
		y += 26;
		if (options.hint) {
			nodes.push(hintText(`${options.prefix}-hint`, options.hint, options.theme, y));
			y += 26;
		}
		if (options.error) {
			nodes.push(errorText(`${options.prefix}-error`, options.error, options.theme, y));
			y += 26;
		}
		const height = (_options$height = options.height) !== null && _options$height !== void 0 ? _options$height : 44;
		const disabled = options.state === "disabled";
		nodes.push(textControl({
			id: `${options.prefix}-field`,
			name: `${options.label} field`,
			x: 24,
			y,
			width: 312,
			height,
			theme: options.theme,
			value: options.value,
			fill: fieldFill(options.theme, options.state),
			stroke: fieldStroke(options.theme, options.state),
			interactive: !disabled,
			focusable: !disabled,
			notes: (_options$notes = options.notes) !== null && _options$notes !== void 0 ? _options$notes : disabled ? "Disabled field. Not in the Tab order." : options.state === "read-only" ? "Read-only field. Focusable, not editable." : "Visible label, hint, and 44 px target."
		}));
		y += height + 12;
		return {
			nodes,
			nextY: y
		};
	}
	function finish$2(id, title, theme, children, notes) {
		return wrapComponent(id, title, theme, Math.max(maxBottom(children) + 24, 160), children, notes);
	}
	function generateTextInput(theme, variant) {
		const state = [
			"default",
			"focus",
			"error",
			"disabled",
			"read-only"
		].includes(variant) ? variant : "default";
		const children = [heading1("text-input-h1", "Text input", theme)];
		const field = labelledField(_objectSpread2({
			prefix: "text-input",
			theme,
			y: 72,
			label: "Account identifier",
			hint: "Use the identifier you check most often.",
			value: state === "default" ? "" : "alex@examplecorp.com",
			state
		}, state === "error" ? { error: "Enter an account identifier in the correct format, such as name@examplecorp.com." } : {}));
		children.push(...field.nodes);
		return finish$2("kit-text-input", `Practa11y / Text input / ${state}`, theme, children);
	}
	function generateTextarea(theme, variant) {
		const state = [
			"default",
			"focus",
			"error",
			"disabled"
		].includes(variant) ? variant : "default";
		const children = [heading1("textarea-h1", "Textarea", theme)];
		const field = labelledField(_objectSpread2({
			prefix: "textarea",
			theme,
			y: 72,
			label: "Project notes",
			hint: "You can enter up to 200 characters.",
			value: "Kickoff notes for the accessibility review.",
			state,
			height: 120
		}, state === "error" ? { error: "Enter project notes before continuing." } : {}));
		children.push(...field.nodes);
		return finish$2("kit-textarea", `Practa11y / Textarea / ${state}`, theme, children);
	}
	function generateSelect(theme, variant) {
		const state = [
			"default",
			"focus",
			"error",
			"disabled"
		].includes(variant) ? variant : "default";
		const children = [heading1("select-h1", "Select", theme)];
		let y = 72;
		children.push(labelText("select-label", "Country", theme, y));
		y += 26;
		children.push(hintText("select-hint", "Choose the country for this postal region.", theme, y));
		y += 26;
		if (state === "error") {
			children.push(errorText("select-error", "Select a country.", theme, y));
			y += 26;
		}
		const disabled = state === "disabled";
		const select = textControl({
			id: "select-field",
			name: "Country select",
			x: 24,
			y,
			width: 312,
			height: 44,
			theme,
			value: "United Kingdom",
			fill: fieldFill(theme, state),
			stroke: fieldStroke(theme, state),
			interactive: !disabled,
			focusable: !disabled,
			notes: "Native-style select. Keyboard users can open the list with Enter or Arrow keys."
		});
		select.children.push(kitText({
			id: "select-chevron",
			name: "Select chevron",
			x: 304,
			y: y + 11,
			width: 20,
			height: 22,
			characters: "▾",
			fill: theme.ink,
			fontSize: 16,
			notes: "Decorative indicator. The accessible name comes from the Country label."
		}));
		children.push(select);
		return finish$2("kit-select", `Practa11y / Select / ${state}`, theme, children);
	}
	function optionRow(prefix, theme, y, label, kind, checked, disabled) {
		const mark = kind === "checkbox" ? checked ? "[x]" : "[ ]" : checked ? "(x)" : "( )";
		const glyph = kitText({
			id: `${prefix}-glyph`,
			name: `${label} ${kind} mark`,
			x: 34,
			y: y + 11,
			width: 24,
			height: 22,
			characters: mark,
			fill: theme.ink,
			fontSize: 16,
			notes: "Visual state is also exposed in the accessible name."
		});
		const text = kitText({
			id: `${prefix}-text`,
			name: `${label} option text`,
			x: 64,
			y: y + 11,
			width: 260,
			height: 22,
			characters: label,
			fill: theme.ink,
			fontSize: 16
		});
		return controlFrame({
			id: prefix,
			name: `${label} ${kind}`,
			x: 24,
			y,
			width: 312,
			height: 44,
			theme,
			fill: disabled ? theme.raised : theme.surface,
			interactive: !disabled,
			focusable: !disabled,
			notes: `${kind} option. 44 px hit area. ${checked ? "Checked." : "Not checked."}`,
			children: [glyph, text]
		});
	}
	function generateCheckboxGroup(theme, variant) {
		const state = variant === "error" || variant === "disabled" ? variant : "default";
		const disabled = state === "disabled";
		const children = [heading1("checkbox-h1", "Checkbox group", theme)];
		const group = kitNode({
			id: "checkbox-fieldset",
			name: "Contact preferences fieldset",
			type: "FRAME",
			x: 24,
			y: 72,
			width: 312,
			height: 248,
			fills: [],
			interactive: false,
			focusable: false,
			notes: "Fieldset groups the checkboxes. The legend is the group name.",
			children: []
		});
		children.push(group);
		children.push(kitText({
			id: "checkbox-legend",
			name: "Contact preferences legend",
			x: 24,
			y: 72,
			width: 312,
			height: 24,
			characters: "Contact preferences",
			fill: theme.ink,
			fontSize: 16,
			fontWeight: 700,
			notes: "Legend for the checkbox fieldset."
		}));
		children.push(hintText("checkbox-hint", "Select all that apply.", theme, 100));
		let y = 128;
		if (state === "error") {
			children.push(errorText("checkbox-error", "Select at least one contact preference.", theme, y));
			y += 26;
		}
		children.push(optionRow("checkbox-inbox", theme, y, "Inbox", "checkbox", true, disabled));
		y += 52;
		children.push(optionRow("checkbox-voice", theme, y, "Voice call", "checkbox", false, disabled));
		y += 52;
		children.push(optionRow("checkbox-post", theme, y, "Post", "checkbox", false, disabled));
		group.height = y + 44 - 72;
		return finish$2("kit-checkbox-group", `Practa11y / Checkbox group / ${state}`, theme, children);
	}
	function generateRadioGroup(theme, variant) {
		const state = variant === "error" || variant === "disabled" ? variant : "default";
		const disabled = state === "disabled";
		const children = [heading1("radio-h1", "Radio group", theme)];
		children.push(kitText({
			id: "radio-legend",
			name: "Delivery speed legend",
			x: 24,
			y: 72,
			width: 312,
			height: 24,
			characters: "Delivery speed",
			fill: theme.ink,
			fontSize: 16,
			fontWeight: 700,
			notes: "Legend for the radio fieldset."
		}));
		children.push(hintText("radio-hint", "Choose one option.", theme, 100));
		let y = 128;
		if (state === "error") {
			children.push(errorText("radio-error", "Select a delivery speed.", theme, y));
			y += 26;
		}
		children.push(optionRow("radio-standard", theme, y, "Standard", "radio", true, disabled));
		y += 52;
		children.push(optionRow("radio-express", theme, y, "Express", "radio", false, disabled));
		y += 52;
		children.push(optionRow("radio-collect", theme, y, "Collect", "radio", false, disabled));
		return finish$2("kit-radio-group", `Practa11y / Radio group / ${state}`, theme, children);
	}
	function generateDateInput(theme, variant) {
		const error = variant === "error";
		const children = [heading1("date-h1", "Date input", theme)];
		children.push(kitText({
			id: "date-legend",
			name: "Start date legend",
			x: 24,
			y: 72,
			width: 312,
			height: 24,
			characters: "Start date",
			fill: theme.ink,
			fontSize: 16,
			fontWeight: 700,
			notes: "Fieldset legend for day, month, and year."
		}));
		children.push(hintText("date-hint", "For example, 27 3 2026.", theme, 100));
		let y = 128;
		if (error) {
			children.push(errorText("date-error", "Enter a start date.", theme, y));
			y += 26;
		}
		const parts = [
			{
				id: "day",
				label: "Day",
				value: "27",
				width: 72
			},
			{
				id: "month",
				label: "Month",
				value: "3",
				width: 88
			},
			{
				id: "year",
				label: "Year",
				value: "2026",
				width: 112
			}
		];
		let x = 24;
		for (const part of parts) {
			children.push(labelText(`date-${part.id}-label`, part.label, theme, y, x));
			children.push(textControl({
				id: `date-${part.id}-field`,
				name: `${part.label} field`,
				x,
				y: y + 26,
				width: part.width,
				height: 44,
				theme,
				value: part.value,
				stroke: error ? theme.fail : theme.border,
				notes: `${part.label} part of the start date.`
			}));
			x += part.width + 12;
		}
		return finish$2("kit-date-input", `Practa11y / Date input / ${error ? "error" : "default"}`, theme, children);
	}
	function generateCharacterCount(theme, variant) {
		const over = variant === "over-limit";
		const children = [heading1("count-h1", "Character count", theme)];
		const field = labelledField(_objectSpread2({
			prefix: "count",
			theme,
			y: 72,
			label: "Short bio",
			hint: "You can enter up to 200 characters.",
			value: over ? "This biography is intentionally longer than the allowed limit so the live counter can show how many characters to remove." : "Designer working on public-service forms.",
			state: over ? "error" : "default",
			height: 120
		}, over ? { error: "Short bio must be 200 characters or fewer." } : {}));
		children.push(...field.nodes);
		children.push(kitText({
			id: "count-live",
			name: "Character count live status",
			x: 24,
			y: field.nextY,
			width: 312,
			height: 22,
			characters: over ? "18 characters over the limit" : "154 characters remaining",
			fill: over ? theme.fail : theme.muted,
			fontSize: 16,
			fontWeight: 700,
			notes: "Live remaining or over-limit indicator. Announced politely as the value changes."
		}));
		return finish$2("kit-character-count", `Practa11y / Character count / ${over ? "over-limit" : "default"}`, theme, children);
	}
	function generateErrorSummary(theme, _variant) {
		const children = [heading1("error-h1", "Error summary", theme)];
		const summary = kitNode({
			id: "error-summary-region",
			name: "Error summary alert",
			type: "FRAME",
			x: 24,
			y: 72,
			width: 312,
			height: 168,
			fills: [solidPaintSurface(theme)],
			strokes: [{
				kind: "solid",
				color: hex$1(theme.fail),
				visible: true
			}],
			strokeWeight: 3,
			interactive: false,
			focusable: false,
			notes: "Alert region at the top of the form. Focus moves here after a failed submit.",
			children: []
		});
		children.push(summary);
		children.push(heading2("error-h2", "There is a problem", theme, 84));
		children.push(linkLike(theme, "error-link-account", 124, "Enter an account identifier"), linkLike(theme, "error-link-country", 172, "Select a country"));
		const email = labelledField({
			prefix: "error-account",
			theme,
			y: 256,
			label: "Account identifier",
			value: "",
			state: "error",
			error: "Enter an account identifier."
		});
		children.push(...email.nodes);
		return finish$2("kit-error-summary", "Practa11y / Error summary / default", theme, children, "Top-of-form alert with links to fields, plus inline field errors.");
	}
	function hex$1(color) {
		const value = color.replace("#", "");
		return {
			r: Number.parseInt(value.slice(0, 2), 16),
			g: Number.parseInt(value.slice(2, 4), 16),
			b: Number.parseInt(value.slice(4, 6), 16),
			a: 1
		};
	}
	function solidPaintSurface(theme) {
		return {
			kind: "solid",
			color: hex$1(theme.surface),
			visible: true
		};
	}
	function linkLike(theme, id, y, label) {
		return actionButton({
			id,
			name: `${label} link`,
			x: 36,
			y,
			width: 288,
			height: 44,
			theme,
			label,
			fill: theme.surface,
			labelFill: theme.primary,
			stroke: theme.border,
			notes: "Error summary link moves focus to the matching field."
		});
	}
	function generateHintText(theme, _variant) {
		const children = [heading1("hint-h1", "Hint text", theme)];
		const field = labelledField({
			prefix: "hint",
			theme,
			y: 72,
			label: "Account reference",
			hint: "This is printed on the front of your welcome letter. It is 10 characters long.",
			value: "",
			state: "default",
			notes: "Hint is programmatically associated with the field."
		});
		children.push(...field.nodes);
		return finish$2("kit-hint-text", "Practa11y / Hint text / default", theme, children);
	}
	function generatePasswordInput(theme, variant) {
		const visible = variant === "visible";
		const error = variant === "error";
		const children = [heading1("password-h1", "Password input", theme)];
		let y = 72;
		children.push(labelText("password-label", "Password", theme, y));
		y += 26;
		children.push(hintText("password-hint", "Paste is allowed. Password managers can fill this field.", theme, y));
		y += 26;
		if (error) {
			children.push(errorText("password-error", "Enter your password.", theme, y));
			y += 26;
		}
		children.push(textControl({
			id: "password-field",
			name: "Password field",
			x: 24,
			y,
			width: 208,
			height: 44,
			theme,
			value: visible ? "correct-horse" : "••••••••••••",
			stroke: error ? theme.fail : theme.border,
			notes: "Paste allowed. Password manager supported. Autocomplete is on."
		}));
		children.push(actionButton({
			id: "password-toggle",
			name: visible ? "Hide password button" : "Show password button",
			x: 244,
			y,
			width: 92,
			height: 44,
			theme,
			label: visible ? "Hide" : "Show",
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: "Accessible toggle. Does not block paste. WCAG 3.3.8 friendly."
		}));
		return finish$2("kit-password-input", `Practa11y / Password input / ${error ? "error" : visible ? "visible" : "hidden"}`, theme, children, "Paste allowed. Password manager supported.");
	}
	function generateFileUpload(theme, variant) {
		const error = variant === "error";
		const withFiles = variant === "with-files" || error;
		const children = [heading1("file-h1", "File upload", theme)];
		let y = 72;
		children.push(labelText("file-label", "Supporting documents", theme, y));
		y += 26;
		children.push(hintText("file-hint", "PDF or PNG, up to 10 MB. Use Choose file or drop files onto the target.", theme, y));
		y += 26;
		if (error) {
			children.push(errorText("file-error", "The selected file is larger than 10 MB.", theme, y));
			y += 26;
		}
		const drop = kitNode({
			id: "file-dropzone",
			name: "File upload dropzone",
			type: "FRAME",
			x: 24,
			y,
			width: 312,
			height: 120,
			fills: [{
				kind: "solid",
				color: hex$1(theme.surface),
				visible: true
			}],
			strokes: [{
				kind: "solid",
				color: hex$1(error ? theme.fail : theme.border),
				visible: true
			}],
			strokeWeight: 2,
			interactive: false,
			focusable: false,
			notes: "Drop target. Single-pointer alternative: Choose file button.",
			children: [bodyText("file-drop-copy", "Dropzone instructions", "Drop files here or use Choose file.", theme, {
				x: 40,
				y: y + 48,
				width: 280,
				height: 22
			})]
		});
		children.push(drop);
		y += 132;
		children.push(actionButton({
			id: "file-choose",
			name: "Choose file button",
			x: 24,
			y,
			width: 148,
			height: 44,
			theme,
			label: "Choose file",
			fill: theme.primary,
			labelFill: theme.primaryOn,
			notes: "Single-pointer alternative for adding a file."
		}));
		y += 56;
		if (withFiles) {
			children.push(bodyText("file-name", "Uploaded file name", "review-notes.pdf", theme, {
				x: 24,
				y: y + 11,
				width: 180,
				height: 22
			}));
			children.push(actionButton({
				id: "file-remove",
				name: "Remove file button",
				x: 220,
				y,
				width: 116,
				height: 44,
				theme,
				label: "Remove",
				fill: theme.surface,
				labelFill: theme.ink,
				stroke: theme.border,
				notes: "Removes review-notes.pdf from the upload list."
			}));
		}
		return finish$2("kit-file-upload", `Practa11y / File upload / ${error ? "error" : withFiles ? "with-files" : "default"}`, theme, children);
	}
	function generateButton(theme, variant) {
		var _styles$variant;
		const children = [heading1("button-h1", "Button", theme)];
		const y = 80;
		if (variant === "icon") {
			children.push(actionButton({
				id: "button-icon",
				name: "Close dialog icon button",
				x: 24,
				y,
				width: 44,
				height: 44,
				theme,
				label: "×",
				fill: theme.surface,
				labelFill: theme.ink,
				stroke: theme.border,
				notes: "Accessible name: Close dialog. 44×44 target."
			}));
			children.push(bodyText("button-icon-name", "Icon button accessible name", "Close dialog", theme, {
				x: 80,
				y: 91,
				width: 200,
				height: 22
			}));
			return finish$2("kit-button", "Practa11y / Button / icon", theme, children);
		}
		const styles = {
			primary: {
				fill: theme.primary,
				labelFill: theme.primaryOn,
				stroke: theme.primary,
				label: "Continue",
				notes: "Primary action."
			},
			secondary: {
				fill: theme.surface,
				labelFill: theme.ink,
				stroke: theme.border,
				label: "Save draft",
				notes: "Secondary action."
			},
			destructive: {
				fill: theme.fail,
				labelFill: theme.failOn,
				stroke: theme.fail,
				label: "Delete item",
				notes: "Destructive action. Confirm before irreversible change."
			},
			ghost: {
				fill: theme.surface,
				labelFill: theme.primary,
				stroke: theme.primary,
				label: "Learn more",
				notes: "Ghost action with a visible 3:1 border."
			},
			disabled: {
				fill: theme.raised,
				labelFill: theme.ink,
				stroke: theme.border,
				label: "Continue",
				notes: "Disabled. Not in the Tab order. Contrast stays at AAA.",
				interactive: false,
				focusable: false
			},
			loading: {
				fill: theme.primary,
				labelFill: theme.primaryOn,
				stroke: theme.primary,
				label: "Saving…",
				notes: "Loading state. Announce progress politely and keep the control named."
			}
		};
		const style = (_styles$variant = styles[variant]) !== null && _styles$variant !== void 0 ? _styles$variant : styles.primary;
		if (!style) return finish$2("kit-button", "Practa11y / Button / primary", theme, children);
		children.push(actionButton(_objectSpread2(_objectSpread2({
			id: `button-${variant}`,
			name: `${style.label} button`,
			x: 24,
			y,
			width: 168,
			height: 44,
			theme,
			label: style.label,
			fill: style.fill,
			labelFill: style.labelFill,
			stroke: style.stroke,
			notes: style.notes
		}, style.interactive !== void 0 ? { interactive: style.interactive } : {}), style.focusable !== void 0 ? { focusable: style.focusable } : {})));
		return finish$2("kit-button", `Practa11y / Button / ${styles[variant] ? variant : "primary"}`, theme, children);
	}
	function generateFormComponent(id, theme, variant) {
		switch (id) {
			case "text-input": return generateTextInput(theme, variant);
			case "textarea": return generateTextarea(theme, variant);
			case "select": return generateSelect(theme, variant);
			case "checkbox-group": return generateCheckboxGroup(theme, variant);
			case "radio-group": return generateRadioGroup(theme, variant);
			case "date-input": return generateDateInput(theme, variant);
			case "character-count": return generateCharacterCount(theme, variant);
			case "error-summary": return generateErrorSummary(theme, variant);
			case "hint-text": return generateHintText(theme, variant);
			case "password-input": return generatePasswordInput(theme, variant);
			case "file-upload": return generateFileUpload(theme, variant);
			case "button": return generateButton(theme, variant);
			default: throw new Error(`Unknown form component: ${id}`);
		}
	}
	// src/kit/navigation.ts
	function finish$1(id, title, theme, children, notes) {
		return wrapComponent(id, title, theme, Math.max(maxBottom(children) + 24, 160), children, notes);
	}
	function generateSkipLink(theme, _variant) {
		return finish$1("kit-skip-link", "Practa11y / Skip link / focus", theme, [
			heading1("skip-h1", "Skip link", theme),
			bodyText("skip-note", "Skip link guidance", "The first Tab stop reveals this link and moves focus to main content.", theme, {
				x: 24,
				y: 72,
				width: 312,
				height: 44
			}, { muted: true }),
			linkControl({
				id: "skip-link",
				name: "Skip to main content link",
				x: 24,
				y: 128,
				width: 220,
				height: 44,
				theme,
				label: "Skip to main content",
				notes: "Visible on focus. Target is at least 44×44. Moves focus to the main landmark."
			})
		]);
	}
	function generateHeaderNav(theme, variant) {
		const mobile = variant === "mobile";
		const children = [heading1("nav-h1", "Primary navigation", theme)];
		const bar = kitNode({
			id: "nav-bar",
			name: "Primary navigation bar",
			type: "FRAME",
			x: 24,
			y: 72,
			width: 312,
			height: mobile ? 168 : 120,
			fills: [{
				kind: "solid",
				color: hex(theme.surface),
				visible: true
			}],
			strokes: [{
				kind: "solid",
				color: hex(theme.border),
				visible: true
			}],
			strokeWeight: 2,
			interactive: false,
			focusable: false,
			notes: "Page landmark with primary navigation. Current page is marked.",
			children: []
		});
		children.push(bar);
		children.push(kitText({
			id: "nav-brand",
			name: "Product name",
			x: 36,
			y: 84,
			width: 160,
			height: 22,
			characters: "Practa11y",
			fill: theme.ink,
			fontSize: 16,
			fontWeight: 700
		}));
		children.push(actionButton({
			id: "nav-menu",
			name: "Menu button",
			x: 236,
			y: 80,
			width: 88,
			height: 44,
			theme,
			label: "Menu",
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: "Responsive menu trigger. 44×44 target. Expands the primary navigation."
		}));
		if (mobile) children.push(linkControl({
			id: "nav-home",
			x: 36,
			y: 132,
			width: 120,
			height: 44,
			theme,
			label: "Home"
		}), linkControl({
			id: "nav-forms",
			x: 36,
			y: 180,
			width: 120,
			height: 44,
			theme,
			label: "Forms",
			current: true
		}));
		else children.push(linkControl({
			id: "nav-home",
			x: 36,
			y: 132,
			width: 88,
			height: 44,
			theme,
			label: "Home"
		}), linkControl({
			id: "nav-forms",
			x: 132,
			y: 132,
			width: 96,
			height: 44,
			theme,
			label: "Forms",
			current: true
		}), linkControl({
			id: "nav-guides",
			x: 236,
			y: 132,
			width: 88,
			height: 44,
			theme,
			label: "Guides"
		}));
		return finish$1("kit-header-nav", `Practa11y / Primary navigation / ${mobile ? "mobile" : "desktop"}`, theme, children);
	}
	function hex(color) {
		const value = color.replace("#", "");
		return {
			r: Number.parseInt(value.slice(0, 2), 16),
			g: Number.parseInt(value.slice(2, 4), 16),
			b: Number.parseInt(value.slice(4, 6), 16),
			a: 1
		};
	}
	function generateBreadcrumbs(theme, _variant) {
		return finish$1("kit-breadcrumbs", "Practa11y / Breadcrumbs / default", theme, [
			heading1("crumb-h1", "Breadcrumbs", theme),
			bodyText("crumb-note", "Breadcrumb guidance", "Navigation landmark. Separators are decorative.", theme, {
				x: 24,
				y: 72,
				width: 312,
				height: 22
			}, {
				muted: true,
				notes: "nav landmark named Breadcrumb."
			}),
			linkControl({
				id: "crumb-home",
				x: 24,
				y: 108,
				width: 88,
				height: 44,
				theme,
				label: "Home"
			}),
			kitText({
				id: "crumb-sep-1",
				name: "Breadcrumb separator",
				x: 116,
				y: 119,
				width: 16,
				height: 22,
				characters: "/",
				fill: theme.ink,
				fontSize: 16,
				notes: "Decorative separator. Hidden from the accessibility tree."
			}),
			linkControl({
				id: "crumb-forms",
				x: 136,
				y: 108,
				width: 96,
				height: 44,
				theme,
				label: "Forms"
			}),
			kitText({
				id: "crumb-sep-2",
				name: "Breadcrumb separator",
				x: 236,
				y: 119,
				width: 16,
				height: 22,
				characters: "/",
				fill: theme.ink,
				fontSize: 16,
				notes: "Decorative separator. Hidden from the accessibility tree."
			}),
			linkControl({
				id: "crumb-current",
				x: 24,
				y: 160,
				width: 140,
				height: 44,
				theme,
				label: "Text input",
				current: true
			})
		]);
	}
	function generatePagination(theme, _variant) {
		return finish$1("kit-pagination", "Practa11y / Pagination / default", theme, [
			heading1("page-h1", "Pagination", theme),
			linkControl({
				id: "page-prev",
				x: 24,
				y: 80,
				width: 108,
				height: 44,
				theme,
				label: "Previous",
				notes: "Previous page. Accessible name: Previous page."
			}),
			linkControl({
				id: "page-1",
				x: 140,
				y: 80,
				width: 44,
				height: 44,
				theme,
				label: "1",
				notes: "Page 1."
			}),
			linkControl({
				id: "page-2",
				x: 192,
				y: 80,
				width: 44,
				height: 44,
				theme,
				label: "2",
				current: true,
				notes: "Current page. aria-current=\"page\". Accessible name: Page 2."
			}),
			linkControl({
				id: "page-3",
				x: 244,
				y: 80,
				width: 44,
				height: 44,
				theme,
				label: "3",
				notes: "Page 3."
			}),
			linkControl({
				id: "page-next",
				x: 24,
				y: 136,
				width: 88,
				height: 44,
				theme,
				label: "Next",
				notes: "Next page. Accessible name: Next page."
			})
		]);
	}
	function generateSideNav(theme, _variant) {
		return finish$1("kit-side-nav", "Practa11y / Side navigation / default", theme, [
			heading1("side-h1", "Side navigation", theme),
			heading2("side-h2-forms", "Forms", theme, 72),
			linkControl({
				id: "side-text",
				x: 24,
				y: 108,
				width: 312,
				height: 44,
				theme,
				label: "Text input",
				current: true
			}),
			linkControl({
				id: "side-select",
				x: 40,
				y: 160,
				width: 296,
				height: 44,
				theme,
				label: "Select",
				notes: "Nested section link."
			}),
			heading2("side-h2-nav", "Navigation", theme, 216),
			linkControl({
				id: "side-skip",
				x: 24,
				y: 252,
				width: 312,
				height: 44,
				theme,
				label: "Skip link"
			})
		]);
	}
	function generateFooter(theme, _variant) {
		return finish$1("kit-footer", "Practa11y / Site information / default", theme, [
			heading1("footer-h1", "Site information", theme),
			heading2("footer-h2-help", "Help", theme, 72),
			linkControl({
				id: "footer-guides",
				x: 24,
				y: 108,
				width: 120,
				height: 44,
				theme,
				label: "Guides"
			}),
			linkControl({
				id: "footer-contact",
				x: 156,
				y: 108,
				width: 120,
				height: 44,
				theme,
				label: "Contact"
			}),
			heading2("footer-h2-legal", "Legal", theme, 164),
			linkControl({
				id: "footer-privacy",
				x: 24,
				y: 200,
				width: 140,
				height: 44,
				theme,
				label: "Privacy"
			}),
			linkControl({
				id: "footer-a11y",
				x: 24,
				y: 252,
				width: 220,
				height: 44,
				theme,
				label: "Accessibility",
				notes: "High-contrast accessibility statement link."
			}),
			bodyText("footer-maintainer", "Maintainer", "Maintained by PRACTA11Y LTD.", theme, {
				x: 24,
				y: 308,
				width: 312,
				height: 22
			}, { muted: true })
		], "Footer landmark with grouped links and high-contrast legal and accessibility links.");
	}
	function generateBackLink(theme, _variant) {
		return finish$1("kit-back-link", "Practa11y / Back link / default", theme, [heading1("back-h1", "Back link", theme), linkControl({
			id: "back-link",
			x: 24,
			y: 80,
			width: 96,
			height: 44,
			theme,
			label: "Back",
			notes: "Concise label. 44×44 target. Returns to the previous step."
		})]);
	}
	function generateNavigationComponent(id, theme, variant) {
		switch (id) {
			case "skip-link": return generateSkipLink(theme, variant);
			case "header-nav": return generateHeaderNav(theme, variant);
			case "breadcrumbs": return generateBreadcrumbs(theme, variant);
			case "pagination": return generatePagination(theme, variant);
			case "side-nav": return generateSideNav(theme, variant);
			case "footer": return generateFooter(theme, variant);
			case "back-link": return generateBackLink(theme, variant);
			default: throw new Error(`Unknown navigation component: ${id}`);
		}
	}
	// src/kit/specs.ts
	var SPECS = {
		dialog: {
			role: "dialog",
			states: [
				"closed",
				"open",
				"alert",
				"confirm"
			],
			focus: "Move focus into the dialog on open. Trap Tab inside. Return focus to the trigger on close.",
			keyboard: [
				"Enter or Space on the trigger opens the dialog.",
				"Tab and Shift+Tab cycle through controls inside the dialog.",
				"Escape closes a modal dialog and restores focus to the trigger.",
				"Alert dialogs keep focus on the least destructive action."
			],
			aria: [
				"role=\"dialog\" with aria-modal=\"true\" for modal dialogs.",
				"role=\"alertdialog\" for interruptive confirmations.",
				"aria-labelledby points at the visible dialog title.",
				"aria-describedby points at the supporting copy."
			],
			handoff: "Modal dialog with a named title, 44 px actions, Escape to close, and focus returned to the trigger."
		},
		combobox: {
			role: "combobox",
			states: [
				"collapsed",
				"expanded",
				"filtered",
				"no-results",
				"error"
			],
			focus: "Keep focus in the text field. Use aria-activedescendant for the highlighted option.",
			keyboard: [
				"Down Arrow opens the list and moves to the next option.",
				"Up Arrow moves to the previous option.",
				"Enter selects the highlighted option and closes the list.",
				"Escape closes the list and keeps the current field value.",
				"Home and End jump to the first and last matching options."
			],
			aria: [
				"role=\"combobox\" on the text field, with aria-expanded and aria-controls.",
				"role=\"listbox\" on the popup, and role=\"option\" on each row.",
				"aria-autocomplete=\"list\" when typing filters the options.",
				"aria-activedescendant names the highlighted option."
			],
			handoff: "Editable combobox with a persistent label, listbox popup, empty-result copy, and arrow-key selection."
		},
		tabs: {
			role: "tablist",
			states: [
				"overview",
				"history",
				"disabled"
			],
			focus: "Only the selected tab is in the Tab order. Arrow keys move between tabs.",
			keyboard: [
				"Left and Right Arrow move between tabs and select the focused tab.",
				"Home and End move to the first and last enabled tabs.",
				"Tab moves from the selected tab into the tab panel.",
				"Disabled tabs are skipped by arrow keys and are not focusable."
			],
			aria: [
				"role=\"tablist\" on the tab row, named by the section title.",
				"role=\"tab\" with aria-selected and aria-controls.",
				"role=\"tabpanel\" with aria-labelledby pointing at the selected tab.",
				"aria-disabled on unavailable tabs."
			],
			handoff: "Automatic-activation tabs with a selected state, a labelled panel, and arrow-key movement."
		},
		tooltip: {
			role: "tooltip",
			states: ["rest", "visible"],
			focus: "Show the tooltip on hover and keyboard focus. Do not move focus into the tooltip.",
			keyboard: [
				"Focus or hover on the trigger reveals the tooltip.",
				"Escape dismisses the tooltip without moving focus.",
				"The tooltip stays visible while the pointer or focus remains on the trigger or the tooltip."
			],
			aria: [
				"role=\"tooltip\" on the supplementary text.",
				"aria-describedby on the trigger points at the tooltip.",
				"The trigger keeps its own accessible name; the tooltip is extra description."
			],
			handoff: "Focus-and-hover tooltip that can be dismissed with Escape and does not hide essential information."
		},
		popover: {
			role: "dialog",
			states: ["closed", "open"],
			focus: "Move focus into the popover on open. Escape closes it and returns focus to the trigger.",
			keyboard: [
				"Enter or Space on the trigger opens the popover.",
				"Tab moves through controls inside the popover.",
				"Escape closes the popover and restores focus to the trigger."
			],
			aria: [
				"role=\"dialog\" without aria-modal, because the rest of the page stays available.",
				"aria-expanded and aria-controls on the trigger.",
				"aria-labelledby points at the popover title."
			],
			handoff: "Non-modal popover with a named title, 44 px actions, Escape to close, and focus returned to the trigger."
		},
		"live-announcement": {
			role: "status",
			states: [
				"polite",
				"assertive",
				"with-action"
			],
			focus: "Do not move focus when the announcement appears. Keep any action in the Tab order.",
			keyboard: [
				"The announcement itself is not a Tab stop.",
				"Tab reaches Dismiss or the optional action.",
				"Escape dismisses the announcement when a dismiss control is present."
			],
			aria: [
				"role=\"status\" and aria-live=\"polite\" for routine updates.",
				"role=\"alert\" and aria-live=\"assertive\" for time-sensitive failures.",
				"Keep the message in the accessibility tree until it is dismissed or replaced."
			],
			handoff: "Live announcement that does not steal focus, with polite and assertive variants and a 44 px dismiss control."
		},
		"page-notice": {
			role: "status",
			states: [
				"info",
				"success",
				"warning",
				"error"
			],
			focus: "Place the notice in reading order. Move focus to an error notice only after a failed action.",
			keyboard: ["Tab reaches the dismiss control and any action link.", "Escape dismisses the notice when a dismiss control is present."],
			aria: [
				"role=\"status\" for information and success.",
				"role=\"alert\" for warnings and errors that need immediate attention.",
				"The visible title is the accessible name of the notice."
			],
			handoff: "In-page notice with a title, body copy, optional action, and a 44 px dismiss control."
		},
		"sortable-table": {
			role: "table",
			states: [
				"unsorted",
				"sorted",
				"reorder"
			],
			focus: "Header buttons and row actions stay in the Tab order. Announce sort changes politely.",
			keyboard: [
				"Enter or Space on a column header sorts that column.",
				"Move up and Move down reorder a row without dragging.",
				"Tab moves through header buttons and row actions."
			],
			aria: [
				"role=\"table\" with columnheader cells.",
				"aria-sort=\"ascending\" or \"descending\" on the active column.",
				"Each reorder control has an accessible name that includes the row title."
			],
			handoff: "Sortable table with header buttons, aria-sort, and Move up / Move down as the single-pointer alternative to dragging."
		},
		accordion: {
			role: "region",
			states: [
				"collapsed",
				"expanded",
				"multi"
			],
			focus: "Each header button is a Tab stop. Expanding a section does not move focus into the panel.",
			keyboard: [
				"Enter or Space toggles the focused section.",
				"Tab moves to the next header or into the open panel content.",
				"Optional: Down Arrow moves to the next header."
			],
			aria: [
				"Each header is a button with aria-expanded.",
				"aria-controls points at the panel.",
				"The open panel is a labelled region."
			],
			handoff: "Accordion of header buttons with aria-expanded, 44 px targets, and labelled panels."
		},
		disclosure: {
			role: "button",
			states: ["closed", "open"],
			focus: "The summary control is the Tab stop. Opening it reveals content without moving focus.",
			keyboard: ["Enter or Space toggles the disclosure.", "Tab moves into the revealed content when it is open."],
			aria: ["Use a button with aria-expanded, or a native details/summary pair.", "The revealed content follows the control in reading order."],
			handoff: "Single disclosure with a visible summary, aria-expanded, and content that appears in reading order."
		},
		"task-list": {
			role: "list",
			states: ["default", "mixed"],
			focus: "Each task link is a Tab stop. Status text is not a separate control.",
			keyboard: ["Tab moves through task links.", "Enter opens the selected task."],
			aria: [
				"Use a list of tasks with a visible status for each item.",
				"The link name includes the task title.",
				"Status is text, not colour alone."
			],
			handoff: "Task list with named links, visible status text, and 44 px targets."
		},
		"summary-list": {
			role: "list",
			states: ["default", "with-actions"],
			focus: "Change actions are Tab stops. Keys and values stay in reading order.",
			keyboard: ["Tab moves through Change actions.", "Enter opens the matching question."],
			aria: ["Pair each key with its value in reading order.", "Change actions include the key in the accessible name, such as Change name."],
			handoff: "Summary list of key and value pairs with optional Change actions named for each row."
		},
		"exit-safety": {
			role: "alertdialog",
			states: [
				"unsaved",
				"timeout",
				"confirm-leave"
			],
			focus: "Move focus into the safety dialog. Place initial focus on the safer action.",
			keyboard: [
				"Escape returns to the page without discarding work, unless the copy says otherwise.",
				"Tab cycles between Stay and Leave, or Continue and End session.",
				"Timeout warnings appear before the session ends and offer a way to continue."
			],
			aria: [
				"role=\"alertdialog\" with aria-modal=\"true\".",
				"aria-labelledby points at the warning title.",
				"aria-describedby points at the consequence copy."
			],
			handoff: "Exit and timeout safety dialogs that warn before data loss, keep a safer default action, and restore focus."
		}
	};
	function getPatternSpec(id) {
		return SPECS[id];
	}
	function patternSpecText(spec) {
		return [
			spec.handoff,
			`Role: ${spec.role}.`,
			spec.focus,
			...spec.keyboard,
			...spec.aria
		].join(" ");
	}
	// src/kit/patterns.ts
	function finish(id, title, theme, children, notes, width = 360) {
		return wrapComponent(id, title, theme, Math.max(maxBottom(children) + 24, 160), children, notes, width);
	}
	function specNotes(id, extra) {
		const spec = getPatternSpec(id);
		const base = spec ? patternSpecText(spec) : "";
		return extra ? `${extra} ${base}` : base;
	}
	function handoffBlock(id, componentId, theme, y, width = 312) {
		const spec = getPatternSpec(componentId);
		if (!spec) return [];
		return [
			heading2(`${id}-handoff-h2`, "Keyboard and ARIA", theme, y),
			bodyText(`${id}-handoff-role`, "Handoff role", `Role: ${spec.role}. ${spec.focus}`, theme, {
				x: 24,
				y: y + 32,
				width,
				height: 72
			}, { notes: spec.aria.join(" ") }),
			bodyText(`${id}-handoff-keys`, "Handoff keyboard", spec.keyboard.join(" "), theme, {
				x: 24,
				y: y + 112,
				width,
				height: 132
			}, { notes: spec.keyboard.join(" ") })
		];
	}
	function scrim(id, theme, y, height, width = 312) {
		return kitNode({
			id,
			name: "Dialog scrim",
			type: "RECTANGLE",
			x: 24,
			y,
			width,
			height,
			fills: [solidPaint(theme.raised)],
			interactive: false,
			focusable: false,
			notes: "Modal scrim. Clicking it does not replace the named close action."
		});
	}
	function generateDialog(theme, variant) {
		const state = [
			"trigger",
			"open",
			"alert",
			"confirm"
		].includes(variant) ? variant : "open";
		const children = [heading1("dialog-h1", "Dialog", theme)];
		children.push(bodyText("dialog-page", "Page copy", "Review the delivery window before you continue.", theme, {
			x: 24,
			y: 72,
			width: 312,
			height: 44
		}));
		children.push(actionButton({
			id: "dialog-trigger",
			name: "Open dialog button",
			x: 24,
			y: 124,
			width: 168,
			height: 44,
			theme,
			label: "Open dialog",
			fill: theme.primary,
			labelFill: theme.primaryOn,
			notes: "Trigger. Enter or Space opens the dialog. Focus returns here on close."
		}));
		if (state === "trigger") {
			children.push(...handoffBlock("dialog", "dialog", theme, 188));
			return finish("kit-dialog", "Practa11y / Dialog / trigger", theme, children, specNotes("dialog"));
		}
		const alert = state === "alert";
		const confirm = state === "confirm";
		children.push(scrim("dialog-scrim", theme, 184, 316));
		const panel = kitNode({
			id: "dialog-panel",
			name: alert ? "Alert dialog" : "Modal dialog",
			type: "FRAME",
			x: 32,
			y: 200,
			width: 296,
			height: 284,
			fills: [solidPaint(theme.surface)],
			strokes: [solidPaint(theme.border)],
			strokeWeight: 2,
			interactive: false,
			focusable: false,
			notes: alert ? "role=\"alertdialog\" aria-modal=\"true\". Focus starts on Keep editing." : "role=\"dialog\" aria-modal=\"true\". Focus is trapped until the dialog closes.",
			children: []
		});
		children.push(panel);
		children.push(heading2("dialog-h2", alert ? "Leave without saving?" : confirm ? "Confirm this change" : "Delivery window", theme, 212, 44));
		const dialogTitle = children[children.length - 1];
		if (dialogTitle) {
			dialogTitle.width = 264;
			dialogTitle.height = 56;
		}
		children.push(bodyText("dialog-copy", "Dialog description", alert ? "Your edits will be lost if you leave this page." : confirm ? "This updates the delivery window for everyone on the order." : "Choose a weekday slot. You can change this later.", theme, {
			x: 44,
			y: 276,
			width: 264,
			height: 44
		}, { notes: "aria-describedby target for the dialog." }));
		children.push(actionButton({
			id: "dialog-secondary",
			name: alert ? "Keep editing button" : "Cancel button",
			x: 44,
			y: 332,
			width: 132,
			height: 44,
			theme,
			label: alert ? "Keep editing" : "Cancel",
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: alert ? "Safer action. Receives initial focus." : "Cancel closes the dialog and restores focus."
		}));
		children.push(actionButton({
			id: "dialog-primary",
			name: alert ? "Leave page button" : confirm ? "Confirm change button" : "Save slot button",
			x: 188,
			y: 332,
			width: 132,
			height: 44,
			theme,
			label: alert ? "Leave page" : confirm ? "Confirm" : "Save slot",
			fill: alert ? theme.fail : theme.primary,
			labelFill: alert ? theme.failOn : theme.primaryOn,
			notes: "Primary dialog action. 44 px target."
		}));
		children.push(...handoffBlock("dialog", "dialog", theme, 520));
		return finish("kit-dialog", `Practa11y / Dialog / ${state}`, theme, children, specNotes("dialog"));
	}
	function comboOption(theme, id, y, label, active) {
		return controlFrame({
			id,
			name: `${label} option`,
			x: 24,
			y,
			width: 312,
			height: 44,
			theme,
			fill: active ? theme.raised : theme.surface,
			stroke: active ? theme.primary : theme.border,
			notes: active ? `Highlighted option. aria-selected="true". ${label}` : `role="option". ${label}`,
			children: [kitText({
				id: `${id}-label`,
				name: `${label} option label`,
				x: 36,
				y: y + 11,
				width: 288,
				height: 22,
				characters: label,
				fill: theme.ink,
				fontSize: 16,
				fontWeight: active ? 700 : 400
			})]
		});
	}
	function generateCombobox(theme, variant) {
		const state = [
			"collapsed",
			"expanded",
			"filtered",
			"no-results",
			"error"
		].includes(variant) ? variant : "expanded";
		const children = [heading1("combo-h1", "Combobox", theme)];
		let y = 72;
		children.push(labelText("combo-label", "Office location", theme, y));
		y += 26;
		children.push(hintText("combo-hint", "Start typing to filter the list of offices.", theme, y));
		y += 26;
		if (state === "error") {
			children.push(errorText("combo-error", "Select an office from the list.", theme, y));
			y += 26;
		}
		const value = state === "filtered" || state === "no-results" ? "Nor" : state === "collapsed" ? "North Quay" : "Type an office name";
		children.push(textControl({
			id: "combo-field",
			name: "Office location combobox",
			x: 24,
			y,
			width: 312,
			height: 44,
			theme,
			value,
			stroke: state === "error" ? theme.fail : state === "collapsed" ? theme.border : theme.focus,
			notes: "role=\"combobox\" aria-autocomplete=\"list\" aria-controls=\"office-listbox\". Focus stays in the field. aria-activedescendant names the highlighted option."
		}));
		y += 52;
		if (state !== "collapsed" && state !== "error") {
			const list = kitNode({
				id: "combo-list",
				name: "Office listbox",
				type: "FRAME",
				x: 24,
				y,
				width: 312,
				height: state === "no-results" ? 72 : state === "filtered" ? 108 : 156,
				fills: [solidPaint(theme.surface)],
				strokes: [solidPaint(theme.border)],
				strokeWeight: 2,
				interactive: false,
				focusable: false,
				notes: "role=\"listbox\" id=\"office-listbox\". Popup is expanded.",
				children: []
			});
			children.push(list);
			if (state === "no-results") {
				children.push(bodyText("combo-empty", "No results status", "No offices match Nor. Try a different spelling.", theme, {
					x: 36,
					y: y + 16,
					width: 288,
					height: 44
				}, { notes: "Polite live status for empty results." }));
				y += 80;
			} else if (state === "filtered") {
				children.push(comboOption(theme, "combo-north", y + 8, "North Quay", true));
				children.push(comboOption(theme, "combo-norton", y + 56, "Norton Hill", false));
				y += 120;
			} else {
				children.push(comboOption(theme, "combo-north", y + 8, "North Quay", true));
				children.push(comboOption(theme, "combo-east", y + 56, "East Wharf", false));
				children.push(comboOption(theme, "combo-west", y + 104, "West Gate", false));
				y += 164;
			}
		} else y += 8;
		children.push(...handoffBlock("combo", "combobox", theme, y + 8));
		return finish("kit-combobox", `Practa11y / Combobox / ${state}`, theme, children, specNotes("combobox"));
	}
	function tabControl(theme, id, x, y, label, selected, disabled) {
		return controlFrame({
			id,
			name: `${label} tab`,
			x,
			y,
			width: 96,
			height: 44,
			theme,
			fill: selected ? theme.primary : disabled ? theme.raised : theme.surface,
			stroke: selected ? theme.primary : theme.border,
			interactive: !disabled,
			focusable: !disabled,
			notes: disabled ? `${label} tab is disabled. Skipped by arrow keys.` : selected ? `${label} tab. aria-selected="true". Only this tab is in the Tab order.` : `${label} tab. aria-selected="false".`,
			children: [kitText({
				id: `${id}-label`,
				name: `${label} tab label`,
				x: x + 8,
				y: y + 11,
				width: 80,
				height: 22,
				characters: label,
				fill: selected ? theme.primaryOn : theme.ink,
				fontSize: 16,
				fontWeight: 700
			})]
		});
	}
	function generateTabs(theme, variant) {
		const state = [
			"overview",
			"history",
			"disabled"
		].includes(variant) ? variant : "overview";
		const selected = state === "history" ? "History" : "Overview";
		const children = [heading1("tabs-h1", "Tabs", theme)];
		const list = kitNode({
			id: "tabs-list",
			name: "Section tablist",
			type: "FRAME",
			x: 24,
			y: 72,
			width: 312,
			height: 52,
			fills: [],
			interactive: false,
			focusable: false,
			notes: "role=\"tablist\" named Section. Arrow keys move between tabs.",
			children: []
		});
		children.push(list);
		children.push(tabControl(theme, "tab-overview", 24, 76, "Overview", selected === "Overview", false));
		children.push(tabControl(theme, "tab-history", 128, 76, "History", selected === "History", false));
		children.push(tabControl(theme, "tab-settings", 232, 76, "Settings", false, state === "disabled"));
		const panel = kitNode({
			id: "tabs-panel",
			name: `${selected} tabpanel`,
			type: "FRAME",
			x: 24,
			y: 140,
			width: 312,
			height: 120,
			fills: [solidPaint(theme.surface)],
			strokes: [solidPaint(theme.border)],
			strokeWeight: 2,
			interactive: false,
			focusable: false,
			notes: `role="tabpanel" labelled by the ${selected} tab.`,
			children: []
		});
		children.push(panel);
		children.push(heading2("tabs-h2", selected, theme, 152));
		children.push(bodyText("tabs-copy", "Tab panel copy", selected === "History" ? "Earlier submissions stay available here." : "Current details for this request.", theme, {
			x: 36,
			y: 188,
			width: 288,
			height: 44
		}));
		children.push(...handoffBlock("tabs", "tabs", theme, 280));
		return finish("kit-tabs", `Practa11y / Tabs / ${state}`, theme, children, specNotes("tabs"));
	}
	function generateTooltip(theme, variant) {
		const visible = variant !== "rest";
		const children = [heading1("tip-h1", "Tooltip", theme)];
		children.push(actionButton({
			id: "tip-trigger",
			name: "Reference help button",
			x: 24,
			y: 80,
			width: 168,
			height: 44,
			theme,
			label: "What is this?",
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: "Trigger. aria-describedby points at the tooltip. Accessible name stays What is this?"
		}));
		if (visible) {
			const tip = kitNode({
				id: "tip-bubble",
				name: "Reference tooltip",
				type: "FRAME",
				x: 24,
				y: 140,
				width: 312,
				height: 88,
				fills: [solidPaint(theme.surface)],
				strokes: [solidPaint(theme.ink)],
				strokeWeight: 2,
				interactive: false,
				focusable: false,
				notes: "role=\"tooltip\". Shown on focus or hover. Escape dismisses it. Does not take focus.",
				children: []
			});
			children.push(tip);
			children.push(bodyText("tip-copy", "Tooltip text", "The reference is printed on the top of your welcome letter.", theme, {
				x: 36,
				y: 156,
				width: 288,
				height: 56
			}));
		}
		children.push(...handoffBlock("tip", "tooltip", theme, visible ? 248 : 148));
		return finish("kit-tooltip", `Practa11y / Tooltip / ${visible ? "visible" : "rest"}`, theme, children, specNotes("tooltip"));
	}
	function generatePopover(theme, variant) {
		const open = variant !== "closed";
		const children = [heading1("pop-h1", "Popover", theme)];
		children.push(actionButton({
			id: "pop-trigger",
			name: "Filters button",
			x: 24,
			y: 80,
			width: 132,
			height: 44,
			theme,
			label: "Filters",
			fill: theme.primary,
			labelFill: theme.primaryOn,
			notes: "Trigger. aria-expanded=\"" + (open ? "true" : "false") + "\" aria-controls=\"filter-popover\"."
		}));
		if (open) {
			const panel = kitNode({
				id: "pop-panel",
				name: "Filter popover",
				type: "FRAME",
				x: 24,
				y: 140,
				width: 312,
				height: 196,
				fills: [solidPaint(theme.surface)],
				strokes: [solidPaint(theme.border)],
				strokeWeight: 2,
				interactive: false,
				focusable: false,
				notes: "role=\"dialog\" without aria-modal. Non-modal popover. Escape closes and restores focus.",
				children: []
			});
			children.push(panel);
			children.push(heading2("pop-h2", "Filter results", theme, 152));
			children.push(bodyText("pop-copy", "Popover description", "Show only items that still need a review.", theme, {
				x: 36,
				y: 188,
				width: 288,
				height: 44
			}));
			children.push(actionButton({
				id: "pop-apply",
				name: "Apply filters button",
				x: 36,
				y: 244,
				width: 148,
				height: 44,
				theme,
				label: "Apply filters",
				fill: theme.primary,
				labelFill: theme.primaryOn
			}));
			children.push(actionButton({
				id: "pop-close",
				name: "Close popover button",
				x: 196,
				y: 244,
				width: 116,
				height: 44,
				theme,
				label: "Close",
				fill: theme.surface,
				labelFill: theme.ink,
				stroke: theme.border,
				notes: "Closes the popover and returns focus to Filters."
			}));
		}
		children.push(...handoffBlock("pop", "popover", theme, open ? 356 : 148));
		return finish("kit-popover", `Practa11y / Popover / ${open ? "open" : "closed"}`, theme, children, specNotes("popover"));
	}
	function generateLiveAnnouncement(theme, variant) {
		const state = [
			"polite",
			"assertive",
			"with-action"
		].includes(variant) ? variant : "polite";
		const assertive = state === "assertive";
		const children = [heading1("live-h1", "Live announcement", theme)];
		const card = kitNode({
			id: "live-card",
			name: assertive ? "Assertive live region" : "Polite live region",
			type: "FRAME",
			x: 24,
			y: 72,
			width: 312,
			height: state === "with-action" ? 196 : 148,
			fills: [solidPaint(theme.surface)],
			strokes: [solidPaint(assertive ? theme.fail : theme.primary)],
			strokeWeight: 3,
			interactive: false,
			focusable: false,
			notes: assertive ? "role=\"alert\" aria-live=\"assertive\". Does not steal focus." : "role=\"status\" aria-live=\"polite\". Does not steal focus.",
			children: []
		});
		children.push(card);
		children.push(heading2("live-h2", assertive ? "Could not save" : "Changes saved", theme, 84, 36));
		const liveTitle = children[children.length - 1];
		if (liveTitle) liveTitle.width = 288;
		children.push(bodyText("live-copy", "Announcement copy", assertive ? "The draft is still on this device. Try again." : "Your draft is stored and ready to continue.", theme, {
			x: 36,
			y: 120,
			width: 288,
			height: 44
		}));
		children.push(actionButton({
			id: "live-dismiss",
			name: "Dismiss announcement button",
			x: 36,
			y: 168,
			width: 120,
			height: 44,
			theme,
			label: "Dismiss",
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: "Dismisses the announcement. Escape also dismisses it."
		}));
		if (state === "with-action") children.push(actionButton({
			id: "live-undo",
			name: "Undo save button",
			x: 168,
			y: 168,
			width: 120,
			height: 44,
			theme,
			label: "Undo",
			fill: theme.primary,
			labelFill: theme.primaryOn,
			notes: "Optional action. Remains in the Tab order."
		}));
		children.push(...handoffBlock("live", "live-announcement", theme, state === "with-action" ? 288 : 240));
		return finish("kit-live-announcement", `Practa11y / Live announcement / ${state}`, theme, children, specNotes("live-announcement"));
	}
	function generatePageNotice(theme, variant) {
		var _titles$state, _ref, _copy$state;
		const state = [
			"info",
			"success",
			"warning",
			"error"
		].includes(variant) ? variant : "info";
		const titles = {
			info: "Check the delivery window",
			success: "Application submitted",
			warning: "Session ends soon",
			error: "There is a problem"
		};
		const copy = {
			info: "Weekday slots can still be changed until Friday.",
			success: "We have received your answers. Keep the reference for your records.",
			warning: "You will be asked to continue in 2 minutes.",
			error: "The reference could not be matched. Check the digits and try again."
		};
		const stroke = state === "error" ? theme.fail : state === "warning" ? theme.warning : theme.primary;
		const children = [heading1("notice-h1", "Page notice", theme)];
		const card = kitNode({
			id: "notice-card",
			name: "Page notice region",
			type: "FRAME",
			x: 24,
			y: 72,
			width: 312,
			height: 196,
			fills: [solidPaint(theme.surface)],
			strokes: [solidPaint(stroke)],
			strokeWeight: 3,
			interactive: false,
			focusable: false,
			notes: state === "error" || state === "warning" ? "role=\"alert\". In-page notice. Title is the accessible name." : "role=\"status\". In-page notice. Title is the accessible name.",
			children: []
		});
		children.push(card);
		children.push(heading2("notice-h2", (_titles$state = titles[state]) !== null && _titles$state !== void 0 ? _titles$state : "Check the delivery window", theme, 84, 36));
		const noticeTitle = children[children.length - 1];
		if (noticeTitle) noticeTitle.width = 288;
		children.push(bodyText("notice-copy", "Notice copy", (_ref = (_copy$state = copy[state]) !== null && _copy$state !== void 0 ? _copy$state : copy.info) !== null && _ref !== void 0 ? _ref : "", theme, {
			x: 36,
			y: 120,
			width: 288,
			height: 44
		}));
		children.push(actionButton({
			id: "notice-dismiss",
			name: "Dismiss notice button",
			x: 36,
			y: 176,
			width: 120,
			height: 44,
			theme,
			label: "Dismiss",
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border
		}));
		children.push(...handoffBlock("notice", "page-notice", theme, 288));
		return finish("kit-page-notice", `Practa11y / Page notice / ${state}`, theme, children, specNotes("page-notice"));
	}
	function headerButton(theme, id, x, y, width, label, sort) {
		return actionButton({
			id,
			name: `${label} column header button`,
			x,
			y,
			width,
			height: 44,
			theme,
			label: sort ? `${label} ${sort === "ascending" ? "↑" : "↓"}` : label,
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: sort ? `Sorted ${sort}. aria-sort="${sort}".` : "Sortable column header. Enter or Space sorts this column."
		});
	}
	function generateSortableTable(theme, variant) {
		var _getPatternSpec$keybo, _getPatternSpec;
		const state = [
			"unsorted",
			"sorted",
			"reorder"
		].includes(variant) ? variant : "sorted";
		const children = [heading1("table-h1", "Sortable table", theme)];
		children.push(bodyText("table-hint", "Hint text", "Sort a column, or use Move up and Move down to reorder a row.", theme, {
			x: 24,
			y: 72,
			width: 536,
			height: 44
		}, { muted: true }));
		const table = kitNode({
			id: "table-grid",
			name: "Requests table",
			type: "FRAME",
			x: 24,
			y: 108,
			width: 536,
			height: 280,
			fills: [solidPaint(theme.surface)],
			strokes: [solidPaint(theme.border)],
			strokeWeight: 2,
			interactive: false,
			focusable: false,
			notes: "role=\"table\". Drag handle optional. Single-pointer alternative: Move up and Move down.",
			children: []
		});
		children.push(table);
		children.push(headerButton(theme, "table-name", 32, 124, 168, "Name", state === "sorted" ? "ascending" : void 0));
		children.push(headerButton(theme, "table-status", 208, 124, 112, "Status"));
		children.push(headerButton(theme, "table-order", 316, 124, 232, "Order"));
		const rows = [
			{
				id: "alpha",
				name: "Alpha desk",
				status: "Ready"
			},
			{
				id: "bravo",
				name: "Bravo desk",
				status: "Waiting"
			},
			{
				id: "charlie",
				name: "Charlie desk",
				status: "Ready"
			}
		];
		rows.forEach((row, index) => {
			const y = 180 + index * 68;
			children.push(bodyText(`table-${row.id}-name`, `${row.name} cell`, row.name, theme, {
				x: 40,
				y: y + 11,
				width: 150,
				height: 22
			}));
			children.push(bodyText(`table-${row.id}-status`, `${row.name} status`, row.status, theme, {
				x: 216,
				y: y + 11,
				width: 100,
				height: 22
			}));
			children.push(actionButton({
				id: `table-${row.id}-up`,
				name: `Move ${row.name} up button`,
				x: 316,
				y,
				width: 100,
				height: 44,
				theme,
				label: "Move up",
				fill: theme.surface,
				labelFill: theme.ink,
				stroke: theme.border,
				notes: `Move up. Single-pointer alternative for reordering ${row.name}.`,
				interactive: index !== 0,
				focusable: index !== 0
			}));
			children.push(actionButton({
				id: `table-${row.id}-down`,
				name: `Move ${row.name} down button`,
				x: 428,
				y,
				width: 120,
				height: 44,
				theme,
				label: "Move down",
				fill: theme.surface,
				labelFill: theme.ink,
				stroke: theme.border,
				notes: `Move down. Single-pointer alternative for reordering ${row.name}.`,
				interactive: index !== rows.length - 1,
				focusable: index !== rows.length - 1
			}));
		});
		if (state === "reorder") children.push(bodyText("table-reorder-note", "Reorder guidance", "A drag handle may be added later. Move up and Move down stay available.", theme, {
			x: 24,
			y: 408,
			width: 536,
			height: 44
		}, { notes: "Dragging alternative: Move up and Move down buttons." }));
		const handoffY = state === "reorder" ? 464 : 416;
		children.push(heading2("table-handoff-h2", "Keyboard and ARIA", theme, handoffY), bodyText("table-handoff", "Handoff keyboard", (_getPatternSpec$keybo = (_getPatternSpec = getPatternSpec("sortable-table")) === null || _getPatternSpec === void 0 ? void 0 : _getPatternSpec.keyboard.join(" ")) !== null && _getPatternSpec$keybo !== void 0 ? _getPatternSpec$keybo : "", theme, {
			x: 24,
			y: handoffY + 32,
			width: 536,
			height: 88
		}));
		return finish("kit-sortable-table", `Practa11y / Sortable table / ${state}`, theme, children, specNotes("sortable-table"), 584);
	}
	function accordionHeader(theme, id, y, label, expanded) {
		return actionButton({
			id,
			name: `${label} accordion button`,
			x: 24,
			y,
			width: 312,
			height: 44,
			theme,
			label: expanded ? `${label} −` : `${label} +`,
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: `aria-expanded="${expanded ? "true" : "false"}". Enter or Space toggles this section.`
		});
	}
	function generateAccordion(theme, variant) {
		const state = [
			"collapsed",
			"expanded",
			"multi"
		].includes(variant) ? variant : "expanded";
		const firstOpen = state !== "collapsed";
		const secondOpen = state === "multi";
		const children = [heading1("acc-h1", "Accordion", theme)];
		let y = 72;
		children.push(accordionHeader(theme, "acc-one", y, "Postage", firstOpen));
		y += 52;
		if (firstOpen) {
			children.push(kitNode({
				id: "acc-one-panel",
				name: "Postage region",
				type: "FRAME",
				x: 24,
				y,
				width: 312,
				height: 72,
				fills: [solidPaint(theme.surface)],
				strokes: [solidPaint(theme.border)],
				strokeWeight: 2,
				interactive: false,
				focusable: false,
				notes: "Labelled region for the Postage panel.",
				children: []
			}));
			children.push(bodyText("acc-one-copy", "Postage panel copy", "Tracked postage arrives in 2 working days.", theme, {
				x: 36,
				y: y + 16,
				width: 288,
				height: 44
			}));
			y += 80;
		}
		children.push(accordionHeader(theme, "acc-two", y, "Collection", secondOpen));
		y += 52;
		if (secondOpen) {
			children.push(kitNode({
				id: "acc-two-panel",
				name: "Collection region",
				type: "FRAME",
				x: 24,
				y,
				width: 312,
				height: 72,
				fills: [solidPaint(theme.surface)],
				strokes: [solidPaint(theme.border)],
				strokeWeight: 2,
				interactive: false,
				focusable: false,
				notes: "Labelled region for the Collection panel.",
				children: []
			}));
			children.push(bodyText("acc-two-copy", "Collection panel copy", "Collect from the front desk with photo ID.", theme, {
				x: 36,
				y: y + 16,
				width: 288,
				height: 44
			}));
			y += 80;
		}
		children.push(accordionHeader(theme, "acc-three", y, "Returns", false));
		y += 60;
		children.push(...handoffBlock("acc", "accordion", theme, y));
		return finish("kit-accordion", `Practa11y / Accordion / ${state}`, theme, children, specNotes("accordion"));
	}
	function generateDisclosure(theme, variant) {
		const open = variant !== "closed";
		const children = [heading1("disc-h1", "Details and disclosure", theme)];
		children.push(actionButton({
			id: "disc-summary",
			name: "Help with reference disclosure button",
			x: 24,
			y: 80,
			width: 312,
			height: 44,
			theme,
			label: open ? "Hide reference help" : "Help with reference",
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.border,
			notes: `aria-expanded="${open ? "true" : "false"}". Native details/summary is also acceptable.`
		}));
		if (open) children.push(bodyText("disc-copy", "Disclosure content", "The reference has 10 characters and is printed on the welcome letter.", theme, {
			x: 24,
			y: 140,
			width: 312,
			height: 44
		}));
		children.push(...handoffBlock("disc", "disclosure", theme, open ? 200 : 148));
		return finish("kit-disclosure", `Practa11y / Details and disclosure / ${open ? "open" : "closed"}`, theme, children, specNotes("disclosure"));
	}
	function generateTaskList(theme, variant) {
		const mixed = variant === "mixed";
		const children = [heading1("task-h1", "Task list", theme)];
		const tasks = mixed ? [
			{
				id: "contact",
				title: "Contact details",
				status: "Completed"
			},
			{
				id: "office",
				title: "Office location",
				status: "In progress"
			},
			{
				id: "review",
				title: "Check answers",
				status: "Not started"
			}
		] : [
			{
				id: "contact",
				title: "Contact details",
				status: "Not started"
			},
			{
				id: "office",
				title: "Office location",
				status: "Not started"
			},
			{
				id: "review",
				title: "Check answers",
				status: "Cannot start yet"
			}
		];
		children.push(kitNode({
			id: "task-list",
			name: "Application task list",
			type: "FRAME",
			x: 24,
			y: 72,
			width: 312,
			height: 196,
			fills: [],
			interactive: false,
			focusable: false,
			notes: "List of tasks. Status is text, not colour alone.",
			children: []
		}));
		tasks.forEach((task, index) => {
			const y = 80 + index * 60;
			children.push(actionButton({
				id: `task-${task.id}`,
				name: `${task.title} link`,
				x: 24,
				y,
				width: 188,
				height: 44,
				theme,
				label: task.title,
				fill: theme.surface,
				labelFill: theme.primary,
				stroke: theme.border,
				notes: `Task link. Status: ${task.status}.`
			}));
			children.push(bodyText(`task-${task.id}-status`, `${task.title} status`, task.status, theme, {
				x: 224,
				y: y + 11,
				width: 112,
				height: 22
			}));
		});
		children.push(...handoffBlock("task", "task-list", theme, 272));
		return finish("kit-task-list", `Practa11y / Task list / ${mixed ? "mixed" : "default"}`, theme, children, specNotes("task-list"));
	}
	function generateSummaryList(theme, variant) {
		const actions = variant !== "default";
		const children = [heading1("sum-h1", "Summary list", theme)];
		[
			{
				id: "name",
				key: "Name",
				value: "Alex Rivera"
			},
			{
				id: "office",
				key: "Office",
				value: "North Quay"
			},
			{
				id: "slot",
				key: "Slot",
				value: "Tuesday morning"
			}
		].forEach((row, index) => {
			const y = 80 + index * 72;
			children.push(kitText({
				id: `sum-${row.id}-key`,
				name: `${row.key} key`,
				x: 24,
				y,
				width: 120,
				height: 22,
				characters: row.key,
				fill: theme.ink,
				fontSize: 16,
				fontWeight: 700
			}));
			children.push(bodyText(`sum-${row.id}-value`, `${row.key} value`, row.value, theme, {
				x: 24,
				y: y + 24,
				width: 180,
				height: 22
			}));
			if (actions) children.push(actionButton({
				id: `sum-${row.id}-change`,
				name: `Change ${row.key} button`,
				x: 220,
				y,
				width: 116,
				height: 44,
				theme,
				label: "Change",
				fill: theme.surface,
				labelFill: theme.primary,
				stroke: theme.border,
				notes: `Accessible name: Change ${row.key}.`
			}));
		});
		children.push(...handoffBlock("sum", "summary-list", theme, 304));
		return finish("kit-summary-list", `Practa11y / Summary list / ${actions ? "with-actions" : "default"}`, theme, children, specNotes("summary-list"));
	}
	function generateExitSafety(theme, variant) {
		var _titles$state2, _ref2, _copy$state2;
		const state = [
			"unsaved",
			"timeout",
			"confirm-leave"
		].includes(variant) ? variant : "unsaved";
		const titles = {
			unsaved: "Leave without saving?",
			timeout: "Your session ends soon",
			"confirm-leave": "Leave this page?"
		};
		const copy = {
			unsaved: "Your edits will be lost if you leave now.",
			timeout: "You will be asked to continue in 2 minutes. Choose Continue to keep working.",
			"confirm-leave": "You can return later. Unsent answers stay on this device."
		};
		const safer = state === "timeout" ? "Continue" : "Stay on page";
		const risk = state === "timeout" ? "End session" : "Leave page";
		const children = [heading1("exit-h1", "Exit and safety", theme)];
		children.push(scrim("exit-scrim", theme, 72, 324));
		children.push(kitNode({
			id: "exit-panel",
			name: "Safety alert dialog",
			type: "FRAME",
			x: 36,
			y: 88,
			width: 288,
			height: 292,
			fills: [solidPaint(theme.surface)],
			strokes: [solidPaint(theme.fail)],
			strokeWeight: 3,
			interactive: false,
			focusable: false,
			notes: "role=\"alertdialog\" aria-modal=\"true\". Initial focus is on the safer action.",
			children: []
		}));
		children.push(heading2("exit-h2", (_titles$state2 = titles[state]) !== null && _titles$state2 !== void 0 ? _titles$state2 : "Leave without saving?", theme, 104, 48));
		const exitTitle = children[children.length - 1];
		if (exitTitle) {
			exitTitle.width = 264;
			exitTitle.height = 56;
		}
		children.push(bodyText("exit-copy", "Safety description", (_ref2 = (_copy$state2 = copy[state]) !== null && _copy$state2 !== void 0 ? _copy$state2 : copy.unsaved) !== null && _ref2 !== void 0 ? _ref2 : "", theme, {
			x: 48,
			y: 168,
			width: 264,
			height: 66
		}, { notes: "Warns before data loss or session end. Timing can be extended." }));
		children.push(actionButton({
			id: "exit-safer",
			name: `${safer} button`,
			x: 48,
			y: 248,
			width: 140,
			height: 44,
			theme,
			label: safer,
			fill: theme.primary,
			labelFill: theme.primaryOn,
			notes: "Safer action. Receives initial focus. Escape also chooses this path."
		}));
		children.push(actionButton({
			id: "exit-risk",
			name: `${risk} button`,
			x: 200,
			y: 248,
			width: 120,
			height: 44,
			theme,
			label: risk,
			fill: theme.surface,
			labelFill: theme.ink,
			stroke: theme.fail,
			notes: "Destructive or leaving action. Requires an explicit choice."
		}));
		children.push(...handoffBlock("exit", "exit-safety", theme, 416));
		return finish("kit-exit-safety", `Practa11y / Exit and safety / ${state}`, theme, children, specNotes("exit-safety"));
	}
	function generatePatternComponent(id, theme, variant) {
		switch (id) {
			case "dialog": return generateDialog(theme, variant);
			case "combobox": return generateCombobox(theme, variant);
			case "tabs": return generateTabs(theme, variant);
			case "tooltip": return generateTooltip(theme, variant);
			case "popover": return generatePopover(theme, variant);
			case "live-announcement": return generateLiveAnnouncement(theme, variant);
			case "page-notice": return generatePageNotice(theme, variant);
			case "sortable-table": return generateSortableTable(theme, variant);
			case "accordion": return generateAccordion(theme, variant);
			case "disclosure": return generateDisclosure(theme, variant);
			case "task-list": return generateTaskList(theme, variant);
			case "summary-list": return generateSummaryList(theme, variant);
			case "exit-safety": return generateExitSafety(theme, variant);
			default: throw new Error(`Unknown pattern component: ${id}`);
		}
	}
	var PATTERN_IDS = [
		"dialog",
		"combobox",
		"tabs",
		"tooltip",
		"popover",
		"live-announcement",
		"page-notice",
		"sortable-table",
		"accordion",
		"disclosure",
		"task-list",
		"summary-list",
		"exit-safety"
	];
	// src/kit/stamps.ts
	var FORM_LANDMARK = {
		kind: "landmark",
		role: "form",
		label: "Form"
	};
	function stampsFor(componentId, variant) {
		switch (componentId) {
			case "text-input": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Account identifier",
					role: "textbox",
					state: variant,
					live: "off"
				},
				{
					kind: "target",
					width: 312,
					height: 44,
					draggingAlternative: "Not a dragging control."
				},
				{
					kind: "contrast",
					foreground: "#10202B",
					background: "#FFFFFF",
					sampleLabel: "Input value"
				},
				{
					kind: "focus",
					keyNote: "Tab",
					note: "Text input shows a 3 px focus ring."
				}
			];
			case "textarea": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Project notes",
					role: "textbox",
					state: variant,
					live: "off"
				},
				{
					kind: "target",
					width: 312,
					height: 120,
					draggingAlternative: "Not a dragging control."
				}
			];
			case "select": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Country",
					role: "combobox",
					state: variant,
					live: "off"
				},
				{
					kind: "focus",
					keyNote: "Arrow",
					note: "Native-style select opens with Arrow keys or Enter."
				}
			];
			case "checkbox-group": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Contact preferences",
					role: "group",
					state: "fieldset with legend",
					live: "off"
				},
				{
					kind: "target",
					width: 312,
					height: 44,
					draggingAlternative: "Each option is a 44 px hit area."
				}
			];
			case "radio-group": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Delivery speed",
					role: "radiogroup",
					state: "fieldset with legend",
					live: "off"
				},
				{
					kind: "focus",
					keyNote: "Arrow",
					note: "Arrow keys move between radio options."
				}
			];
			case "date-input": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Start date",
					role: "group",
					state: variant,
					live: "off"
				},
				{
					kind: "heading",
					level: "H1",
					text: "Date input",
					outline: ["H1"]
				}
			];
			case "character-count": return [FORM_LANDMARK, {
				kind: "speech",
				accessibleName: "Short bio",
				role: "textbox",
				state: variant,
				live: "polite"
			}];
			case "error-summary": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "There is a problem",
					role: "alert",
					state: "error summary",
					live: "assertive"
				},
				{
					kind: "focus",
					keyNote: "Tab",
					note: "Move focus to the error summary after submit."
				}
			];
			case "hint-text": return [FORM_LANDMARK, {
				kind: "speech",
				accessibleName: "Account reference",
				role: "textbox",
				state: "hint associated",
				live: "off"
			}];
			case "password-input": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Password",
					role: "textbox",
					state: "paste allowed",
					live: "off"
				},
				{
					kind: "target",
					width: 88,
					height: 44,
					draggingAlternative: "Show and hide is a button, not a drag."
				}
			];
			case "file-upload": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Choose file",
					role: "button",
					state: variant,
					live: "off"
				},
				{
					kind: "target",
					width: 312,
					height: 44,
					draggingAlternative: "Single-pointer alternative: Choose file button."
				}
			];
			case "button": return [
				{
					kind: "speech",
					accessibleName: variant === "icon" ? "Close dialog" : "Continue",
					role: "button",
					state: variant,
					live: variant === "loading" ? "polite" : "off"
				},
				{
					kind: "target",
					width: variant === "icon" ? 44 : 160,
					height: 44,
					draggingAlternative: "Not a dragging control."
				},
				{
					kind: "contrast",
					foreground: "#FFFFFF",
					background: "#0C5F5A",
					sampleLabel: "Primary button label"
				}
			];
			case "skip-link": return [
				{
					kind: "landmark",
					role: "main",
					label: "Main content"
				},
				{
					kind: "speech",
					accessibleName: "Skip to main content",
					role: "link",
					state: "visible on focus",
					live: "off"
				},
				{
					kind: "focus",
					keyNote: "Tab",
					note: "Skip link is the first Tab stop and becomes visible on focus."
				}
			];
			case "header-nav": return [
				{
					kind: "landmark",
					role: "header",
					label: "Primary navigation"
				},
				{
					kind: "landmark",
					role: "nav",
					label: "Primary"
				},
				{
					kind: "focus",
					keyNote: "Tab",
					note: "Current page link keeps a visible focus ring."
				}
			];
			case "breadcrumbs": return [{
				kind: "landmark",
				role: "nav",
				label: "Breadcrumb"
			}, {
				kind: "speech",
				accessibleName: "Text input",
				role: "link",
				state: "aria-current=\"page\"",
				live: "off"
			}];
			case "pagination": return [{
				kind: "landmark",
				role: "nav",
				label: "Pagination"
			}, {
				kind: "target",
				width: 44,
				height: 44,
				draggingAlternative: "Use Previous and Next links."
			}];
			case "side-nav": return [{
				kind: "landmark",
				role: "nav",
				label: "Section"
			}, {
				kind: "heading",
				level: "H2",
				text: "Forms",
				outline: ["H1", "H2"]
			}];
			case "footer": return [{
				kind: "landmark",
				role: "footer",
				label: "Site information"
			}, {
				kind: "contrast",
				foreground: "#10202B",
				background: "#FFFFFF",
				sampleLabel: "Accessibility statement link"
			}];
			case "back-link": return [
				{
					kind: "speech",
					accessibleName: "Back",
					role: "link",
					state: "enabled",
					live: "off"
				},
				{
					kind: "target",
					width: 88,
					height: 44,
					draggingAlternative: "Not a dragging control."
				},
				{
					kind: "focus",
					keyNote: "Tab",
					note: "Back link uses a 3 px focus ring."
				}
			];
			case "dialog": return [
				{
					kind: "speech",
					accessibleName: variant === "alert" ? "Leave without saving?" : "Delivery window",
					role: variant === "alert" ? "alertdialog" : "dialog",
					state: variant,
					live: "off"
				},
				{
					kind: "focus",
					keyNote: "Escape",
					note: "Escape closes the dialog and returns focus to the trigger."
				},
				{
					kind: "target",
					width: 44,
					height: 44,
					draggingAlternative: "Not a dragging control."
				}
			];
			case "combobox": return [
				FORM_LANDMARK,
				{
					kind: "speech",
					accessibleName: "Office location",
					role: "combobox",
					state: variant,
					live: variant === "no-results" ? "polite" : "off"
				},
				{
					kind: "focus",
					keyNote: "Arrow",
					note: "Arrow keys move through options. Escape closes the list."
				}
			];
			case "tabs": return [{
				kind: "speech",
				accessibleName: variant === "history" ? "History" : "Overview",
				role: "tab",
				state: "aria-selected",
				live: "off"
			}, {
				kind: "focus",
				keyNote: "Arrow",
				note: "Arrow keys move between tabs. Tab enters the panel."
			}];
			case "tooltip": return [{
				kind: "speech",
				accessibleName: "What is this?",
				role: "tooltip",
				state: variant,
				live: "off"
			}, {
				kind: "focus",
				keyNote: "Escape",
				note: "Escape dismisses the tooltip without moving focus."
			}];
			case "popover": return [{
				kind: "speech",
				accessibleName: "Filter results",
				role: "dialog",
				state: variant,
				live: "off"
			}, {
				kind: "focus",
				keyNote: "Escape",
				note: "Escape closes the popover and restores focus to Filters."
			}];
			case "live-announcement": return [{
				kind: "speech",
				accessibleName: variant === "assertive" ? "Could not save" : "Changes saved",
				role: variant === "assertive" ? "alert" : "status",
				state: variant,
				live: variant === "assertive" ? "assertive" : "polite"
			}, {
				kind: "target",
				width: 120,
				height: 44,
				draggingAlternative: "Not a dragging control."
			}];
			case "page-notice": return [{
				kind: "speech",
				accessibleName: variant === "error" ? "There is a problem" : "Page notice",
				role: variant === "error" || variant === "warning" ? "alert" : "status",
				state: variant,
				live: variant === "error" || variant === "warning" ? "assertive" : "polite"
			}, {
				kind: "target",
				width: 120,
				height: 44,
				draggingAlternative: "Not a dragging control."
			}];
			case "sortable-table": return [
				{
					kind: "speech",
					accessibleName: "Requests table",
					role: "table",
					state: variant,
					live: "polite"
				},
				{
					kind: "target",
					width: 76,
					height: 44,
					draggingAlternative: "Move up and Move down reorder a row without dragging."
				},
				{
					kind: "focus",
					keyNote: "Enter",
					note: "Enter or Space on a column header sorts that column."
				}
			];
			case "accordion": return [{
				kind: "speech",
				accessibleName: "Postage",
				role: "button",
				state: variant === "collapsed" ? "collapsed" : "expanded",
				live: "off"
			}, {
				kind: "focus",
				keyNote: "Enter",
				note: "Enter or Space toggles the focused accordion section."
			}];
			case "disclosure": return [{
				kind: "speech",
				accessibleName: "Help with reference",
				role: "button",
				state: variant === "closed" ? "collapsed" : "expanded",
				live: "off"
			}, {
				kind: "focus",
				keyNote: "Enter",
				note: "Enter or Space toggles the disclosure."
			}];
			case "task-list": return [{
				kind: "speech",
				accessibleName: "Contact details",
				role: "link",
				state: variant,
				live: "off"
			}, {
				kind: "heading",
				level: "H1",
				text: "Task list",
				outline: ["H1"]
			}];
			case "summary-list": return [{
				kind: "speech",
				accessibleName: "Change name",
				role: "button",
				state: variant,
				live: "off"
			}, {
				kind: "target",
				width: 116,
				height: 44,
				draggingAlternative: "Not a dragging control."
			}];
			case "exit-safety": return [{
				kind: "speech",
				accessibleName: variant === "timeout" ? "Your session ends soon" : "Leave without saving?",
				role: "alertdialog",
				state: variant,
				live: "assertive"
			}, {
				kind: "focus",
				keyNote: "Escape",
				note: "Escape keeps the safer action and returns to the page."
			}];
		}
	}
	// src/kit/generate.ts
	var FORM_IDS = /* @__PURE__ */ new Set([
		"text-input",
		"textarea",
		"select",
		"checkbox-group",
		"radio-group",
		"date-input",
		"character-count",
		"error-summary",
		"hint-text",
		"password-input",
		"file-upload",
		"button"
	]);
	var PATTERN_ID_SET = new Set(PATTERN_IDS);
	function generateKitComponent(componentId, options = {}) {
		var _options$theme;
		if (!isKitComponentId(componentId)) throw new Error(`Unknown Practa11y kit component: ${componentId}`);
		const item = getKitItem(componentId);
		if (!item) throw new Error(`Unknown Practa11y kit component: ${componentId}`);
		const themeName = (_options$theme = options.theme) !== null && _options$theme !== void 0 ? _options$theme : "light";
		const variant = resolveVariant(item, options.variant);
		const theme = kitTheme(themeName);
		const node = FORM_IDS.has(item.id) ? generateFormComponent(item.id, theme, variant) : PATTERN_ID_SET.has(item.id) ? generatePatternComponent(item.id, theme, variant) : generateNavigationComponent(item.id, theme, variant);
		node.kitComponentId = item.id;
		node.kitVariant = variant;
		const document = documentFromNode(node, "Practa11y Kit");
		document.pageName = "Practa11y Kit";
		const stamps = options.includeStamps === false ? [] : stampsFor(item.id, variant);
		const spec = getPatternSpec(item.id);
		const generated = {
			id: item.id,
			category: item.category,
			name: item.name,
			variant,
			theme: themeName,
			node,
			document,
			stamps
		};
		if (spec) generated.spec = spec;
		return generated;
	}
	[...PATTERN_IDS];
	// src/plugin/insert-kit.ts
	var FONT_REGULAR = {
		family: "Inter",
		style: "Regular"
	};
	var FONT_BOLD = {
		family: "Inter",
		style: "Bold"
	};
	async function loadFonts() {
		await Promise.all([figma.loadFontAsync(FONT_REGULAR), figma.loadFontAsync(FONT_BOLD)]);
	}
	function paintHex(node, kind) {
		const solid = [...kind === "fills" ? node.fills : node.strokes].reverse().find((paint) => paint.visible !== false && paint.kind === "solid" && paint.color);
		if (!(solid === null || solid === void 0 ? void 0 : solid.color)) return;
		return rgbToHex$1(solid.color);
	}
	function applyBox(target, node, originX, originY) {
		target.name = node.name;
		target.x = node.x - originX;
		target.y = node.y - originY;
		if ("resize" in target) target.resize(Math.max(node.width, 1), Math.max(node.height, 1));
		if ("opacity" in target) target.opacity = node.opacity;
		target.visible = node.visible;
	}
	function storeKitData(target, node, request) {
		if (node.notes) target.setPluginData("practa11y-notes", node.notes);
		if (request) {
			target.setPluginData("practa11y-kit-id", request.componentId);
			target.setPluginData("practa11y-kit-variant", request.variant);
		}
	}
	async function renderNode(node, parent, originX, originY, request) {
		if (node.type === "TEXT") {
			var _node$fontWeight, _node$fontSize, _node$characters;
			const text = figma.createText();
			text.fontName = ((_node$fontWeight = node.fontWeight) !== null && _node$fontWeight !== void 0 ? _node$fontWeight : 400) >= 700 ? FONT_BOLD : FONT_REGULAR;
			text.fontSize = (_node$fontSize = node.fontSize) !== null && _node$fontSize !== void 0 ? _node$fontSize : 16;
			text.characters = (_node$characters = node.characters) !== null && _node$characters !== void 0 ? _node$characters : node.name;
			const fill = paintHex(node, "fills");
			text.fills = fill ? [{
				type: "SOLID",
				color: hexToRgb01(fill)
			}] : [];
			text.textAutoResize = "NONE";
			applyBox(text, node, originX, originY);
			storeKitData(text, node);
			parent.appendChild(text);
			return text;
		}
		const frame = node.type === "COMPONENT" && parent.type !== "COMPONENT" ? figma.createComponent() : figma.createFrame();
		applyBox(frame, node, originX, originY);
		const fill = paintHex(node, "fills");
		frame.fills = fill ? [{
			type: "SOLID",
			color: hexToRgb01(fill)
		}] : [];
		const stroke = paintHex(node, "strokes");
		frame.strokes = stroke ? [{
			type: "SOLID",
			color: hexToRgb01(stroke)
		}] : [];
		frame.strokeWeight = node.strokeWeight;
		frame.clipsContent = false;
		storeKitData(frame, node, request);
		parent.appendChild(frame);
		for (const child of node.children) await renderNode(child, frame, node.x, node.y);
		return frame;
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
	async function insertKitComponent(request) {
		if (figma.editorType === "dev") throw new Error("Dev Mode can inspect the kit. Switch to Design Mode to insert components.");
		await loadFonts();
		const generated = generateKitComponent(request.componentId, {
			variant: request.variant,
			theme: request.theme,
			includeStamps: request.includeStamps
		});
		const origin = placementOrigin();
		const host = figma.createFrame();
		host.name = generated.node.name;
		host.fills = [];
		host.x = origin.x;
		host.y = origin.y;
		host.resize(generated.node.width, generated.node.height);
		figma.currentPage.appendChild(host);
		storeKitData(host, generated.node, request);
		const rendered = await renderNode(generated.node, host, 0, 0, request);
		rendered.x = 0;
		rendered.y = 0;
		host.resize(generated.node.width, generated.node.height);
		host.name = generated.node.name;
		figma.currentPage.selection = [host];
		figma.viewport.scrollAndZoomIntoView([host]);
		if (request.includeStamps) {
			for (const stamp of generated.stamps) await insertStamp(stamp);
			figma.currentPage.selection = [host];
		}
		return {
			name: generated.node.name,
			variant: generated.variant
		};
	}
	// src/code-connect/mapping.ts
	var ACCESSIBLE_COMPONENTS_PACKAGE = "@practa11y/accessible-components";
	var CHECKER_HOME = "https://practa11y.com";
	var PACKAGE_NOTE = "@practa11y/accessible-components is not published on the public npm registry. Install from GitHub or a local clone. Code Connect mappings in this repository are source files only until a team publishes them to a Figma library.";
	function mapping(kitId, exportName, snippet, htmlSnippet, notes) {
		var _item$name;
		const item = getKitItem(kitId);
		return {
			kitId,
			kitName: (_item$name = item === null || item === void 0 ? void 0 : item.name) !== null && _item$name !== void 0 ? _item$name : kitId,
			exportName,
			importPath: ACCESSIBLE_COMPONENTS_PACKAGE,
			publishedOnNpm: false,
			snippet,
			htmlSnippet,
			notes: `${notes} ${PACKAGE_NOTE}`
		};
	}
	var CODE_CONNECT_MAPPINGS = [
		mapping("text-input", "FormField", `import { FormField } from "@practa11y/accessible-components";

<FormField id="account-id" label="Account identifier" hint="As shown on your letter">
  {(props) => <input {...props} name="accountId" />}
</FormField>`, `<label for="account-id">Account identifier</label>
<input id="account-id" name="accountId" aria-describedby="account-id-hint" />
<p id="account-id-hint">As shown on your letter</p>`, "Maps the labelled text input to FormField."),
		mapping("textarea", "FormField", `import { FormField } from "@practa11y/accessible-components";

<FormField id="notes" label="Project notes">
  {(props) => <textarea {...props} name="notes" />}
</FormField>`, `<label for="notes">Project notes</label>
<textarea id="notes" name="notes"></textarea>`, "Maps the labelled textarea to FormField."),
		mapping("select", "FormField", `import { FormField } from "@practa11y/accessible-components";

<FormField id="country" label="Country">
  {(props) => (
    <select {...props} name="country">
      <option>United Kingdom</option>
    </select>
  )}
</FormField>`, `<label for="country">Country</label>
<select id="country" name="country">
  <option>United Kingdom</option>
</select>`, "Native select stays labelled through FormField."),
		mapping("checkbox-group", "CheckboxGroup", `import { CheckboxGroup } from "@practa11y/accessible-components";

<CheckboxGroup
  legend="Contact preferences"
  options={[
    { value: "email", label: "Email" },
    { value: "sms", label: "Text message" },
  ]}
/>`, `<fieldset>
  <legend>Contact preferences</legend>
  <label><input type="checkbox" name="contact" value="email" /> Email</label>
  <label><input type="checkbox" name="contact" value="sms" /> Text message</label>
</fieldset>`, "Maps the fieldset checkbox group to CheckboxGroup."),
		mapping("radio-group", "RadioGroup", `import { RadioGroup } from "@practa11y/accessible-components";

<RadioGroup
  legend="Delivery speed"
  name="delivery"
  options={[
    { value: "standard", label: "Standard" },
    { value: "express", label: "Express" },
  ]}
/>`, `<fieldset>
  <legend>Delivery speed</legend>
  <label><input type="radio" name="delivery" value="standard" /> Standard</label>
  <label><input type="radio" name="delivery" value="express" /> Express</label>
</fieldset>`, "Maps the fieldset radio group to RadioGroup."),
		mapping("date-input", "FormField", `import { FormField } from "@practa11y/accessible-components";

<fieldset>
  <legend>Start date</legend>
  <FormField id="start-day" label="Day">{(props) => <input {...props} inputMode="numeric" />}</FormField>
  <FormField id="start-month" label="Month">{(props) => <input {...props} inputMode="numeric" />}</FormField>
  <FormField id="start-year" label="Year">{(props) => <input {...props} inputMode="numeric" />}</FormField>
</fieldset>`, `<fieldset>
  <legend>Start date</legend>
  <label for="start-day">Day</label> <input id="start-day" inputmode="numeric" />
  <label for="start-month">Month</label> <input id="start-month" inputmode="numeric" />
  <label for="start-year">Year</label> <input id="start-year" inputmode="numeric" />
</fieldset>`, "accessible-components has no dedicated date control. Compose FormField day, month, and year inputs."),
		mapping("character-count", "FormField", `import { FormField } from "@practa11y/accessible-components";

<FormField id="bio" label="Short bio" hint="200 characters remaining">
  {(props) => <textarea {...props} maxLength={200} />}
</FormField>`, `<label for="bio">Short bio</label>
<textarea id="bio" maxlength="200" aria-describedby="bio-count"></textarea>
<p id="bio-count" aria-live="polite">200 characters remaining</p>`, "Compose FormField with a polite remaining-count hint. There is no separate CharacterCount export."),
		mapping("error-summary", "ErrorSummary", `import { ErrorSummary } from "@practa11y/accessible-components";

<ErrorSummary
  title="There is a problem"
  items={[{ href: "#account-id", text: "Enter an account identifier" }]}
/>`, `<div role="alert" tabindex="-1">
  <h2>There is a problem</h2>
  <a href="#account-id">Enter an account identifier</a>
</div>`, "Maps the error summary to ErrorSummary."),
		mapping("hint-text", "FormField", `import { FormField } from "@practa11y/accessible-components";

<FormField id="reference" label="Account reference" hint="Use the reference on your letter">
  {(props) => <input {...props} />}
</FormField>`, `<label for="reference">Account reference</label>
<p id="reference-hint">Use the reference on your letter</p>
<input id="reference" aria-describedby="reference-hint" />`, "Hint text is associated through FormField."),
		mapping("password-input", "FormField", `import { FormField } from "@practa11y/accessible-components";

<FormField id="password" label="Password" hint="Paste is allowed">
  {(props) => <input {...props} type="password" autoComplete="current-password" />}
</FormField>
<button type="button">Show password</button>`, `<label for="password">Password</label>
<input id="password" type="password" autocomplete="current-password" />
<button type="button">Show password</button>`, "Password fields use FormField plus a show/hide button. Paste must stay available."),
		mapping("file-upload", "FormField", `import { FormField } from "@practa11y/accessible-components";

<FormField id="evidence" label="Upload evidence">
  {(props) => <input {...props} type="file" />}
</FormField>`, `<label for="evidence">Upload evidence</label>
<input id="evidence" type="file" />
<button type="button">Choose file</button>`, "Provide a Choose file button as the single-pointer alternative to a dropzone."),
		mapping("button", "button", `<button type="button">Continue</button>`, `<button type="button">Continue</button>`, "accessible-components does not export a Button. Use a native button with a visible name and 44 px target."),
		mapping("skip-link", "SkipLink", `import { SkipLink } from "@practa11y/accessible-components";

<SkipLink href="#main-content">Skip to main content</SkipLink>
<main id="main-content" tabIndex={-1}>…</main>`, `<a class="p11y-skip-link" href="#main-content">Skip to main content</a>
<main id="main-content" tabindex="-1">…</main>`, "Maps the skip link to SkipLink."),
		mapping("header-nav", "MenuButton", `import { MenuButton } from "@practa11y/accessible-components";

<header>
  <nav aria-label="Primary">
    <a href="/" aria-current="page">Home</a>
  </nav>
  <MenuButton label="Menu" items={[{ id: "home", label: "Home" }]} />
</header>`, `<header>
  <nav aria-label="Primary">
    <a href="/" aria-current="page">Home</a>
  </nav>
</header>`, "Desktop primary navigation is a named nav landmark. The compact menu maps to MenuButton."),
		mapping("breadcrumbs", "nav", `<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    <li><a href="/forms" aria-current="page">Forms</a></li>
  </ol>
</nav>`, `<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    <li><a href="/forms" aria-current="page">Forms</a></li>
  </ol>
</nav>`, "accessible-components has no Breadcrumbs export. Use a named navigation landmark."),
		mapping("pagination", "nav", `<nav aria-label="Pagination">
  <a href="?page=1">Previous</a>
  <a href="?page=2" aria-current="page">2</a>
  <a href="?page=3">Next</a>
</nav>`, `<nav aria-label="Pagination">
  <a href="?page=1">Previous</a>
  <a href="?page=2" aria-current="page">2</a>
  <a href="?page=3">Next</a>
</nav>`, "accessible-components has no Pagination export. Keep 44 px targets and aria-current."),
		mapping("side-nav", "nav", `<nav aria-label="Section">
  <h2>Forms</h2>
  <a href="/forms/text-input" aria-current="page">Text input</a>
</nav>`, `<nav aria-label="Section">
  <h2>Forms</h2>
  <a href="/forms/text-input" aria-current="page">Text input</a>
</nav>`, "accessible-components has no SideNav export. Use a named nav landmark."),
		mapping("footer", "footer", `<footer>
  <nav aria-label="Site information">
    <a href="/accessibility">Accessibility statement</a>
  </nav>
</footer>`, `<footer>
  <nav aria-label="Site information">
    <a href="/accessibility">Accessibility statement</a>
  </nav>
</footer>`, "accessible-components has no Footer export. Use a contentinfo landmark."),
		mapping("back-link", "a", `<a href="/previous">Back</a>`, `<a href="/previous">Back</a>`, "accessible-components has no BackLink export. Use a named link with a 44 px target."),
		mapping("dialog", "Dialog", `import { Dialog } from "@practa11y/accessible-components";

<Dialog open={open} onOpenChange={setOpen} title="Delivery window" description="Choose a slot">
  <button type="button">Confirm</button>
</Dialog>`, `<div role="dialog" aria-modal="true" aria-labelledby="dialog-title">
  <h2 id="dialog-title">Delivery window</h2>
  <button type="button">Confirm</button>
</div>`, "Maps the modal dialog to Dialog."),
		mapping("combobox", "Combobox", `import { Combobox } from "@practa11y/accessible-components";

<Combobox
  label="Office location"
  items={[
    { value: "leeds", label: "Leeds" },
    { value: "london", label: "London" },
  ]}
/>`, `<label for="office">Office location</label>
<input id="office" role="combobox" aria-expanded="false" aria-controls="office-list" />
<ul id="office-list" role="listbox"></ul>`, "Maps the combobox to Combobox."),
		mapping("tabs", "Tabs", `import { Tabs } from "@practa11y/accessible-components";

<Tabs
  label="Account"
  tabs={[
    { id: "overview", label: "Overview", content: <p>Overview</p> },
    { id: "history", label: "History", content: <p>History</p> },
  ]}
/>`, `<div role="tablist" aria-label="Account">
  <button role="tab" aria-selected="true" aria-controls="panel-overview">Overview</button>
</div>
<div role="tabpanel" id="panel-overview">Overview</div>`, "Maps tabs to Tabs."),
		mapping("tooltip", "Tooltip", `import { Tooltip } from "@practa11y/accessible-components";

<Tooltip content="The reference is printed on your letter">
  <button type="button">What is this?</button>
</Tooltip>`, `<button type="button" aria-describedby="tip">What is this?</button>
<div id="tip" role="tooltip">The reference is printed on your letter</div>`, "Maps the tooltip to Tooltip."),
		mapping("popover", "Popover", `import { Popover } from "@practa11y/accessible-components";

<Popover label="Filter results" trigger={<button type="button">Filters</button>}>
  <p>Choose a filter</p>
</Popover>`, `<button type="button" aria-expanded="false" aria-controls="filters">Filters</button>
<div id="filters" role="dialog" aria-labelledby="filters-title">
  <h2 id="filters-title">Filter results</h2>
</div>`, "Maps the non-modal popover to Popover."),
		mapping("live-announcement", "ToastRegion", `import { ToastRegion } from "@practa11y/accessible-components";

<ToastRegion />`, `<div role="status" aria-live="polite">Changes saved</div>`, "Maps toasts and live announcements to ToastRegion and LiveAnnouncer."),
		mapping("page-notice", "LiveAnnouncer", `import { LiveAnnouncer } from "@practa11y/accessible-components";

<LiveAnnouncer politeness="polite">Saved</LiveAnnouncer>`, `<div role="status">Saved</div>`, "In-page notices use a status or alert region. LiveAnnouncer covers spoken updates."),
		mapping("sortable-table", "DataTable", `import { DataTable } from "@practa11y/accessible-components";

<DataTable
  caption="Requests"
  columns={[{ id: "name", header: "Name", sortable: true }]}
  rows={[{ id: "1", name: "Alex" }]}
/>`, `<table>
  <caption>Requests</caption>
  <thead><tr><th aria-sort="ascending"><button type="button">Name</button></th></tr></thead>
</table>`, "Maps the sortable table to DataTable. Keep Move up and Move down for reordering."),
		mapping("accordion", "Accordion", `import { Accordion } from "@practa11y/accessible-components";

<Accordion
  items={[{ id: "postage", header: "Postage", content: <p>Delivery times</p> }]}
/>`, `<h3><button type="button" aria-expanded="true" aria-controls="postage">Postage</button></h3>
<div id="postage">Delivery times</div>`, "Maps the accordion to Accordion."),
		mapping("disclosure", "Disclosure", `import { Disclosure } from "@practa11y/accessible-components";

<Disclosure summary="Help with reference">The reference is on your letter.</Disclosure>`, `<details>
  <summary>Help with reference</summary>
  <p>The reference is on your letter.</p>
</details>`, "Maps the disclosure to Disclosure."),
		mapping("task-list", "ol", `<ol>
  <li>
    <a href="/task/contact">Contact details</a>
    <span>Incomplete</span>
  </li>
</ol>`, `<ol>
  <li>
    <a href="/task/contact">Contact details</a>
    <span>Incomplete</span>
  </li>
</ol>`, "accessible-components has no TaskList export. Keep named links and visible status text."),
		mapping("summary-list", "dl", `<dl>
  <div>
    <dt>Name</dt>
    <dd>Alex Morgan</dd>
    <dd><button type="button">Change name</button></dd>
  </div>
</dl>`, `<dl>
  <div>
    <dt>Name</dt>
    <dd>Alex Morgan</dd>
    <dd><button type="button">Change name</button></dd>
  </div>
</dl>`, "accessible-components has no SummaryList export. Name each Change action after its key."),
		mapping("exit-safety", "Dialog", `import { Dialog } from "@practa11y/accessible-components";

<Dialog open={open} onOpenChange={setOpen} title="Leave without saving?" description="Your changes will be lost.">
  <button type="button">Stay on this page</button>
  <button type="button">Leave</button>
</Dialog>`, `<div role="alertdialog" aria-modal="true" aria-labelledby="leave-title">
  <h2 id="leave-title">Leave without saving?</h2>
  <button type="button">Stay on this page</button>
</div>`, "Safety dialogs map to Dialog, with the safer action first.")
	];
	var BY_ID = new Map(CODE_CONNECT_MAPPINGS.map((item) => [item.kitId, item]));
	function getCodeConnectMapping(kitId) {
		return BY_ID.get(kitId);
	}
	function inferKitComponentId(name, pluginId) {
		if (pluginId && getKitItem(pluginId)) return pluginId;
		const needle = name.trim().toLowerCase();
		const match = KIT_CATALOG.find((item) => needle === item.name.toLowerCase() || needle.includes(item.name.toLowerCase()) || needle.includes(item.id));
		return match === null || match === void 0 ? void 0 : match.id;
	}
	// src/handoff/landmarks.ts
	var LANDMARK_PATTERNS = [
		{
			role: "banner",
			pattern: /\b(header|banner|masthead)\b/i
		},
		{
			role: "navigation",
			pattern: /\b(nav|navigation|breadcrumb|pagination|menu)\b/i
		},
		{
			role: "main",
			pattern: /\b(main|main content)\b/i
		},
		{
			role: "complementary",
			pattern: /\b(aside|sidebar|complementary)\b/i
		},
		{
			role: "contentinfo",
			pattern: /\b(footer|contentinfo)\b/i
		},
		{
			role: "search",
			pattern: /\bsearch\b/i
		},
		{
			role: "form",
			pattern: /\bform\b/i
		},
		{
			role: "region",
			pattern: /\b(region|section)\b/i
		}
	];
	function inferLandmarkRole(node) {
		const haystack = nodeText(node);
		for (const entry of LANDMARK_PATTERNS) if (entry.pattern.test(haystack)) return entry.role;
	}
	function inferRole(node) {
		const landmark = inferLandmarkRole(node);
		if (landmark) return landmark;
		if (node.headingLevel || /(?:^|\b)(?:H|heading\s*)[1-6]\b/i.test(node.name)) return "heading";
		const text = nodeText(node).toLowerCase();
		if (/\bbutton\b/.test(text)) return "button";
		if (/\blink\b/.test(text)) return "link";
		if (/\b(checkbox)\b/.test(text)) return "checkbox";
		if (/\bradio\b/.test(text)) return "radio";
		if (/\b(combobox|select)\b/.test(text)) return "combobox";
		if (/\b(textbox|input|textarea|field)\b/.test(text)) return "textbox";
		if (/\btab\b/.test(text)) return "tab";
		if (/\bdialog\b/.test(text)) return "dialog";
		if (node.type === "TEXT") return "text";
		return node.type.toLowerCase();
	}
	function accessibleNameFor(node) {
		var _node$characters;
		const fromText = (_node$characters = node.characters) === null || _node$characters === void 0 ? void 0 : _node$characters.trim();
		if (fromText) return fromText;
		return node.name.replace(/^(H[1-6]|heading\s*[1-6])\s*[:·|-]?\s*/i, "").trim() || node.name;
	}
	function statesFor(node) {
		var _node$notes, _node$characters2, _haystack$match;
		const states = /* @__PURE__ */ new Set();
		if (node.variantProperties) for (const [key, value] of Object.entries(node.variantProperties)) states.add(`${key}=${value}`);
		const haystack = `${node.name} ${(_node$notes = node.notes) !== null && _node$notes !== void 0 ? _node$notes : ""} ${(_node$characters2 = node.characters) !== null && _node$characters2 !== void 0 ? _node$characters2 : ""}`;
		for (const flag of [
			"disabled",
			"error",
			"invalid",
			"expanded",
			"collapsed",
			"selected",
			"checked",
			"pressed",
			"current",
			"required",
			"readonly",
			"read-only",
			"busy",
			"loading"
		]) if (new RegExp(`\\b${flag}\\b`, "i").test(haystack)) states.add(flag);
		const aria = (_haystack$match = haystack.match(/aria-[a-z]+="[^"]+"/gi)) !== null && _haystack$match !== void 0 ? _haystack$match : [];
		for (const item of aria) states.add(item);
		return [...states];
	}
	// src/handoff/keyboard.ts
	function keyboardFor(node) {
		const kitId = inferKitComponentId(node.name, node.kitComponentId);
		if (kitId) {
			const spec = getPatternSpec(kitId);
			if (spec) return spec.keyboard;
		}
		if (!isFocusable(node) && inferRole(node) !== "heading") return [];
		const role = inferRole(node);
		if (role === "button" || role === "tab") return ["Tab moves to the control.", "Enter or Space activates it."];
		if (role === "link") return ["Tab moves to the link.", "Enter follows the link."];
		if (role === "textbox" || role === "combobox") return ["Tab moves to the field.", "Type to enter a value."];
		if (role === "checkbox" || role === "radio") return ["Tab moves to the control.", "Space toggles or selects it."];
		if (isFocusable(node)) return ["Tab moves to this control."];
		return [];
	}
	// src/handoff/annotations.ts
	var PRACTA11Y_ANNOTATION_PREFIX = "Practa11y";
	var ACCESSIBILITY_CATEGORY_LABEL = "Accessibility";
	var PRACTA11Y_CATEGORY_LABEL = "Practa11y Accessibility";
	var ANNOTATABLE_TYPES = /* @__PURE__ */ new Set([
		"COMPONENT",
		"COMPONENT_SET",
		"ELLIPSE",
		"FRAME",
		"INSTANCE",
		"LINE",
		"POLYGON",
		"RECTANGLE",
		"STAR",
		"TEXT",
		"VECTOR"
	]);
	function isPracta11yAnnotation(annotation) {
		var _annotation$label, _annotation$labelMark;
		return `${(_annotation$label = annotation.label) !== null && _annotation$label !== void 0 ? _annotation$label : ""}\n${(_annotation$labelMark = annotation.labelMarkdown) !== null && _annotation$labelMark !== void 0 ? _annotation$labelMark : ""}`.trim().startsWith(PRACTA11Y_ANNOTATION_PREFIX);
	}
	function rebuildAnnotation(annotation) {
		var _annotation$labelMark2, _annotation$label2;
		const next = {};
		const markdown = (_annotation$labelMark2 = annotation.labelMarkdown) === null || _annotation$labelMark2 === void 0 ? void 0 : _annotation$labelMark2.trim();
		const label = (_annotation$label2 = annotation.label) === null || _annotation$label2 === void 0 ? void 0 : _annotation$label2.trim();
		if (markdown) next.labelMarkdown = markdown;
		else if (label) next.label = label;
		if (annotation.categoryId) next.categoryId = annotation.categoryId;
		if (annotation.properties && annotation.properties.length > 0) next.properties = annotation.properties.map((property) => ({ type: property.type }));
		return next;
	}
	function mergeAnnotations(existing, nextLabelMarkdown, categoryId) {
		const kept = existing.filter((annotation) => !isPracta11yAnnotation(annotation)).map(rebuildAnnotation);
		if (nextLabelMarkdown) {
			const owned = { labelMarkdown: nextLabelMarkdown };
			if (categoryId) owned.categoryId = categoryId;
			kept.push(owned);
		}
		return kept;
	}
	function chooseAccessibilityCategory(categories) {
		const preset = categories.find((category) => category.label.toLowerCase() === ACCESSIBILITY_CATEGORY_LABEL.toLowerCase());
		if (preset) return {
			id: preset.id,
			label: preset.label,
			source: "preset-accessibility"
		};
		const custom = categories.find((category) => category.label === PRACTA11Y_CATEGORY_LABEL);
		if (custom) return {
			id: custom.id,
			label: custom.label,
			source: "existing-practa11y"
		};
		return {
			label: PRACTA11Y_CATEGORY_LABEL,
			source: "none"
		};
	}
	function issuesForNode(report, nodeId) {
		if (!report) return [];
		return report.findings.filter((finding) => finding.nodeId === nodeId && finding.outcome !== "pass").map((finding) => `${finding.criterionIds.join(", ")} ${finding.title}: ${finding.guidance}`);
	}
	function annotationMarkdownForNode(node, report) {
		var _node$componentName;
		const headingLevel = headingLevelFromNode(node);
		const landmark = inferLandmarkRole(node);
		const kitId = inferKitComponentId((_node$componentName = node.componentName) !== null && _node$componentName !== void 0 ? _node$componentName : node.name, node.kitComponentId);
		const mapping = kitId ? getCodeConnectMapping(kitId) : void 0;
		if (!(Boolean(headingLevel) || Boolean(landmark) || isFocusable(node) || Boolean(kitId) || Boolean(node.notes) || issuesForNode(report, node.id).length > 0)) return;
		const lines = [
			`${PRACTA11Y_ANNOTATION_PREFIX} accessibility handoff`,
			"",
			`**Role:** ${inferRole(node)}`,
			`**Accessible name:** ${accessibleNameFor(node)}`
		];
		if (headingLevel) lines.push(`**Heading:** H${headingLevel} ${headingText(node)}`);
		if (landmark) lines.push(`**Landmark:** ${landmark}`);
		const states = statesFor(node);
		if (states.length > 0) lines.push(`**States:** ${states.join(", ")}`);
		const keys = keyboardFor(node);
		if (keys.length > 0) lines.push(`**Keyboard:** ${keys.join(" ")}`);
		if (node.notes) lines.push(`**Notes:** ${node.notes}`);
		if (mapping) {
			lines.push("", `**Code Connect:** \`${mapping.exportName}\` from \`${mapping.importPath}\``);
			lines.push("```tsx", mapping.snippet, "```");
			lines.push("This mapping is source-only until a team publishes Code Connect. The package is not on the public npm registry.");
		}
		const issues = issuesForNode(report, node.id);
		if (issues.length > 0) {
			lines.push("", "**Open issues**");
			for (const issue of issues) lines.push(`- ${issue}`);
		}
		lines.push("", `Verify the built page with Practa11y Checker: ${CHECKER_HOME}`);
		return lines.join("\n");
	}
	function planNativeAnnotations(document, report) {
		const drafts = [];
		const frameNode = {
			id: document.id,
			name: document.name,
			type: "FRAME",
			x: 0,
			y: 0,
			width: document.width,
			height: document.height,
			visible: true,
			opacity: 1,
			fills: document.fills,
			strokes: [],
			strokeWeight: 0,
			children: document.children
		};
		if (document.notes) frameNode.notes = document.notes;
		if (document.kitComponentId) frameNode.kitComponentId = document.kitComponentId;
		if (document.kitVariant) frameNode.kitVariant = document.kitVariant;
		const frameMarkdown = annotationMarkdownForNode(frameNode, report);
		if (frameMarkdown) drafts.push({
			nodeId: document.id,
			nodeName: document.name,
			labelMarkdown: frameMarkdown
		});
		else drafts.push({
			nodeId: document.id,
			nodeName: document.name,
			labelMarkdown: [
				`${PRACTA11Y_ANNOTATION_PREFIX} accessibility handoff`,
				"",
				`Frame **${document.name}** on ${document.pageName}.`,
				"Inspect child layers for names, roles, keyboard notes, and open issues.",
				`Verify the built page with Practa11y Checker: ${CHECKER_HOME}`
			].join("\n")
		});
		for (const visit of walkNodes(document.children)) {
			if (!ANNOTATABLE_TYPES.has(visit.node.type)) continue;
			const markdown = annotationMarkdownForNode(visit.node, report);
			if (!markdown) continue;
			drafts.push({
				nodeId: visit.node.id,
				nodeName: visit.node.name,
				labelMarkdown: markdown
			});
		}
		return drafts;
	}
	function stalePracta11yNodeIds(previouslyAnnotatedIds, nextDrafts) {
		const next = new Set(nextDrafts.map((draft) => draft.nodeId));
		return previouslyAnnotatedIds.filter((id) => !next.has(id));
	}
	// src/plugin/native-annotations.ts
	var ANNOTATED_KEY = "practa11y-annotated-ids";
	function supportsAnnotations(node) {
		return "annotations" in node;
	}
	async function resolveCategory() {
		if (!figma.annotations) return {
			label: PRACTA11Y_CATEGORY_LABEL,
			source: "none"
		};
		const choice = chooseAccessibilityCategory(await figma.annotations.getAnnotationCategoriesAsync());
		if (choice.source !== "none") return choice;
		try {
			const created = await figma.annotations.addAnnotationCategoryAsync({
				label: PRACTA11Y_CATEGORY_LABEL,
				color: "teal"
			});
			return {
				id: created.id,
				label: created.label,
				source: "created-practa11y"
			};
		} catch (_unused) {
			return {
				label: PRACTA11Y_CATEGORY_LABEL,
				source: "none"
			};
		}
	}
	function previouslyAnnotatedIds() {
		const raw = figma.currentPage.getPluginData(ANNOTATED_KEY);
		if (!raw) return [];
		try {
			const parsed = JSON.parse(raw);
			return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
		} catch (_unused2) {
			return [];
		}
	}
	async function writeDraft(draft, categoryId) {
		const node = await figma.getNodeByIdAsync(draft.nodeId);
		if (!node || !supportsAnnotations(node)) return false;
		node.annotations = mergeAnnotations(node.annotations, draft.labelMarkdown, categoryId);
		return true;
	}
	async function clearOwned(nodeId) {
		const node = await figma.getNodeByIdAsync(nodeId);
		if (!node || !supportsAnnotations(node)) return;
		node.annotations = mergeAnnotations(node.annotations, void 0);
	}
	async function writeNativeAnnotations() {
		if (figma.editorType === "dev") throw new Error("Dev Mode can read annotations. Switch to Design Mode to write them onto layers.");
		const category = await resolveCategory();
		const documents = readDesignSelection();
		const drafts = [];
		for (const document of documents) {
			const report = runDesignChecks(document);
			drafts.push(...planNativeAnnotations(document, report));
		}
		let written = 0;
		let skipped = 0;
		for (const draft of drafts) if (await writeDraft(draft, category.id)) written += 1;
		else skipped += 1;
		for (const staleId of stalePracta11yNodeIds(previouslyAnnotatedIds(), drafts)) await clearOwned(staleId);
		figma.currentPage.setPluginData(ANNOTATED_KEY, JSON.stringify(drafts.map((draft) => draft.nodeId)));
		return {
			written,
			skipped,
			category
		};
	}
	// src/rules/catalog.ts
	function criterion(id, title, level, principle, guideline, understandingSlug, designerSummary, designerChecks, relatedStamps, newInWcag22 = false) {
		return {
			id,
			title,
			level,
			principle,
			guideline,
			newInWcag22,
			designerSummary,
			designerChecks,
			relatedStamps,
			understandingSlug
		};
	}
	var WCAG_22_CATALOG = [
		criterion("1.1.1", "Non-text Content", "A", "Perceivable", "1.1 Text Alternatives", "non-text-content", "Every meaningful image, icon, and chart needs a text equivalent. Decorative art should be marked so assistive technology can skip it.", [
			"Stamp informative images with a concise alt note.",
			"Mark decorative visuals so they are ignored.",
			"Give complex charts a longer description or data table."
		], ["media"]),
		criterion("1.2.1", "Audio-only and Video-only (Prerecorded)", "A", "Perceivable", "1.2 Time-based Media", "audio-only-and-video-only-prerecorded", "Prerecorded audio needs a transcript. Prerecorded silent video needs a transcript or audio track that carries the same information.", ["Note whether a clip is audio-only or video-only.", "Attach a transcript or equivalent media alternative."], ["media"]),
		criterion("1.2.2", "Captions (Prerecorded)", "A", "Perceivable", "1.2 Time-based Media", "captions-prerecorded", "Prerecorded video with speech or meaningful sound needs captions that include dialogue and important non-speech audio.", ["Confirm captions exist for recorded video.", "Include speaker names and key sound cues."], ["media"]),
		criterion("1.2.3", "Audio Description or Media Alternative (Prerecorded)", "A", "Perceivable", "1.2 Time-based Media", "audio-description-or-media-alternative-prerecorded", "If a video shows information that is only visual, provide audio description or a full media alternative.", ["Identify scenes that rely on visuals alone.", "Plan description or a text alternative for those scenes."], ["media"]),
		criterion("1.2.4", "Captions (Live)", "AA", "Perceivable", "1.2 Time-based Media", "captions-live", "Live video with speech needs real-time captions.", ["Flag live streams and webinars.", "Confirm a captioning path exists before launch."], ["media"]),
		criterion("1.2.5", "Audio Description (Prerecorded)", "AA", "Perceivable", "1.2 Time-based Media", "audio-description-prerecorded", "Prerecorded video needs audio description for visual information that is not already spoken.", ["Review silent demonstrations and on-screen text.", "Specify where description tracks will play."], ["media"]),
		criterion("1.2.6", "Sign Language (Prerecorded)", "AAA", "Perceivable", "1.2 Time-based Media", "sign-language-prerecorded", "Offer sign language interpretation for prerecorded audio content when aiming for AAA.", ["Identify long-form spoken media.", "Reserve space for an interpreter window if required."], ["media"]),
		criterion("1.2.7", "Extended Audio Description (Prerecorded)", "AAA", "Perceivable", "1.2 Time-based Media", "extended-audio-description-prerecorded", "When pauses are too short for standard description, provide extended audio description.", ["Look for dense visual sequences.", "Plan pause points or an extended description version."], ["media"]),
		criterion("1.2.8", "Media Alternative (Prerecorded)", "AAA", "Perceivable", "1.2 Time-based Media", "media-alternative-prerecorded", "Provide a full text alternative for prerecorded synchronized media and video-only media.", ["Prepare a complete transcript-style alternative.", "Keep it linked next to the media."], ["media"]),
		criterion("1.2.9", "Audio-only (Live)", "AAA", "Perceivable", "1.2 Time-based Media", "audio-only-live", "Live audio-only broadcasts need a text alternative that presents equivalent information.", ["Flag live audio sessions.", "Plan live captioning or a running transcript."], ["media"]),
		criterion("1.3.1", "Info and Relationships", "A", "Perceivable", "1.3 Adaptable", "info-and-relationships", "Visual structure must also exist in the accessibility tree: landmarks, headings, lists, tables, and form labels.", [
			"Stamp landmarks for header, nav, main, and footer.",
			"Mark heading levels instead of relying on type size.",
			"Pair every input with a visible label."
		], [
			"landmark",
			"heading",
			"speech"
		]),
		criterion("1.3.2", "Meaningful Sequence", "A", "Perceivable", "1.3 Adaptable", "meaningful-sequence", "Reading and focus order should follow the intended meaning, even when the visual layout is multi-column.", ["Number the intended reading order.", "Watch for CSS or canvas order that diverges from the story."], ["focus", "heading"]),
		criterion("1.3.3", "Sensory Characteristics", "A", "Perceivable", "1.3 Adaptable", "sensory-characteristics", "Instructions must not rely only on shape, size, colour, or position, such as “click the round button on the right”.", ["Rewrite instructions to name the control.", "Keep icons paired with text or accessible names."], ["speech"]),
		criterion("1.3.4", "Orientation", "AA", "Perceivable", "1.3 Adaptable", "orientation", "Do not lock a view to portrait or landscape unless a specific orientation is essential.", ["Check mobile frames in both orientations.", "Avoid copy that says the experience only works one way."], []),
		criterion("1.3.5", "Identify Input Purpose", "AA", "Perceivable", "1.3 Adaptable", "identify-input-purpose", "Common personal fields should expose their purpose so browsers and assistive tools can autofill them.", ["Label name, email, phone, and address fields clearly.", "Note autocomplete purpose in the handoff."], ["speech"]),
		criterion("1.3.6", "Identify Purpose", "AAA", "Perceivable", "1.3 Adaptable", "identify-purpose", "Icons, regions, and controls should expose purpose so personalisation tools can adapt the interface.", ["Use consistent landmark and icon meaning.", "Avoid unlabeled decorative controls."], ["landmark", "speech"]),
		criterion("1.4.1", "Use of Color", "A", "Perceivable", "1.4 Distinguishable", "use-of-color", "Colour alone must not be the only way to convey state, errors, links, or required fields.", ["Pair colour with text, icon, or pattern.", "Check error, selected, and visited states."], ["contrast"]),
		criterion("1.4.2", "Audio Control", "A", "Perceivable", "1.4 Distinguishable", "audio-control", "If audio plays automatically for more than three seconds, provide a pause, stop, or volume control.", ["Flag autoplaying media.", "Place a visible control near the player."], ["media", "target"]),
		criterion("1.4.3", "Contrast (Minimum)", "AA", "Perceivable", "1.4 Distinguishable", "contrast-minimum", "Body text needs at least 4.5:1 contrast. Large text needs at least 3:1.", ["Measure text against its real background.", "Stamp the ratio and pass or fail result."], ["contrast"]),
		criterion("1.4.4", "Resize Text", "AA", "Perceivable", "1.4 Distinguishable", "resize-text", "Text must remain readable and usable when enlarged to 200 percent.", ["Avoid clipping in cards and buttons.", "Leave room for wrapped labels."], []),
		criterion("1.4.5", "Images of Text", "AA", "Perceivable", "1.4 Distinguishable", "images-of-text", "Prefer real text over pictures of text, except for logos or essential customisation.", ["Replace text-in-image banners with live type.", "If an image of text is essential, match the wording in alt text."], ["media"]),
		criterion("1.4.6", "Contrast (Enhanced)", "AAA", "Perceivable", "1.4 Distinguishable", "contrast-enhanced", "Enhanced contrast asks for 7:1 on normal text and 4.5:1 on large text.", ["Re-measure critical reading surfaces.", "Stamp AAA results separately from AA."], ["contrast"]),
		criterion("1.4.7", "Low or No Background Audio", "AAA", "Perceivable", "1.4 Distinguishable", "low-or-no-background-audio", "Foreground speech should be easy to hear, with little or no competing background audio.", ["Review voiceover mixes.", "Avoid music beds under instructional speech."], ["media"]),
		criterion("1.4.8", "Visual Presentation", "AAA", "Perceivable", "1.4 Distinguishable", "visual-presentation", "Long-form text should support user control of colours, width, spacing, and alignment.", ["Avoid justified text in reading views.", "Keep line length comfortable."], []),
		criterion("1.4.9", "Images of Text (No Exception)", "AAA", "Perceivable", "1.4 Distinguishable", "images-of-text-no-exception", "At AAA, images of text are limited to pure decoration or essential presentation.", ["Audit marketing graphics for baked-in copy.", "Move essential words into live text."], ["media"]),
		criterion("1.4.10", "Reflow", "AA", "Perceivable", "1.4 Distinguishable", "reflow", "Content should reflow to a 320 CSS pixel width without two-dimensional scrolling, except for data tables and maps.", ["Design a narrow breakpoint.", "Keep sticky chrome from trapping content."], []),
		criterion("1.4.11", "Non-text Contrast", "AA", "Perceivable", "1.4 Distinguishable", "non-text-contrast", "Control boundaries, icons that convey meaning, and focus indicators need at least 3:1 contrast against adjacent colours.", ["Measure input borders and icon buttons.", "Check selected and unselected states."], ["contrast"]),
		criterion("1.4.12", "Text Spacing", "AA", "Perceivable", "1.4 Distinguishable", "text-spacing", "Layouts must survive user text-spacing overrides without clipping or overlapping.", ["Avoid fixed-height text containers.", "Leave padding around wrapped labels."], []),
		criterion("1.4.13", "Content on Hover or Focus", "AA", "Perceivable", "1.4 Distinguishable", "content-on-hover-or-focus", "Hover and focus popups must be dismissible, hoverable, and persistent until dismissed or no longer relevant.", ["Do not hide tooltips the moment the pointer leaves the trigger.", "Allow Escape to close extra content."], ["focus"]),
		criterion("2.1.1", "Keyboard", "A", "Operable", "2.1 Keyboard Accessible", "keyboard", "Every function must work with a keyboard, without requiring a pointer path.", ["Tab through the intended flow.", "Stamp custom widgets with key notes."], ["focus"]),
		criterion("2.1.2", "No Keyboard Trap", "A", "Operable", "2.1 Keyboard Accessible", "no-keyboard-trap", "Keyboard users must be able to move into and out of every component.", ["Check dialogs, embeds, and carousels.", "Document Escape and close behaviour."], ["focus"]),
		criterion("2.1.3", "Keyboard (No Exception)", "AAA", "Operable", "2.1 Keyboard Accessible", "keyboard-no-exception", "At AAA, keyboard access has no timing or path exceptions.", ["Remove pointer-only shortcuts.", "Provide keyboard equivalents for every gesture."], ["focus"]),
		criterion("2.1.4", "Character Key Shortcuts", "A", "Operable", "2.1 Keyboard Accessible", "character-key-shortcuts", "Single-character shortcuts must be remappable, disableable, or active only on focus.", ["List any letter or symbol shortcuts.", "Avoid global single-key bindings."], ["focus"]),
		criterion("2.2.1", "Timing Adjustable", "A", "Operable", "2.2 Enough Time", "timing-adjustable", "Time limits need a way to turn them off, adjust them, or extend them, with limited exceptions.", ["Flag session timeouts and carousels.", "Show remaining time where a limit exists."], []),
		criterion("2.2.2", "Pause, Stop, Hide", "A", "Operable", "2.2 Enough Time", "pause-stop-hide", "Moving, blinking, or auto-updating content that lasts more than five seconds needs a pause, stop, or hide control.", ["Identify autoplaying motion.", "Place a persistent pause control."], ["target"]),
		criterion("2.2.3", "No Timing", "AAA", "Operable", "2.2 Enough Time", "no-timing", "At AAA, timing is not an essential part of the activity, except for synchronized media and real-time events.", ["Remove countdown pressure from core tasks.", "Keep timed media clearly identified."], []),
		criterion("2.2.4", "Interruptions", "AAA", "Operable", "2.2 Enough Time", "interruptions", "Users should be able to postpone or suppress interruptions, except emergencies.", ["Avoid unsolicited modals.", "Let people defer non-critical alerts."], []),
		criterion("2.2.5", "Re-authenticating", "AAA", "Operable", "2.2 Enough Time", "re-authenticating", "When a session expires, people should be able to continue without losing entered data.", ["Preserve form drafts across timeout.", "Explain re-authentication clearly."], []),
		criterion("2.2.6", "Timeouts", "AAA", "Operable", "2.2 Enough Time", "timeouts", "Warn users about inactivity timeouts that could cause data loss, unless the data is kept for a long period.", ["Document session length.", "Warn before expiry."], []),
		criterion("2.3.1", "Three Flashes or Below Threshold", "A", "Operable", "2.3 Seizures and Physical Reactions", "three-flashes-or-below-threshold", "Do not flash content more than three times in one second unless it is below the flash thresholds.", ["Review motion and video for strobing.", "Avoid high-contrast flicker."], ["media"]),
		criterion("2.3.2", "Three Flashes", "AAA", "Operable", "2.3 Seizures and Physical Reactions", "three-flashes", "At AAA, content must not flash more than three times in one second.", ["Remove decorative flashing.", "Check loading animations."], ["media"]),
		criterion("2.3.3", "Animation from Interactions", "AAA", "Operable", "2.3 Seizures and Physical Reactions", "animation-from-interactions", "Motion triggered by interaction should be disableable unless it is essential.", ["Respect reduced motion.", "Avoid large parallax on focus or scroll."], []),
		criterion("2.4.1", "Bypass Blocks", "A", "Operable", "2.4 Navigable", "bypass-blocks", "Provide a way to skip repeated blocks such as navigation.", ["Stamp a skip link or landmark path.", "Keep header and nav identifiable."], ["landmark"]),
		criterion("2.4.2", "Page Titled", "A", "Operable", "2.4 Navigable", "page-titled", "Each view needs a title that describes its topic or purpose.", ["Write unique frame or page titles.", "Match the H1 to the view purpose."], ["heading"]),
		criterion("2.4.3", "Focus Order", "A", "Operable", "2.4 Navigable", "focus-order", "Focus order must preserve meaning and operability.", ["Number the Tab sequence.", "Fix visual order that jumps around the canvas."], ["focus"]),
		criterion("2.4.4", "Link Purpose (In Context)", "A", "Operable", "2.4 Navigable", "link-purpose-in-context", "Link purpose should be clear from the link text or its surrounding context.", ["Avoid repeated “Read more” with no context.", "Name the destination in the link."], ["speech"]),
		criterion("2.4.5", "Multiple Ways", "AA", "Operable", "2.4 Navigable", "multiple-ways", "Offer more than one way to find a page, such as navigation plus search, unless the page is a step in a process.", ["Show search or a sitemap path.", "Keep primary nav consistent."], ["landmark"]),
		criterion("2.4.6", "Headings and Labels", "AA", "Operable", "2.4 Navigable", "headings-and-labels", "Headings and labels must describe topic or purpose.", ["Write specific headings.", "Avoid vague labels such as “Field 1”."], ["heading", "speech"]),
		criterion("2.4.7", "Focus Visible", "AA", "Operable", "2.4 Navigable", "focus-visible", "Keyboard focus must be visible.", ["Design a clear focus ring.", "Never remove outlines without a replacement."], ["contrast", "focus"]),
		criterion("2.4.8", "Location", "AAA", "Operable", "2.4 Navigable", "location", "Help people understand where they are in a set of pages.", ["Show breadcrumbs or current nav state.", "Keep the current item announced."], ["landmark"]),
		criterion("2.4.9", "Link Purpose (Link Only)", "AAA", "Operable", "2.4 Navigable", "link-purpose-link-only", "At AAA, each link should make sense from its own text.", ["Make every link self-describing.", "Avoid relying on nearby sentences."], ["speech"]),
		criterion("2.4.10", "Section Headings", "AAA", "Operable", "2.4 Navigable", "section-headings", "Use headings to organise sections of content.", ["Give each major section a heading.", "Keep the outline sequential."], ["heading"]),
		criterion("2.4.11", "Focus Not Obscured (Minimum)", "AA", "Operable", "2.4 Navigable", "focus-not-obscured-minimum", "When a control receives keyboard focus, sticky headers, footers, and banners must not hide it completely.", [
			"Check focused fields under sticky chrome.",
			"Leave scroll padding so the focused item remains at least partly visible.",
			"Review cookie bars and chat launchers."
		], ["focus"], true),
		criterion("2.4.12", "Focus Not Obscured (Enhanced)", "AAA", "Operable", "2.4 Navigable", "focus-not-obscured-enhanced", "At AAA, the focused control must remain fully visible. Author-created sticky chrome must not cover any part of it.", [
			"Ensure the entire focused component stays visible.",
			"Reserve space above sticky footers.",
			"Test long forms and compact mobile frames."
		], ["focus"], true),
		criterion("2.4.13", "Focus Appearance", "AAA", "Operable", "2.4 Navigable", "focus-appearance", "The focus indicator should be large enough and contrasty enough: at least a 2 CSS pixel perimeter or equivalent area, with 3:1 change-of-contrast.", [
			"Draw a 3px focus ring in this kit as a practical default.",
			"Measure indicator contrast against adjacent colours.",
			"Avoid indicators that only change a faint shadow."
		], ["contrast", "focus"], true),
		criterion("2.5.1", "Pointer Gestures", "A", "Operable", "2.5 Input Modalities", "pointer-gestures", "Multipoint or path-based gestures need a single-pointer alternative unless the gesture is essential.", ["Provide buttons for pinch and swipe actions.", "Do not require a custom path to complete a task."], ["target"]),
		criterion("2.5.2", "Pointer Cancellation", "A", "Operable", "2.5 Input Modalities", "pointer-cancellation", "Actions should complete on pointer up, with a way to abort, unless down-event activation is essential.", ["Avoid destructive actions on press.", "Allow drag-off cancel for buttons."], ["target"]),
		criterion("2.5.3", "Label in Name", "A", "Operable", "2.5 Input Modalities", "label-in-name", "The accessible name of a control should contain the visible label text.", ["Keep visible button text inside the accessible name.", "Do not replace a visible label with unrelated aria text."], ["speech"]),
		criterion("2.5.4", "Motion Actuation", "A", "Operable", "2.5 Input Modalities", "motion-actuation", "Functions triggered by device motion need a UI control and a way to disable the motion trigger.", ["Provide a button for shake or tilt actions.", "Document how to turn motion off."], ["target"]),
		criterion("2.5.5", "Target Size (Enhanced)", "AAA", "Operable", "2.5 Input Modalities", "target-size-enhanced", "Enhanced target size asks for 44×44 CSS pixels, with limited exceptions.", ["Measure icon buttons and close controls.", "Stamp AAA size separately from the 24×24 AA minimum."], ["target"]),
		criterion("2.5.6", "Concurrent Input Mechanisms", "AAA", "Operable", "2.5 Input Modalities", "concurrent-input-mechanisms", "Do not restrict input to one modality when others are available on the platform.", ["Support keyboard, pointer, and touch together.", "Avoid “touch only” modes."], ["focus", "target"]),
		criterion("2.5.7", "Dragging Movements", "AA", "Operable", "2.5 Input Modalities", "dragging-movements", "Any action that uses dragging needs a single-pointer alternative that does not require dragging, unless dragging is essential.", [
			"Pair sliders and reorder lists with buttons or fields.",
			"Stamp a dragging-alternative note on drag handles.",
			"Keep map panning from being the only way to complete a task."
		], ["target"], true),
		criterion("2.5.8", "Target Size (Minimum)", "AA", "Operable", "2.5 Input Modalities", "target-size-minimum", "Pointer targets should be at least 24×24 CSS pixels, or meet a documented spacing, equivalent, inline, user-agent, or essential exception.", [
			"Measure compact icon buttons and pagination.",
			"If a target is smaller, check 24px spacing to neighbours.",
			"Stamp the measured size and AA result."
		], ["target"], true),
		criterion("3.1.1", "Language of Page", "A", "Understandable", "3.1 Readable", "language-of-page", "The default language of each page must be programmatically set.", ["Note the page language in the handoff.", "Keep the H1 language consistent with the page."], []),
		criterion("3.1.2", "Language of Parts", "AA", "Understandable", "3.1 Readable", "language-of-parts", "Passages in another language should be marked so pronunciation can change.", ["Flag quotes or phrases in another language.", "Avoid mixing languages inside one unlabeled control."], []),
		criterion("3.1.3", "Unusual Words", "AAA", "Understandable", "3.1 Readable", "unusual-words", "Provide a way to learn unusual words, jargon, and idioms.", ["Define specialist terms.", "Keep a glossary for dense content."], []),
		criterion("3.1.4", "Abbreviations", "AAA", "Understandable", "3.1 Readable", "abbreviations", "Provide an expanded form or meaning for abbreviations.", ["Spell out acronyms on first use.", "Avoid unexplained internal shorthand."], []),
		criterion("3.1.5", "Reading Level", "AAA", "Understandable", "3.1 Readable", "reading-level", "When text is more advanced than lower secondary level, provide a simpler supplement.", ["Offer a plain-language summary for complex policies.", "Keep task instructions short."], []),
		criterion("3.1.6", "Pronunciation", "AAA", "Understandable", "3.1 Readable", "pronunciation", "Provide pronunciation when meaning is ambiguous without it.", ["Flag heteronyms and names.", "Add pronunciation help where needed."], []),
		criterion("3.2.1", "On Focus", "A", "Understandable", "3.2 Predictable", "on-focus", "Receiving focus must not trigger a change of context.", ["Do not open a new view just because a field is focused.", "Keep menus closed until activation."], ["focus"]),
		criterion("3.2.2", "On Input", "A", "Understandable", "3.2 Predictable", "on-input", "Changing a setting must not automatically change context unless the user was told beforehand.", ["Avoid auto-submitting selects.", "Warn before a control navigates away."], []),
		criterion("3.2.3", "Consistent Navigation", "AA", "Understandable", "3.2 Predictable", "consistent-navigation", "Repeated navigation should appear in the same relative order across a set of pages.", ["Keep nav order stable.", "Stamp the primary navigation landmark."], ["landmark"]),
		criterion("3.2.4", "Consistent Identification", "AA", "Understandable", "3.2 Predictable", "consistent-identification", "Components with the same function should be identified consistently.", ["Reuse the same name for the same action.", "Keep icon meaning stable."], ["speech"]),
		criterion("3.2.5", "Change on Request", "AAA", "Understandable", "3.2 Predictable", "change-on-request", "Context changes should happen only on request, or users should be able to turn automatic changes off.", ["Avoid surprise redirects.", "Give people control of auto-refresh."], []),
		criterion("3.2.6", "Consistent Help", "A", "Understandable", "3.2 Predictable", "consistent-help", "If help is repeated across a set of pages, it must appear in the same relative order. Help includes contact details, human contact, self-help, and automated chat.", [
			"Place help in a consistent header, footer, or side region.",
			"Keep chat launchers in the same corner.",
			"Do not move contact links between steps of a flow."
		], ["landmark"], true),
		criterion("3.3.1", "Error Identification", "A", "Understandable", "3.3 Input Assistance", "error-identification", "If an input error is detected, identify the item and describe the error in text.", ["Do not rely on a red border alone.", "Place the error next to the field."], ["speech", "contrast"]),
		criterion("3.3.2", "Labels or Instructions", "A", "Understandable", "3.3 Input Assistance", "labels-or-instructions", "Provide labels or instructions when content requires user input.", ["Keep visible labels.", "Explain format and required fields before submit."], ["speech"]),
		criterion("3.3.3", "Error Suggestion", "AA", "Understandable", "3.3 Input Assistance", "error-suggestion", "When an error is detected and suggestions are known, offer them unless that would break security or purpose.", ["Suggest the expected format.", "Keep suggestions specific."], ["speech"]),
		criterion("3.3.4", "Error Prevention (Legal, Financial, Data)", "AA", "Understandable", "3.3 Input Assistance", "error-prevention-legal-financial-data", "Legal, financial, and data-changing submissions must be reversible, checked, or confirmed.", ["Add a review step.", "Allow undo for destructive submissions."], []),
		criterion("3.3.5", "Help", "AAA", "Understandable", "3.3 Input Assistance", "help", "Provide context-sensitive help.", ["Place help next to complex fields.", "Keep help text available on focus."], ["landmark"]),
		criterion("3.3.6", "Error Prevention (All)", "AAA", "Understandable", "3.3 Input Assistance", "error-prevention-all", "All submissions that require the user to enter information should be reversible, checked, or confirmed.", ["Add confirmation for important forms.", "Allow review before send."], []),
		criterion("3.3.7", "Redundant Entry", "A", "Understandable", "3.3 Input Assistance", "redundant-entry", "Information already entered in the same process should be auto-populated or available to select, unless re-entry is essential, required for security, or the earlier value is no longer valid.", [
			"Reuse shipping details for billing when appropriate.",
			"Show previously entered values instead of blank fields.",
			"Do not force people to retype the same data across steps."
		], ["speech"], true),
		criterion("3.3.8", "Accessible Authentication (Minimum)", "AA", "Understandable", "3.3 Input Assistance", "accessible-authentication-minimum", "A cognitive function test such as remembering a password or solving a puzzle must not be required unless an alternative, assistance, or object-recognition exception applies. Password managers and paste should work.", [
			"Allow paste into password and code fields.",
			"Support password managers.",
			"Avoid puzzle-only sign-in."
		], ["speech"], true),
		criterion("3.3.9", "Accessible Authentication (Enhanced)", "AAA", "Understandable", "3.3 Input Assistance", "accessible-authentication-enhanced", "At AAA, cognitive tests are further limited: object recognition and personal-content exceptions no longer apply.", [
			"Prefer passkeys, email links, or copy-paste codes.",
			"Do not require identifying pictures as the only path.",
			"Keep authentication free of memory puzzles."
		], ["speech"], true),
		criterion("4.1.2", "Name, Role, Value", "A", "Robust", "4.1 Compatible", "name-role-value", "Custom controls must expose an accurate name, role, and value, including states such as expanded, checked, and selected.", [
			"Stamp accessible name, role, and state.",
			"Prefer native controls in the handoff.",
			"Announce live updates with polite or assertive notes."
		], ["speech"]),
		criterion("4.1.3", "Status Messages", "AA", "Robust", "4.1 Compatible", "status-messages", "Status updates that do not take focus still need to be announced, such as result counts, toasts, and errors.", ["Mark polite live regions for routine updates.", "Use assertive only for urgent interruptions."], ["speech"])
	];
	function getCriterion(id) {
		return WCAG_22_CATALOG.find((item) => item.id === id);
	}
	// src/handoff/types.ts
	var HANDOFF_SCHEMA_VERSION = "1.0.0";
	var HANDOFF_SCHEMA_ID = "https://practa11y.com/schemas/figma-a11y-kit/handoff-1.0.0.json";
	// src/handoff/spec.ts
	function highestLevel(ids) {
		const rank = {
			A: 1,
			AA: 2,
			AAA: 3
		};
		let best = "unknown";
		for (const id of ids) {
			const criterion = getCriterion(id);
			if (!criterion) continue;
			if (best === "unknown" || rank[criterion.level] < rank[best]) best = criterion.level;
		}
		return best;
	}
	function issueFromFinding(finding, document) {
		if (finding.outcome === "pass") return;
		const issue = {
			id: finding.id,
			frameId: document.id,
			frameName: document.name,
			criterionIds: finding.criterionIds,
			level: highestLevel(finding.criterionIds),
			outcome: finding.outcome,
			title: finding.title,
			detail: finding.detail,
			suggestedFix: finding.guidance
		};
		if (finding.nodeId) issue.nodeId = finding.nodeId;
		if (finding.nodeName) issue.nodeName = finding.nodeName;
		return issue;
	}
	function collectNodes(document) {
		return walkNodes(document.children).map((visit) => visit.node);
	}
	function buildFrameSpec(document, report = runDesignChecks(document)) {
		const nodes = collectNodes(document);
		const issues = report.findings.flatMap((finding) => {
			const issue = issueFromFinding(finding, document);
			return issue ? [issue] : [];
		});
		const findingsByNode = /* @__PURE__ */ new Map();
		for (const finding of report.findings) {
			var _findingsByNode$get;
			if (!finding.nodeId) continue;
			const list = (_findingsByNode$get = findingsByNode.get(finding.nodeId)) !== null && _findingsByNode$get !== void 0 ? _findingsByNode$get : [];
			list.push(finding);
			findingsByNode.set(finding.nodeId, list);
		}
		const readingOrder = nodes.map((node, index) => ({
			index: index + 1,
			nodeId: node.id,
			name: node.name,
			role: inferRole(node)
		}));
		const focusOrder = nodes.filter((node) => isFocusable(node)).map((node, index) => ({
			index: index + 1,
			nodeId: node.id,
			name: accessibleNameFor(node),
			role: inferRole(node)
		}));
		const focusIndexById = new Map(focusOrder.map((item) => [item.nodeId, item.index]));
		const headings = nodes.flatMap((node) => {
			const level = headingLevelFromNode(node);
			if (!level) return [];
			return [{
				nodeId: node.id,
				nodeName: node.name,
				level,
				text: headingText(node)
			}];
		});
		const landmarks = nodes.flatMap((node) => {
			const role = inferLandmarkRole(node);
			if (!role) return [];
			return [{
				nodeId: node.id,
				name: node.name,
				role,
				label: accessibleNameFor(node)
			}];
		});
		const accessibleNames = nodes.filter((node) => isFocusable(node) || inferRole(node) === "heading" || Boolean(inferLandmarkRole(node))).map((node) => ({
			nodeId: node.id,
			name: node.name,
			accessibleName: accessibleNameFor(node),
			role: inferRole(node)
		}));
		const states = nodes.flatMap((node) => statesFor(node).map((state) => ({
			nodeId: node.id,
			name: node.name,
			state
		})));
		const keyboard = nodes.flatMap((node) => {
			const keys = keyboardFor(node);
			if (keys.length === 0) return [];
			return [{
				nodeId: node.id,
				name: node.name,
				keys
			}];
		});
		const nodeRecords = {};
		const rootRecord = {
			id: document.id,
			name: document.name,
			type: "FRAME",
			role: inferRole(_objectSpread2(_objectSpread2({
				id: document.id,
				name: document.name,
				type: "FRAME",
				x: 0,
				y: 0,
				width: document.width,
				height: document.height,
				visible: true,
				opacity: 1,
				fills: document.fills,
				strokes: [],
				strokeWeight: 0,
				children: document.children
			}, document.notes ? { notes: document.notes } : {}), document.kitComponentId ? { kitComponentId: document.kitComponentId } : {})),
			accessibleName: document.name,
			readingIndex: 0,
			states: [],
			keyboard: [],
			criterionIds: []
		};
		if (document.kitComponentId && getKitItem(document.kitComponentId)) rootRecord.kitComponentId = document.kitComponentId;
		if (document.kitVariant) rootRecord.kitVariant = document.kitVariant;
		if (document.notes) rootRecord.notes = document.notes;
		nodeRecords[document.id] = rootRecord;
		nodes.forEach((node, index) => {
			var _findingsByNode$get2, _node$componentName;
			const record = {
				id: node.id,
				name: node.name,
				type: node.type,
				role: inferRole(node),
				accessibleName: accessibleNameFor(node),
				readingIndex: index + 1,
				states: statesFor(node),
				keyboard: keyboardFor(node),
				criterionIds: [...new Set(((_findingsByNode$get2 = findingsByNode.get(node.id)) !== null && _findingsByNode$get2 !== void 0 ? _findingsByNode$get2 : []).flatMap((finding) => finding.criterionIds))]
			};
			const headingLevel = headingLevelFromNode(node);
			if (headingLevel) record.headingLevel = headingLevel;
			const landmarkRole = inferLandmarkRole(node);
			if (landmarkRole) record.landmarkRole = landmarkRole;
			const focusIndex = focusIndexById.get(node.id);
			if (focusIndex) record.focusIndex = focusIndex;
			const kitId = inferKitComponentId((_node$componentName = node.componentName) !== null && _node$componentName !== void 0 ? _node$componentName : node.name, node.kitComponentId);
			if (kitId) record.kitComponentId = kitId;
			if (node.kitVariant) record.kitVariant = node.kitVariant;
			if (node.notes) record.notes = node.notes;
			nodeRecords[node.id] = record;
		});
		const criteria = {};
		for (const finding of report.findings) for (const id of finding.criterionIds) {
			var _criteria$id, _getCriterion$title, _getCriterion, _getCriterion$level, _getCriterion2;
			const existing = (_criteria$id = criteria[id]) !== null && _criteria$id !== void 0 ? _criteria$id : {
				id,
				title: (_getCriterion$title = (_getCriterion = getCriterion(id)) === null || _getCriterion === void 0 ? void 0 : _getCriterion.title) !== null && _getCriterion$title !== void 0 ? _getCriterion$title : id,
				level: (_getCriterion$level = (_getCriterion2 = getCriterion(id)) === null || _getCriterion2 === void 0 ? void 0 : _getCriterion2.level) !== null && _getCriterion$level !== void 0 ? _getCriterion$level : "unknown",
				nodeIds: [],
				issueIds: [],
				outcomes: []
			};
			if (finding.nodeId && !existing.nodeIds.includes(finding.nodeId)) existing.nodeIds.push(finding.nodeId);
			if (finding.outcome !== "pass" && !existing.issueIds.includes(finding.id)) existing.issueIds.push(finding.id);
			if (!existing.outcomes.includes(finding.outcome)) existing.outcomes.push(finding.outcome);
			criteria[id] = existing;
		}
		return {
			id: document.id,
			name: document.name,
			pageName: document.pageName,
			headings,
			landmarks,
			readingOrder,
			focusOrder,
			accessibleNames,
			states,
			keyboard,
			issues,
			nodes: nodeRecords,
			criteria
		};
	}
	function buildHandoffBundle(documents) {
		var _documents$0$pageName, _documents$;
		const frames = documents.map((document) => buildFrameSpec(document, runDesignChecks(document)));
		return {
			schemaVersion: HANDOFF_SCHEMA_VERSION,
			schema: HANDOFF_SCHEMA_ID,
			generator: "Practa11y Figma A11y Kit",
			wcagVersion: "2.2",
			pageName: (_documents$0$pageName = (_documents$ = documents[0]) === null || _documents$ === void 0 ? void 0 : _documents$.pageName) !== null && _documents$0$pageName !== void 0 ? _documents$0$pageName : "Page",
			frames
		};
	}
	// src/handoff/csv.ts
	var JIRA_CSV_HEADERS = [
		"Summary",
		"Issue Type",
		"Criterion",
		"Level",
		"Frame",
		"Layer",
		"Outcome",
		"Suggested Fix",
		"Description"
	];
	function escapeCsvField(value) {
		if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, "\"\"")}"`;
		return value;
	}
	function rowFor(issue) {
		var _issue$nodeName;
		const criterion = issue.criterionIds.join(" ");
		const summary = `${criterion || "WCAG"} ${issue.title}`.trim();
		const description = [
			issue.detail,
			issue.nodeName ? `Layer: ${issue.nodeName}` : "",
			`Frame: ${issue.frameName}`
		].filter(Boolean).join("\n");
		return [
			summary,
			"Bug",
			criterion,
			issue.level,
			issue.frameName,
			(_issue$nodeName = issue.nodeName) !== null && _issue$nodeName !== void 0 ? _issue$nodeName : "",
			issue.outcome,
			issue.suggestedFix,
			description
		];
	}
	function renderJiraCsv(bundle) {
		const rows = [JIRA_CSV_HEADERS.map((header) => escapeCsvField(header)).join(",")];
		for (const frame of bundle.frames) for (const issue of frame.issues) rows.push(rowFor(issue).map((field) => escapeCsvField(field)).join(","));
		return `${rows.join("\r\n")}\r\n`;
	}
	// src/handoff/schema.ts
	var HANDOFF_JSON_SCHEMA = {
		$id: HANDOFF_SCHEMA_ID,
		$schema: "https://json-schema.org/draft/2020-12/schema",
		title: "Practa11y Figma A11y Kit developer handoff",
		description: "Machine-readable WCAG 2.2 handoff export. Frame nodes are keyed by Figma node id. Criteria are keyed by WCAG 2.2 success criterion id.",
		type: "object",
		required: [
			"schemaVersion",
			"schema",
			"generator",
			"wcagVersion",
			"pageName",
			"frames"
		],
		properties: {
			schemaVersion: { const: HANDOFF_SCHEMA_VERSION },
			schema: { const: HANDOFF_SCHEMA_ID },
			generator: { const: "Practa11y Figma A11y Kit" },
			wcagVersion: { const: "2.2" },
			pageName: { type: "string" },
			frames: {
				type: "array",
				items: { $ref: "#/$defs/frame" }
			},
			schemaDocument: { type: "object" }
		},
		$defs: {
			frame: {
				type: "object",
				required: [
					"id",
					"name",
					"pageName",
					"headings",
					"landmarks",
					"readingOrder",
					"focusOrder",
					"accessibleNames",
					"states",
					"keyboard",
					"issues",
					"nodes",
					"criteria"
				],
				properties: {
					id: { type: "string" },
					name: { type: "string" },
					pageName: { type: "string" },
					headings: { type: "array" },
					landmarks: { type: "array" },
					readingOrder: { type: "array" },
					focusOrder: { type: "array" },
					accessibleNames: { type: "array" },
					states: { type: "array" },
					keyboard: { type: "array" },
					issues: {
						type: "array",
						items: { $ref: "#/$defs/issue" }
					},
					nodes: {
						type: "object",
						additionalProperties: { $ref: "#/$defs/node" },
						description: "Keyed by Figma node id."
					},
					criteria: {
						type: "object",
						additionalProperties: { $ref: "#/$defs/criterion" },
						description: "Keyed by WCAG 2.2 criterion id, for example 1.4.3."
					}
				}
			},
			node: {
				type: "object",
				required: [
					"id",
					"name",
					"type",
					"role",
					"accessibleName",
					"readingIndex",
					"states",
					"keyboard",
					"criterionIds"
				],
				properties: {
					id: { type: "string" },
					name: { type: "string" },
					type: { type: "string" },
					role: { type: "string" },
					accessibleName: { type: "string" },
					headingLevel: {
						type: "integer",
						minimum: 1,
						maximum: 6
					},
					landmarkRole: { type: "string" },
					focusIndex: {
						type: "integer",
						minimum: 1
					},
					readingIndex: {
						type: "integer",
						minimum: 1
					},
					states: {
						type: "array",
						items: { type: "string" }
					},
					keyboard: {
						type: "array",
						items: { type: "string" }
					},
					kitComponentId: { type: "string" },
					kitVariant: { type: "string" },
					criterionIds: {
						type: "array",
						items: { type: "string" }
					},
					notes: { type: "string" }
				}
			},
			criterion: {
				type: "object",
				required: [
					"id",
					"title",
					"level",
					"nodeIds",
					"issueIds",
					"outcomes"
				],
				properties: {
					id: { type: "string" },
					title: { type: "string" },
					level: { enum: [
						"A",
						"AA",
						"AAA",
						"unknown"
					] },
					nodeIds: {
						type: "array",
						items: { type: "string" }
					},
					issueIds: {
						type: "array",
						items: { type: "string" }
					},
					outcomes: {
						type: "array",
						items: { enum: [
							"pass",
							"fail",
							"needs-review"
						] }
					}
				}
			},
			issue: {
				type: "object",
				required: [
					"id",
					"frameId",
					"frameName",
					"criterionIds",
					"level",
					"outcome",
					"title",
					"detail",
					"suggestedFix"
				],
				properties: {
					id: { type: "string" },
					nodeId: { type: "string" },
					nodeName: { type: "string" },
					frameId: { type: "string" },
					frameName: { type: "string" },
					criterionIds: {
						type: "array",
						items: { type: "string" }
					},
					level: { enum: [
						"A",
						"AA",
						"AAA",
						"unknown"
					] },
					outcome: { enum: ["fail", "needs-review"] },
					title: { type: "string" },
					detail: { type: "string" },
					suggestedFix: { type: "string" }
				}
			}
		}
	};
	// src/handoff/json.ts
	function renderJson(bundle) {
		return `${JSON.stringify(_objectSpread2(_objectSpread2({}, bundle), {}, { schemaDocument: HANDOFF_JSON_SCHEMA }), null, 2)}\n`;
	}
	// src/handoff/markdown.ts
	function listOrNone(items, empty) {
		if (items.length === 0) return `- ${empty}`;
		return items.map((item) => `- ${item}`).join("\n");
	}
	function renderFrameMarkdown(frame) {
		const headingLines = frame.headings.map((item) => `H${item.level} ${item.text || item.nodeName} (\`${item.nodeId}\`)`);
		const landmarkLines = frame.landmarks.map((item) => `${item.role}: ${item.label} (\`${item.nodeId}\`)`);
		const readingLines = frame.readingOrder.map((item) => `${item.index}. ${item.name} — ${item.role} (\`${item.nodeId}\`)`);
		const focusLines = frame.focusOrder.map((item) => `${item.index}. ${item.name} — ${item.role} (\`${item.nodeId}\`)`);
		const nameLines = frame.accessibleNames.map((item) => `${item.accessibleName} — ${item.role} (\`${item.nodeId}\`)`);
		const stateLines = frame.states.map((item) => `${item.name}: ${item.state} (\`${item.nodeId}\`)`);
		const keyboardLines = frame.keyboard.map((item) => `${item.name}: ${item.keys.join(" ")} (\`${item.nodeId}\`)`);
		const issueLines = frame.issues.map((item) => {
			const criteria = item.criterionIds.join(", ") || "unmapped";
			const layer = item.nodeName ? ` · ${item.nodeName}` : "";
			return `**${item.outcome}** ${item.title} (${criteria}, ${item.level})${layer}\n  ${item.detail}\n  Fix: ${item.suggestedFix}`;
		});
		return [
			`# ${frame.name}`,
			"",
			`Page: ${frame.pageName}`,
			`Frame id: \`${frame.id}\``,
			"",
			"## Headings",
			"",
			listOrNone(headingLines, "No headings found."),
			"",
			"## Landmarks",
			"",
			listOrNone(landmarkLines, "No landmarks inferred from layer names."),
			"",
			"## Reading order",
			"",
			readingLines.length > 0 ? readingLines.join("\n") : "No visible layers.",
			"",
			"## Focus order",
			"",
			focusLines.length > 0 ? focusLines.join("\n") : "No keyboard stops inferred.",
			"",
			"## Accessible names",
			"",
			listOrNone(nameLines, "No named controls inferred."),
			"",
			"## States",
			"",
			listOrNone(stateLines, "No control states inferred."),
			"",
			"## Keyboard map",
			"",
			listOrNone(keyboardLines, "No keyboard notes inferred."),
			"",
			"## Open issues",
			"",
			issueLines.length > 0 ? issueLines.join("\n\n") : "No unresolved issues.",
			""
		].join("\n");
	}
	function renderMarkdown(bundle) {
		return `${[
			"# Practa11y developer handoff",
			"",
			`Schema ${bundle.schemaVersion} · WCAG ${bundle.wcagVersion} · ${bundle.pageName}`,
			"",
			"One specification per frame. Open issues are fail and needs-review findings from the local design checks.",
			"",
			""
		].join("\n")}${bundle.frames.map(renderFrameMarkdown).join("\n---\n\n")}`;
	}
	// src/plugin/export-handoff.ts
	function exportHandoff(format) {
		const bundle = buildHandoffBundle(readDesignSelection());
		const issueCount = bundle.frames.reduce((count, frame) => count + frame.issues.length, 0);
		const stamp = "practa11y-handoff";
		if (format === "markdown") return {
			format,
			filename: `${stamp}.md`,
			mimeType: "text/markdown;charset=utf-8",
			content: renderMarkdown(bundle),
			frameCount: bundle.frames.length,
			issueCount
		};
		if (format === "json") return {
			format,
			filename: `${stamp}.json`,
			mimeType: "application/json;charset=utf-8",
			content: renderJson(bundle),
			frameCount: bundle.frames.length,
			issueCount
		};
		return {
			format: "csv",
			filename: `${stamp}-jira.csv`,
			mimeType: "text/csv;charset=utf-8",
			content: renderJiraCsv(bundle),
			frameCount: bundle.frames.length,
			issueCount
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
		width: 500,
		height: 780,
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
				case "insert-kit-component": {
					const result = await insertKitComponent(message.payload);
					post({
						type: "kit-inserted",
						componentId: message.payload.componentId,
						name: result.name,
						variant: result.variant
					});
					post({
						type: "status",
						message: `Inserted ${result.name} on the canvas.`
					});
					publishSelection();
					break;
				}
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
				case "run-design-checks": {
					const report = runDesignChecks(readDesignSelection());
					post({
						type: "design-check-result",
						report
					});
					post({
						type: "status",
						message: `Design checks finished: ${report.counts.fail} fail, ${report.counts.needsReview} needs review, ${report.counts.pass} pass.`
					});
					break;
				}
				case "write-native-annotations": {
					const result = await writeNativeAnnotations();
					post({
						type: "native-annotations-written",
						written: result.written,
						skipped: result.skipped,
						categoryLabel: result.category.label,
						categorySource: result.category.source
					});
					post({
						type: "status",
						message: `Wrote ${result.written} Dev Mode annotation${result.written === 1 ? "" : "s"} in the ${result.category.label} category.`
					});
					break;
				}
				case "export-handoff": {
					const exported = exportHandoff(message.format === "json" || message.format === "csv" ? message.format : "markdown");
					post({
						type: "handoff-exported",
						format: exported.format,
						filename: exported.filename,
						mimeType: exported.mimeType,
						content: exported.content,
						frameCount: exported.frameCount,
						issueCount: exported.issueCount
					});
					post({
						type: "status",
						message: `Exported ${exported.frameCount} frame spec${exported.frameCount === 1 ? "" : "s"} as ${exported.format}.`
					});
					break;
				}
				case "focus-node": {
					const focused = await focusSceneNode(message.nodeId);
					post({
						type: focused ? "status" : "error",
						message: focused ? "Selected the matching layer on the canvas." : "That layer is no longer on this page."
					});
					if (focused) publishSelection();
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
