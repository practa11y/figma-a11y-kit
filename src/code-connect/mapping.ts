import { KIT_CATALOG, getKitItem } from "../kit/catalog";
import type { KitComponentId } from "../kit/types";

export const ACCESSIBLE_COMPONENTS_PACKAGE = "@practa11y/accessible-components";
export const ACCESSIBLE_COMPONENTS_REPO = "https://github.com/practa11y/accessible-components";
export const CHECKER_HOME = "https://practa11y.com";
export const CHECKER_STORE =
  "https://chromewebstore.google.com/detail/practa11y-checker/paooofddhelemmnecpbccifebpjliibn";

export type CodeConnectMapping = {
  kitId: KitComponentId;
  kitName: string;
  exportName: string;
  importPath: string;
  publishedOnNpm: false;
  snippet: string;
  htmlSnippet: string;
  notes: string;
};

const PACKAGE_NOTE =
  "@practa11y/accessible-components is not published on the public npm registry. Install from GitHub or a local clone. Code Connect mappings in this repository are source files only until a team publishes them to a Figma library.";

function mapping(
  kitId: KitComponentId,
  exportName: string,
  snippet: string,
  htmlSnippet: string,
  notes: string,
): CodeConnectMapping {
  const item = getKitItem(kitId);
  return {
    kitId,
    kitName: item?.name ?? kitId,
    exportName,
    importPath: ACCESSIBLE_COMPONENTS_PACKAGE,
    publishedOnNpm: false,
    snippet,
    htmlSnippet,
    notes: `${notes} ${PACKAGE_NOTE}`,
  };
}

export const CODE_CONNECT_MAPPINGS: CodeConnectMapping[] = [
  mapping(
    "text-input",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<FormField id="account-id" label="Account identifier" hint="As shown on your letter">
  {(props) => <input {...props} name="accountId" />}
</FormField>`,
    `<label for="account-id">Account identifier</label>
<input id="account-id" name="accountId" aria-describedby="account-id-hint" />
<p id="account-id-hint">As shown on your letter</p>`,
    "Maps the labelled text input to FormField.",
  ),
  mapping(
    "textarea",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<FormField id="notes" label="Project notes">
  {(props) => <textarea {...props} name="notes" />}
</FormField>`,
    `<label for="notes">Project notes</label>
<textarea id="notes" name="notes"></textarea>`,
    "Maps the labelled textarea to FormField.",
  ),
  mapping(
    "select",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<FormField id="country" label="Country">
  {(props) => (
    <select {...props} name="country">
      <option>United Kingdom</option>
    </select>
  )}
</FormField>`,
    `<label for="country">Country</label>
<select id="country" name="country">
  <option>United Kingdom</option>
</select>`,
    "Native select stays labelled through FormField.",
  ),
  mapping(
    "checkbox-group",
    "CheckboxGroup",
    `import { CheckboxGroup } from "@practa11y/accessible-components";

<CheckboxGroup
  legend="Contact preferences"
  options={[
    { value: "email", label: "Email" },
    { value: "sms", label: "Text message" },
  ]}
/>`,
    `<fieldset>
  <legend>Contact preferences</legend>
  <label><input type="checkbox" name="contact" value="email" /> Email</label>
  <label><input type="checkbox" name="contact" value="sms" /> Text message</label>
</fieldset>`,
    "Maps the fieldset checkbox group to CheckboxGroup.",
  ),
  mapping(
    "radio-group",
    "RadioGroup",
    `import { RadioGroup } from "@practa11y/accessible-components";

<RadioGroup
  legend="Delivery speed"
  name="delivery"
  options={[
    { value: "standard", label: "Standard" },
    { value: "express", label: "Express" },
  ]}
/>`,
    `<fieldset>
  <legend>Delivery speed</legend>
  <label><input type="radio" name="delivery" value="standard" /> Standard</label>
  <label><input type="radio" name="delivery" value="express" /> Express</label>
</fieldset>`,
    "Maps the fieldset radio group to RadioGroup.",
  ),
  mapping(
    "date-input",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<fieldset>
  <legend>Start date</legend>
  <FormField id="start-day" label="Day">{(props) => <input {...props} inputMode="numeric" />}</FormField>
  <FormField id="start-month" label="Month">{(props) => <input {...props} inputMode="numeric" />}</FormField>
  <FormField id="start-year" label="Year">{(props) => <input {...props} inputMode="numeric" />}</FormField>
</fieldset>`,
    `<fieldset>
  <legend>Start date</legend>
  <label for="start-day">Day</label> <input id="start-day" inputmode="numeric" />
  <label for="start-month">Month</label> <input id="start-month" inputmode="numeric" />
  <label for="start-year">Year</label> <input id="start-year" inputmode="numeric" />
</fieldset>`,
    "accessible-components has no dedicated date control. Compose FormField day, month, and year inputs.",
  ),
  mapping(
    "character-count",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<FormField id="bio" label="Short bio" hint="200 characters remaining">
  {(props) => <textarea {...props} maxLength={200} />}
</FormField>`,
    `<label for="bio">Short bio</label>
<textarea id="bio" maxlength="200" aria-describedby="bio-count"></textarea>
<p id="bio-count" aria-live="polite">200 characters remaining</p>`,
    "Compose FormField with a polite remaining-count hint. There is no separate CharacterCount export.",
  ),
  mapping(
    "error-summary",
    "ErrorSummary",
    `import { ErrorSummary } from "@practa11y/accessible-components";

<ErrorSummary
  title="There is a problem"
  items={[{ href: "#account-id", text: "Enter an account identifier" }]}
/>`,
    `<div role="alert" tabindex="-1">
  <h2>There is a problem</h2>
  <a href="#account-id">Enter an account identifier</a>
</div>`,
    "Maps the error summary to ErrorSummary.",
  ),
  mapping(
    "hint-text",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<FormField id="reference" label="Account reference" hint="Use the reference on your letter">
  {(props) => <input {...props} />}
</FormField>`,
    `<label for="reference">Account reference</label>
<p id="reference-hint">Use the reference on your letter</p>
<input id="reference" aria-describedby="reference-hint" />`,
    "Hint text is associated through FormField.",
  ),
  mapping(
    "password-input",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<FormField id="password" label="Password" hint="Paste is allowed">
  {(props) => <input {...props} type="password" autoComplete="current-password" />}
</FormField>
<button type="button">Show password</button>`,
    `<label for="password">Password</label>
<input id="password" type="password" autocomplete="current-password" />
<button type="button">Show password</button>`,
    "Password fields use FormField plus a show/hide button. Paste must stay available.",
  ),
  mapping(
    "file-upload",
    "FormField",
    `import { FormField } from "@practa11y/accessible-components";

<FormField id="evidence" label="Upload evidence">
  {(props) => <input {...props} type="file" />}
</FormField>`,
    `<label for="evidence">Upload evidence</label>
<input id="evidence" type="file" />
<button type="button">Choose file</button>`,
    "Provide a Choose file button as the single-pointer alternative to a dropzone.",
  ),
  mapping(
    "button",
    "button",
    `<button type="button">Continue</button>`,
    `<button type="button">Continue</button>`,
    "accessible-components does not export a Button. Use a native button with a visible name and 44 px target.",
  ),
  mapping(
    "skip-link",
    "SkipLink",
    `import { SkipLink } from "@practa11y/accessible-components";

<SkipLink href="#main-content">Skip to main content</SkipLink>
<main id="main-content" tabIndex={-1}>…</main>`,
    `<a class="p11y-skip-link" href="#main-content">Skip to main content</a>
<main id="main-content" tabindex="-1">…</main>`,
    "Maps the skip link to SkipLink.",
  ),
  mapping(
    "header-nav",
    "MenuButton",
    `import { MenuButton } from "@practa11y/accessible-components";

<header>
  <nav aria-label="Primary">
    <a href="/" aria-current="page">Home</a>
  </nav>
  <MenuButton label="Menu" items={[{ id: "home", label: "Home" }]} />
</header>`,
    `<header>
  <nav aria-label="Primary">
    <a href="/" aria-current="page">Home</a>
  </nav>
</header>`,
    "Desktop primary navigation is a named nav landmark. The compact menu maps to MenuButton.",
  ),
  mapping(
    "breadcrumbs",
    "nav",
    `<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    <li><a href="/forms" aria-current="page">Forms</a></li>
  </ol>
</nav>`,
    `<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    <li><a href="/forms" aria-current="page">Forms</a></li>
  </ol>
</nav>`,
    "accessible-components has no Breadcrumbs export. Use a named navigation landmark.",
  ),
  mapping(
    "pagination",
    "nav",
    `<nav aria-label="Pagination">
  <a href="?page=1">Previous</a>
  <a href="?page=2" aria-current="page">2</a>
  <a href="?page=3">Next</a>
</nav>`,
    `<nav aria-label="Pagination">
  <a href="?page=1">Previous</a>
  <a href="?page=2" aria-current="page">2</a>
  <a href="?page=3">Next</a>
</nav>`,
    "accessible-components has no Pagination export. Keep 44 px targets and aria-current.",
  ),
  mapping(
    "side-nav",
    "nav",
    `<nav aria-label="Section">
  <h2>Forms</h2>
  <a href="/forms/text-input" aria-current="page">Text input</a>
</nav>`,
    `<nav aria-label="Section">
  <h2>Forms</h2>
  <a href="/forms/text-input" aria-current="page">Text input</a>
</nav>`,
    "accessible-components has no SideNav export. Use a named nav landmark.",
  ),
  mapping(
    "footer",
    "footer",
    `<footer>
  <nav aria-label="Site information">
    <a href="/accessibility">Accessibility statement</a>
  </nav>
</footer>`,
    `<footer>
  <nav aria-label="Site information">
    <a href="/accessibility">Accessibility statement</a>
  </nav>
</footer>`,
    "accessible-components has no Footer export. Use a contentinfo landmark.",
  ),
  mapping(
    "back-link",
    "a",
    `<a href="/previous">Back</a>`,
    `<a href="/previous">Back</a>`,
    "accessible-components has no BackLink export. Use a named link with a 44 px target.",
  ),
  mapping(
    "dialog",
    "Dialog",
    `import { Dialog } from "@practa11y/accessible-components";

<Dialog open={open} onOpenChange={setOpen} title="Delivery window" description="Choose a slot">
  <button type="button">Confirm</button>
</Dialog>`,
    `<div role="dialog" aria-modal="true" aria-labelledby="dialog-title">
  <h2 id="dialog-title">Delivery window</h2>
  <button type="button">Confirm</button>
</div>`,
    "Maps the modal dialog to Dialog.",
  ),
  mapping(
    "combobox",
    "Combobox",
    `import { Combobox } from "@practa11y/accessible-components";

<Combobox
  label="Office location"
  items={[
    { value: "leeds", label: "Leeds" },
    { value: "london", label: "London" },
  ]}
/>`,
    `<label for="office">Office location</label>
<input id="office" role="combobox" aria-expanded="false" aria-controls="office-list" />
<ul id="office-list" role="listbox"></ul>`,
    "Maps the combobox to Combobox.",
  ),
  mapping(
    "tabs",
    "Tabs",
    `import { Tabs } from "@practa11y/accessible-components";

<Tabs
  label="Account"
  tabs={[
    { id: "overview", label: "Overview", content: <p>Overview</p> },
    { id: "history", label: "History", content: <p>History</p> },
  ]}
/>`,
    `<div role="tablist" aria-label="Account">
  <button role="tab" aria-selected="true" aria-controls="panel-overview">Overview</button>
</div>
<div role="tabpanel" id="panel-overview">Overview</div>`,
    "Maps tabs to Tabs.",
  ),
  mapping(
    "tooltip",
    "Tooltip",
    `import { Tooltip } from "@practa11y/accessible-components";

<Tooltip content="The reference is printed on your letter">
  <button type="button">What is this?</button>
</Tooltip>`,
    `<button type="button" aria-describedby="tip">What is this?</button>
<div id="tip" role="tooltip">The reference is printed on your letter</div>`,
    "Maps the tooltip to Tooltip.",
  ),
  mapping(
    "popover",
    "Popover",
    `import { Popover } from "@practa11y/accessible-components";

<Popover label="Filter results" trigger={<button type="button">Filters</button>}>
  <p>Choose a filter</p>
</Popover>`,
    `<button type="button" aria-expanded="false" aria-controls="filters">Filters</button>
<div id="filters" role="dialog" aria-labelledby="filters-title">
  <h2 id="filters-title">Filter results</h2>
</div>`,
    "Maps the non-modal popover to Popover.",
  ),
  mapping(
    "live-announcement",
    "ToastRegion",
    `import { ToastRegion } from "@practa11y/accessible-components";

<ToastRegion />`,
    `<div role="status" aria-live="polite">Changes saved</div>`,
    "Maps toasts and live announcements to ToastRegion and LiveAnnouncer.",
  ),
  mapping(
    "page-notice",
    "LiveAnnouncer",
    `import { LiveAnnouncer } from "@practa11y/accessible-components";

<LiveAnnouncer politeness="polite">Saved</LiveAnnouncer>`,
    `<div role="status">Saved</div>`,
    "In-page notices use a status or alert region. LiveAnnouncer covers spoken updates.",
  ),
  mapping(
    "sortable-table",
    "DataTable",
    `import { DataTable } from "@practa11y/accessible-components";

<DataTable
  caption="Requests"
  columns={[{ id: "name", header: "Name", sortable: true }]}
  rows={[{ id: "1", name: "Alex" }]}
/>`,
    `<table>
  <caption>Requests</caption>
  <thead><tr><th aria-sort="ascending"><button type="button">Name</button></th></tr></thead>
</table>`,
    "Maps the sortable table to DataTable. Keep Move up and Move down for reordering.",
  ),
  mapping(
    "accordion",
    "Accordion",
    `import { Accordion } from "@practa11y/accessible-components";

<Accordion
  items={[{ id: "postage", header: "Postage", content: <p>Delivery times</p> }]}
/>`,
    `<h3><button type="button" aria-expanded="true" aria-controls="postage">Postage</button></h3>
<div id="postage">Delivery times</div>`,
    "Maps the accordion to Accordion.",
  ),
  mapping(
    "disclosure",
    "Disclosure",
    `import { Disclosure } from "@practa11y/accessible-components";

<Disclosure summary="Help with reference">The reference is on your letter.</Disclosure>`,
    `<details>
  <summary>Help with reference</summary>
  <p>The reference is on your letter.</p>
</details>`,
    "Maps the disclosure to Disclosure.",
  ),
  mapping(
    "task-list",
    "ol",
    `<ol>
  <li>
    <a href="/task/contact">Contact details</a>
    <span>Incomplete</span>
  </li>
</ol>`,
    `<ol>
  <li>
    <a href="/task/contact">Contact details</a>
    <span>Incomplete</span>
  </li>
</ol>`,
    "accessible-components has no TaskList export. Keep named links and visible status text.",
  ),
  mapping(
    "summary-list",
    "dl",
    `<dl>
  <div>
    <dt>Name</dt>
    <dd>Alex Morgan</dd>
    <dd><button type="button">Change name</button></dd>
  </div>
</dl>`,
    `<dl>
  <div>
    <dt>Name</dt>
    <dd>Alex Morgan</dd>
    <dd><button type="button">Change name</button></dd>
  </div>
</dl>`,
    "accessible-components has no SummaryList export. Name each Change action after its key.",
  ),
  mapping(
    "exit-safety",
    "Dialog",
    `import { Dialog } from "@practa11y/accessible-components";

<Dialog open={open} onOpenChange={setOpen} title="Leave without saving?" description="Your changes will be lost.">
  <button type="button">Stay on this page</button>
  <button type="button">Leave</button>
</Dialog>`,
    `<div role="alertdialog" aria-modal="true" aria-labelledby="leave-title">
  <h2 id="leave-title">Leave without saving?</h2>
  <button type="button">Stay on this page</button>
</div>`,
    "Safety dialogs map to Dialog, with the safer action first.",
  ),
];

const BY_ID = new Map(CODE_CONNECT_MAPPINGS.map((item) => [item.kitId, item]));

export function getCodeConnectMapping(kitId: string): CodeConnectMapping | undefined {
  return BY_ID.get(kitId as KitComponentId);
}

export function inferKitComponentId(name: string, pluginId?: string): KitComponentId | undefined {
  if (pluginId && getKitItem(pluginId)) {
    return pluginId as KitComponentId;
  }
  const needle = name.trim().toLowerCase();
  const match = KIT_CATALOG.find(
    (item) => needle === item.name.toLowerCase() || needle.includes(item.name.toLowerCase()) || needle.includes(item.id),
  );
  return match?.id;
}

export function mappingCoverage(): { mapped: number; catalog: number; missing: KitComponentId[] } {
  const missing = KIT_CATALOG.map((item) => item.id).filter((id) => !BY_ID.has(id));
  return { mapped: CODE_CONNECT_MAPPINGS.length, catalog: KIT_CATALOG.length, missing };
}
