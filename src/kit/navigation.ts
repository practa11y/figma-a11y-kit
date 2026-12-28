import type { DesignNode } from "../checks/types";
import {
  actionButton,
  bodyText,
  heading1,
  heading2,
  kitNode,
  kitText,
  linkControl,
  maxBottom,
  wrapComponent,
} from "./primitives";
import { KIT_FIELD_WIDTH, KIT_GAP, KIT_PAD, KIT_TARGET, KIT_WIDTH, type KitTheme } from "./tokens";

function finish(id: string, title: string, theme: KitTheme, children: DesignNode[], notes?: string): DesignNode {
  const height = Math.max(maxBottom(children) + KIT_PAD, 160);
  return wrapComponent(id, title, theme, height, children, notes);
}

export function generateSkipLink(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [
    heading1("skip-h1", "Skip link", theme),
    bodyText(
      "skip-note",
      "Skip link guidance",
      "The first Tab stop reveals this link and moves focus to main content.",
      theme,
      { x: KIT_PAD, y: 72, width: KIT_FIELD_WIDTH, height: 44 },
      { muted: true },
    ),
    linkControl({
      id: "skip-link",
      name: "Skip to main content link",
      x: KIT_PAD,
      y: 128,
      width: 220,
      height: KIT_TARGET,
      theme,
      label: "Skip to main content",
      notes: "Visible on focus. Target is at least 44×44. Moves focus to the main landmark.",
    }),
  ];
  return finish("kit-skip-link", "Practa11y / Skip link / focus", theme, children);
}

export function generateHeaderNav(theme: KitTheme, variant: string): DesignNode {
  const mobile = variant === "mobile";
  const children: DesignNode[] = [heading1("nav-h1", "Primary navigation", theme)];
  const bar = kitNode({
    id: "nav-bar",
    name: "Primary navigation bar",
    type: "FRAME",
    x: KIT_PAD,
    y: 72,
    width: KIT_FIELD_WIDTH,
    height: mobile ? 168 : 120,
    fills: [{ kind: "solid", color: hex(theme.surface), visible: true }],
    strokes: [{ kind: "solid", color: hex(theme.border), visible: true }],
    strokeWeight: 2,
    interactive: false,
    focusable: false,
    notes: "Page landmark with primary navigation. Current page is marked.",
    children: [],
  });
  children.push(bar);
  children.push(
    kitText({
      id: "nav-brand",
      name: "Product name",
      x: KIT_PAD + 12,
      y: 84,
      width: 160,
      height: 22,
      characters: "Practa11y",
      fill: theme.ink,
      fontSize: 16,
      fontWeight: 700,
    }),
  );
  children.push(
    actionButton({
      id: "nav-menu",
      name: "Menu button",
      x: KIT_PAD + KIT_FIELD_WIDTH - 100,
      y: 80,
      width: 88,
      height: KIT_TARGET,
      theme,
      label: "Menu",
      fill: theme.surface,
      labelFill: theme.ink,
      stroke: theme.border,
      notes: "Responsive menu trigger. 44×44 target. Expands the primary navigation.",
    }),
  );
  if (mobile) {
    children.push(
      linkControl({
        id: "nav-home",
        x: KIT_PAD + 12,
        y: 132,
        width: 120,
        height: KIT_TARGET,
        theme,
        label: "Home",
      }),
      linkControl({
        id: "nav-forms",
        x: KIT_PAD + 12,
        y: 180,
        width: 120,
        height: KIT_TARGET,
        theme,
        label: "Forms",
        current: true,
      }),
    );
  } else {
    children.push(
      linkControl({
        id: "nav-home",
        x: KIT_PAD + 12,
        y: 132,
        width: 88,
        height: KIT_TARGET,
        theme,
        label: "Home",
      }),
      linkControl({
        id: "nav-forms",
        x: KIT_PAD + 108,
        y: 132,
        width: 96,
        height: KIT_TARGET,
        theme,
        label: "Forms",
        current: true,
      }),
      linkControl({
        id: "nav-guides",
        x: KIT_PAD + 212,
        y: 132,
        width: 88,
        height: KIT_TARGET,
        theme,
        label: "Guides",
      }),
    );
  }
  return finish("kit-header-nav", `Practa11y / Primary navigation / ${mobile ? "mobile" : "desktop"}`, theme, children);
}

function hex(color: string) {
  const value = color.replace("#", "");
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
    a: 1,
  };
}

export function generateBreadcrumbs(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [
    heading1("crumb-h1", "Breadcrumbs", theme),
    bodyText("crumb-note", "Breadcrumb guidance", "Navigation landmark. Separators are decorative.", theme, {
      x: KIT_PAD,
      y: 72,
      width: KIT_FIELD_WIDTH,
      height: 22,
    }, { muted: true, notes: "nav landmark named Breadcrumb." }),
    linkControl({
      id: "crumb-home",
      x: KIT_PAD,
      y: 108,
      width: 88,
      height: KIT_TARGET,
      theme,
      label: "Home",
    }),
    kitText({
      id: "crumb-sep-1",
      name: "Breadcrumb separator",
      x: KIT_PAD + 92,
      y: 119,
      width: 16,
      height: 22,
      characters: "/",
      fill: theme.ink,
      fontSize: 16,
      notes: "Decorative separator. Hidden from the accessibility tree.",
    }),
    linkControl({
      id: "crumb-forms",
      x: KIT_PAD + 112,
      y: 108,
      width: 96,
      height: KIT_TARGET,
      theme,
      label: "Forms",
    }),
    kitText({
      id: "crumb-sep-2",
      name: "Breadcrumb separator",
      x: KIT_PAD + 212,
      y: 119,
      width: 16,
      height: 22,
      characters: "/",
      fill: theme.ink,
      fontSize: 16,
      notes: "Decorative separator. Hidden from the accessibility tree.",
    }),
    linkControl({
      id: "crumb-current",
      x: KIT_PAD,
      y: 160,
      width: 140,
      height: KIT_TARGET,
      theme,
      label: "Text input",
      current: true,
    }),
  ];
  return finish("kit-breadcrumbs", "Practa11y / Breadcrumbs / default", theme, children);
}

export function generatePagination(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [
    heading1("page-h1", "Pagination", theme),
    linkControl({
      id: "page-prev",
      x: KIT_PAD,
      y: 80,
      width: 108,
      height: KIT_TARGET,
      theme,
      label: "Previous",
      notes: "Previous page. Accessible name: Previous page.",
    }),
    linkControl({
      id: "page-1",
      x: KIT_PAD + 116,
      y: 80,
      width: KIT_TARGET,
      height: KIT_TARGET,
      theme,
      label: "1",
      notes: "Page 1.",
    }),
    linkControl({
      id: "page-2",
      x: KIT_PAD + 168,
      y: 80,
      width: KIT_TARGET,
      height: KIT_TARGET,
      theme,
      label: "2",
      current: true,
      notes: 'Current page. aria-current="page". Accessible name: Page 2.',
    }),
    linkControl({
      id: "page-3",
      x: KIT_PAD + 220,
      y: 80,
      width: KIT_TARGET,
      height: KIT_TARGET,
      theme,
      label: "3",
      notes: "Page 3.",
    }),
    linkControl({
      id: "page-next",
      x: KIT_PAD,
      y: 136,
      width: 88,
      height: KIT_TARGET,
      theme,
      label: "Next",
      notes: "Next page. Accessible name: Next page.",
    }),
  ];
  return finish("kit-pagination", "Practa11y / Pagination / default", theme, children);
}

export function generateSideNav(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [
    heading1("side-h1", "Side navigation", theme),
    heading2("side-h2-forms", "Forms", theme, 72),
    linkControl({
      id: "side-text",
      x: KIT_PAD,
      y: 108,
      width: KIT_FIELD_WIDTH,
      height: KIT_TARGET,
      theme,
      label: "Text input",
      current: true,
    }),
    linkControl({
      id: "side-select",
      x: KIT_PAD + 16,
      y: 160,
      width: KIT_FIELD_WIDTH - 16,
      height: KIT_TARGET,
      theme,
      label: "Select",
      notes: "Nested section link.",
    }),
    heading2("side-h2-nav", "Navigation", theme, 216),
    linkControl({
      id: "side-skip",
      x: KIT_PAD,
      y: 252,
      width: KIT_FIELD_WIDTH,
      height: KIT_TARGET,
      theme,
      label: "Skip link",
    }),
  ];
  return finish("kit-side-nav", "Practa11y / Side navigation / default", theme, children);
}

export function generateFooter(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [
    heading1("footer-h1", "Site information", theme),
    heading2("footer-h2-help", "Help", theme, 72),
    linkControl({
      id: "footer-guides",
      x: KIT_PAD,
      y: 108,
      width: 120,
      height: KIT_TARGET,
      theme,
      label: "Guides",
    }),
    linkControl({
      id: "footer-contact",
      x: KIT_PAD + 132,
      y: 108,
      width: 120,
      height: KIT_TARGET,
      theme,
      label: "Contact",
    }),
    heading2("footer-h2-legal", "Legal", theme, 164),
    linkControl({
      id: "footer-privacy",
      x: KIT_PAD,
      y: 200,
      width: 140,
      height: KIT_TARGET,
      theme,
      label: "Privacy",
    }),
    linkControl({
      id: "footer-a11y",
      x: KIT_PAD,
      y: 252,
      width: 220,
      height: KIT_TARGET,
      theme,
      label: "Accessibility",
      notes: "High-contrast accessibility statement link.",
    }),
    bodyText(
      "footer-maintainer",
      "Maintainer",
      "Maintained by PRACTA11Y LTD.",
      theme,
      { x: KIT_PAD, y: 308, width: KIT_FIELD_WIDTH, height: 22 },
      { muted: true },
    ),
  ];
  return finish(
    "kit-footer",
    "Practa11y / Site information / default",
    theme,
    children,
    "Footer landmark with grouped links and high-contrast legal and accessibility links.",
  );
}

export function generateBackLink(theme: KitTheme, _variant: string): DesignNode {
  const children: DesignNode[] = [
    heading1("back-h1", "Back link", theme),
    linkControl({
      id: "back-link",
      x: KIT_PAD,
      y: 80,
      width: 96,
      height: KIT_TARGET,
      theme,
      label: "Back",
      notes: "Concise label. 44×44 target. Returns to the previous step.",
    }),
  ];
  return finish("kit-back-link", "Practa11y / Back link / default", theme, children);
}

export function generateNavigationComponent(id: string, theme: KitTheme, variant: string): DesignNode {
  switch (id) {
    case "skip-link":
      return generateSkipLink(theme, variant);
    case "header-nav":
      return generateHeaderNav(theme, variant);
    case "breadcrumbs":
      return generateBreadcrumbs(theme, variant);
    case "pagination":
      return generatePagination(theme, variant);
    case "side-nav":
      return generateSideNav(theme, variant);
    case "footer":
      return generateFooter(theme, variant);
    case "back-link":
      return generateBackLink(theme, variant);
    default:
      throw new Error(`Unknown navigation component: ${id}`);
  }
}

export const NAV_LAYOUT = { width: KIT_WIDTH, gap: KIT_GAP };
