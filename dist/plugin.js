(function() {
	// src/shared/messages.ts
	var UI_TYPES = /* @__PURE__ */ new Set([
		"ui-ready",
		"request-selection",
		"insert-stamp",
		"run-quick-check",
		"run-design-checks",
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
		return {
			id: node.id,
			name: node.name,
			pageName,
			width: node.width,
			height: node.height,
			fills: node.fills,
			children: node.children
		};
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
	function rgbToHex$1(color) {
		const toByte = (value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, "0").toUpperCase();
		return `#${toByte(color.r)}${toByte(color.g)}${toByte(color.b)}`;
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
		if ("children" in node) serialized.children = node.children.filter((child) => child.name !== ANNOTATION_LAYER_NAME).map((child) => serializeDesignNode(child));
		return serialized;
	}
	function documentFromSceneNode(node) {
		const serialized = serializeDesignNode(node);
		return {
			id: serialized.id,
			name: serialized.name,
			pageName: figma.currentPage.name,
			width: serialized.width,
			height: serialized.height,
			fills: serialized.fills,
			children: serialized.children.length > 0 ? serialized.children : [serialized]
		};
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
		width: 440,
		height: 740,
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
