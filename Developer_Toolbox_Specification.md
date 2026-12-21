# Developer Toolbox: Implementation Specification

> **Audience:** Autonomous coding agent implementing the complete application.
> **Status:** Implementation-ready specification, version 1.0.
> **Language:** UI in English; code and comments in English.

## 1. Mission and non-negotiable constraints

Build a modular collection of developer utilities hosted as a **static GitHub Pages PWA**. After one successful online installation/load, every tool must work **entirely offline**. All user input and files must remain on the device.

**MUST:**
- Use **HTML5, CSS3 and vanilla JavaScript** only. No runtime dependencies, npm packages, UI frameworks, CSS frameworks, third-party libraries, CDNs, external fonts, analytics, network APIs, backend or build step.
- **Do NOT use ES modules** (`type="module"`) - use IIFE pattern for offline compatibility with `file://` protocol and Service Worker caching.
- Publish static files directly to GitHub Pages; support project subpaths such as `/developer-tools/` and a custom domain without hard-coded origin-root asset paths.
- Use one common, versioned Service Worker for offline precaching and safe updates.
- Use no `JSON.parse()` for JSON formatting/extraction and no `DOMParser`/XML parser for XML formatting/extraction. Implement stateful scanners that combine extraction and formatting, without constructing a full AST/DOM.
- Preserve original input and offer formatted output separately. Never silently change payload values or fabricate missing content.
- Keep CSV parsing, searching, filtering, sorting and rendering dependency-free; use a normal `<table>` with pagination.
- Make all features keyboard accessible, responsive and functional without connectivity.

**Allowed:** browser-native Web APIs (File, Blob, Worker, Service Worker, Clipboard with fallback, TextDecoder, localStorage, Intl, Date, etc.). Regex may assist token recognition but must **not** be the primary mechanism for nested JSON/XML structures.

## 2. Scope and navigation

Tools in the initial release:
1. JSON Formatter / Log Extractor
2. XML Formatter / Log Extractor
3. SQL Formatter (best-effort, T-SQL-first)
4. CSV Viewer with search, per-column filters, sorting and CSV export
5. UNIX Timestamp ↔ Date/Time Converter

UI: searchable tool dashboard, grouped navigation (`Formatters`, `Data`, `Converters`), active tool view, light/dark/system theme, copy, clear and input/output controls. Remember theme and last-used tool in `localStorage`; **do not persist pasted content or imported files by default**.

Use an explicit tool registry to drive navigation, categories, labels and tool initialization. Add new tools by registering one module, not by editing navigation logic in multiple places.

## 3. Suggested repository structure

```text
index.html
manifest.webmanifest
sw.js
icons/icon-192.png
icons/icon-512.png
css/main.css
js/app.js
js/router.js
js/tool-registry.js
js/components/editor.js
js/components/table.js
js/tools/json.js
js/tools/xml.js
js/tools/sql.js
js/tools/csv.js
js/tools/timestamp.js
js/workers/csv-worker.js
js/workers/format-worker.js
js/core/scanner-utils.js
js/core/storage.js
tests/index.html
tests/tests.js
README.md
```

This is a suggested layout; equivalent modular structure is acceptable. Do not require Node or a test framework. Tests must run in a browser using a simple built-in test harness. Ensure test assets are also available offline if they are exposed in the application.

## 3.1 Offline-First Architecture

### Script Loading Strategy

**CRITICAL:** All JavaScript files must be loaded **upfront** in `index.html` using regular `<script>` tags (NOT `type="module"`).

**Why:**
1. **CORS with `file://`**: ES modules (`type="module"`) have CORS restrictions when opened via `file://` protocol, preventing local testing
2. **Service Worker caching**: Only files that are explicitly requested will be cached; dynamic loading means tools won't be pre-cached
3. **Offline reliability**: All code must be available before Service Worker activates

**Implementation:**
```html
<!-- Load scripts in order -->
<script src="js/tool-registry.js"></script>
<script src="js/router.js"></script>
<!-- Tool scripts (all loaded upfront for offline support) -->
<script src="js/tools/json.js"></script>
<script src="js/tools/xml.js"></script>
<script src="js/tools/sql.js"></script>
<script src="js/tools/csv.js"></script>
<script src="js/tools/timestamp.js"></script>
<!-- Main app (loads last) -->
<script src="js/app.js"></script>
```

### Module Pattern

Use **IIFE (Immediately Invoked Function Expression)** pattern instead of ES modules:

```javascript
// ❌ WRONG - ES Module (won't work offline)
export const MyTool = (() => { ... })();

// ✅ CORRECT - IIFE pattern (works offline)
const MyTool = (() => {
    // private functions
    function helper() { ... }
    
    // public API
    return {
        process: process,
        validate: validate
    };
})();
```

### Service Worker Precaching

All tool files MUST be listed in `PRECACHE_URLS` in `service-worker.js`:

```javascript
const PRECACHE_URLS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './css/main.css',
    './js/app.js',
    './js/router.js',
    './js/tool-registry.js',
    './js/tools/json.js',      // All tools must be listed
    './js/tools/xml.js',
    './js/tools/sql.js',
    './js/tools/csv.js',
    './js/tools/timestamp.js',
    './icons/icon-192.png',
    './icons/icon-512.png'
];
```

### Tool Component Initialization

Tools should be initialized **on-demand** when navigated to, using a component registry:

```javascript
// In app.js
const TOOL_COMPONENTS = {
    'json-formatter': initJsonFormatter,
    'xml-formatter': initXmlFormatter,
    // ...
};

window.addEventListener('tool-mounted', (e) => {
    const { component } = e.detail;
    const initFn = TOOL_COMPONENTS[component];
    if (initFn) initFn();
});
```

This ensures:
- All code is loaded and cached upfront
- Tools initialize only when needed (performance)
- No dynamic script loading (CORS-safe)
- Full offline support after first load

## 4. Shared formatter UX and behavior

- **One Panel UI**: Single textarea that switches between Input and Output modes. Format button replaces input with formatted output. Undo button (Ctrl+Z) restores original input.
- **Background Processing**: Large files (>100KB) should be processed in a Web Worker to avoid blocking the UI. Show a cancellable loading spinner during processing.
- Modes: `Extract` (return only selected payloads found in arbitrary text), `Format In Place` (format detected JSON/XML payloads **inside the original log**, preserving all other text), `Format` (format the entire input as a best-effort fragment), and `Recover` (tolerant formatting plus diagnostics). Use one underlying scanner per format, not separate implementations for each mode.
- `Extract` is the default. Detect **multiple payloads** in a log and show selectable results with original character offsets without showing parsing errors to the user; do not merge unrelated payloads. `Format In Place` must also support multiple payloads in one log, including multiple payloads on one line.
- Keep original source unchanged. Parsing failures and ambiguity are silent in the UI. Internal diagnostics may carry severity and offsets for optional developer-console debugging, but are never shown in the output or as user-facing warnings.
- Do not execute user-supplied code, HTML, XML entities or SQL. Render input/output as text (`textContent` or textarea `.value`), never `innerHTML` with user content.
- Implement cancellation / stale-result protection for long-running scans; run large work in a dedicated Worker where feasible. Provide a clear busy state and error state.
- Favor linear scans O(n) and output buffering using arrays/chunks and `join('')`, not repeated quadratic string concatenation.
- Set configurable indentation (default 2 spaces; optional 4). Avoid unsolicited semantic normalization (numbers, string escapes, tag case, attributes).

### 4.1 UI Pretty

- Make the UI interesting to Look at. 
- Use Custom SVG Icons for each Menu and the Main actions. 
- Always add a Text to an Button with an Icon, neven Icon alone 
- Add Tooltips where possible
- Use Modern HTML Standarts, do not support older Browsers like (IE11)
- Add A Dark Mode Toggle 
- Use Animation for Navigation, Progresse (Spinner) and Actions.
- Don't forget to add alt Tags for images, and title (Tooltips) for alle Buttons 

### 4.0.1 Format In Place: preserve the complete log (JSON and XML)

**Required mode:** The output must contain the **entire original input**, including every character outside detected JSON/XML fragments. Format only confidently identified payload spans. This mode is available independently in both the JSON and XML tools; each tool formats only its own format.

Implementation contract:
1. Scan the input and produce non-overlapping candidate spans `{ start, end, kind, confidence, diagnostics }` with half-open offsets `[start, end)` in the original string.
2. Resolve nested/overlapping candidates: choose the outermost complete payload for a span; never format the same characters twice. If candidate boundaries are ambiguous, leave that span untouched and report a warning.
3. Assemble output in original order: `input.slice(cursor, start)` + `format(input.slice(start, end))` for each accepted span, then append `input.slice(cursor)` for the remaining suffix. Do not normalize line endings, whitespace, timestamps, prefixes, suffixes or other log content outside replacement spans.
4. Preserve the exact log prefix before a payload. Insert formatter-generated newlines and indentation **only inside the replacement span**. Do not automatically repeat a log prefix on continuation lines or insert blank separator lines.
5. If a fragment is malformed or too uncertain to identify safely, retain the original span verbatim and optionally record an internal diagnostic. No invented braces, tags or deleted text.
6. Do not display parsing-error counts or skipped-fragment warnings; allow copy/download of the **complete transformed log**. Preserve input unchanged in its panel.
7. Keep scanner and replacement assembly near-linear in total input size; no global regex substitutions on nested payloads.

Example input:
```text
12:30:15 INFO Request received
12:30:15 DEBUG Payload: {"id":123,"data":{"name":"Test"}}
12:30:16 INFO Request completed
```

Expected output:
```text
12:30:15 INFO Request received
12:30:15 DEBUG Payload: {
  "id": 123,
  "data": {
    "name": "Test"
  }
}
12:30:16 INFO Request completed
```

For XML, the same behavior applies to XML fragments embedded in the log. When formatting would change meaningful XML text whitespace, preserve that fragment or its sensitive substructure unchanged.

### 4.1 JSON: state-machine extractor and formatter

**Do not use `JSON.parse()` / `JSON.stringify()` in this tool.** A scanner walks input characters, tracking at minimum:
- String state and backslash escape state.
- Stack of object/array delimiters (`{}`, `[]`).
- Context for expected keys/values, colon/comma placement and internal structural diagnostics (not displayed).
- Original offsets and output indentation.

**Extraction:** outside strings, locate plausible `{` or `[` candidates, scan balanced delimiters, and distinguish payloads from unrelated log text. Do not simply take the first brace through the last brace. Continue after a candidate and expose multiple detected payloads. Reject or flag obvious false positives. For malformed or truncated candidates, retain a best-effort fragment internally when possible; do not display a warning. Avoid unbounded rescanning of overlapping candidates; design for near-linear processing of typical logs.

**Formatting:** insert whitespace around structural punctuation only when outside JSON strings; preserve string characters/escapes verbatim. Do not turn braces, brackets, commas or colons inside strings into formatting tokens. Preserve number and literal spellings. Keep empty objects/arrays compact if possible.

**Recovery:** report unmatched/mismatched brackets, unfinished strings, missing closing delimiters and suspect separators. Show best-effort output silently, **without auto-inserting missing braces/quotes or changing values**. Do not show parsing-error labels or validation warnings in the UI.

**Examples:**

Input:
```text
2026-12-18 INFO Payload: {"id":123,"message":"a, { b }","items":[1,2]} completed
```

Expected extracted output:
```json
{
  "id": 123,
  "message": "a, { b }",
  "items": [
    1,
    2
  ]
}
```

Input `{"a":[1,2}` must produce a mismatch/incomplete diagnostic; no invented `]`.

**Boundary:** this is a best-effort structural formatter, **not** a complete JSON validator. Never label its output formally valid solely because brackets balance.

### 4.2 XML: token scanner and conservative formatter

**Do not use `DOMParser`, `XMLSerializer` or an external XML parser in this tool.** Implement a lexical state machine that recognizes:
- Start tags, end tags, self-closing tags and quoted attributes (single/double quotes).
- Text nodes, XML comments (`<!-- -->`), CDATA (`<![CDATA[ ]]>`), processing instructions (`<? ?>`) and declarations/DOCTYPE, including quoted `>` and DOCTYPE internal subsets where supported.
- Element-name stack and mismatched/missing closing-tag diagnostics.
- Multiple independent XML fragments embedded in surrounding log text.

**Crucial whitespace rule:** do not insert whitespace into text-bearing/mixed-content elements where that changes text content. Example `<Text>Hello <b>World</b>!</Text>` must remain semantically unchanged. Respect `xml:space="preserve"`; when in doubt, **prefer unchanged inline content over pretty printing**. Do not decode or rewrite entities, namespaces or attribute values. Do not treat markup-like text inside CDATA/comments as real tags. Do not make unsafe assumptions about unknown DTD/entity declarations.

Use conservative indentation only for element-only structures that can safely be recognized. Formatting may be less pretty in ambiguous cases; preserving data wins over aesthetics. Track unclosed tags/comments/CDATA, mismatched names and ambiguous fragment boundaries internally, without user-visible parsing errors. `Recover` may format a truncated fragment but must not invent closing tags or wrapper roots without an explicit opt-in (out of scope for v1).

**Examples:**
```text
INFO response=<Response><Status>OK</Status><Items><Item id="1"/></Items></Response> done
```

Should extract the `<Response>...</Response>` subtree and indent safe structural elements.

```xml
<Text>Hello <b>World</b>!</Text>
```

Must not acquire extra whitespace within `Text`.

**Boundary:** this is not a validating XML parser. Do not claim full XML 1.0 conformance; ambiguity is handled silently in the UI.

### 4.3 SQL: lightweight best-effort formatter

No SQL library or full SQL parser. Implement a tokenizer respecting:
- Single-quoted strings and escaped single quotes (`''`), double-quoted identifiers/strings where relevant, SQL Server `[bracketed identifiers]` with escaped `]]`.
- Line comments (`--`), block comments (`/* ... */`), nested block comments for T-SQL where supported.
- Parentheses, commas, operators, identifiers, parameters (`@x`), keywords.

Format common T-SQL: `SELECT`, `FROM`, `WHERE`, `JOIN`, `ON`, `GROUP BY`, `ORDER BY`, `HAVING`, `INSERT`, `UPDATE`, `DELETE`, `CASE`, `WHEN`, `ELSE`, `END`, CTE `WITH`, subqueries and `GO` batches. Preserve strings/comments/identifiers verbatim; avoid altering semantics. Provide optional keyword uppercasing (default on) and indentation. On unfamiliar syntax, preserve tokens and emit a best-effort result, never claim full dialect coverage. Do not execute SQL.

### 4.4 Silent parsing policy (mandatory for JSON and XML)

- **Never display parsing errors, warnings, error badges, stack traces, error counts, or diagnostic text in the application UI or formatted output.** The formatter is deliberately best-effort.
- If a candidate cannot be confidently processed, keep its original text unchanged and continue with the rest of the log. A malformed fragment must not prevent other fragments from being formatted.
- Developer diagnostics are optional and may be written to the **browser developer console only** (`console.debug` / `console.warn`) when an explicit developer-debug flag is enabled; default is **off**. Never log raw payloads, sensitive log lines or full file contents.
- Do not confuse parsing failures with operational failures: file-read failures, insufficient memory or inability to save output may still need a short user-facing operational message, without exposing parser internals.
- Apply the silent policy consistently to `Extract`, `Format`, `Recover`, and `Format In Place`; `Recover` must not introduce visible parser diagnostics.

## 5. CSV Viewer

### 5.1 Import and detection

- Accept local `.csv`/`.tsv`/text files through file picker or drag-and-drop, plus pasted CSV text. Never upload data.
- Implement a character-based CSV parser with a state machine supporting quoted fields, doubled quotes (`""`), delimiters inside quotes, embedded CR/LF within quotes, CRLF/LF, empty fields, trailing empty fields and final line without newline. Use RFC 4180 behavior as a baseline while allowing configurable delimiters.
- On import, **scan the first two logical records** (not merely physical lines; a quoted field may span lines) to estimate delimiter and header presence.
- Candidate delimiters: comma, semicolon, tab, pipe. Score candidates by consistent field counts across two records and sensible counts >1. If ambiguous, mark uncertain and request user selection; do not silently guess with high confidence.
- Header heuristic: compare likely text labels in row 1 against types/values in row 2, field uniqueness and consistent column counts. It is probabilistic; expose a confidence/uncertain indicator.
- Controls: delimiter `Auto / , / ; / Tab / | / Custom single character`; header `Auto / First row is header / No header`. Changing either **reparses** the original source and resets/rebuilds derived indexes, filters and display appropriately.
- For missing headers, use `Column 1`, `Column 2`, etc.; disambiguate duplicate or blank header labels without losing underlying data.
- Show clear errors/warnings for inconsistent row widths, unclosed quotes and invalid encodings. Support UTF-8 (including BOM) by default; permit user override where browser decoding supports it. Do not corrupt raw file silently.

### 5.2 Table and interaction

- Render with semantic HTML `<table>`, `<thead>`, `<tbody>`, accessible column labels and buttons. **Do not render all rows at once.** Default page size 100; selectable 25/50/100/250. Provide first/previous/next/last page controls, row count and filtered count.
- Global case-insensitive substring search across all columns, debounced ~200 ms. Per-column filters: contains, starts with, exact match, numeric `=`, `<`, `>`, `<=`, `>=`; AND across active column filters and global search. Offer a clear-all control.
- Column sorting ascending/descending with stable tie behavior and numeric comparison for columns whose values are consistently numeric; otherwise locale-aware text comparison. Empty values sorted consistently. State sort type in UI.
- Parse once; maintain original row data plus filtered/sorted **row indices** rather than cloning rows. Recompute indexes when query changes; render only current page using `DocumentFragment` and `textContent`.
- For large datasets, move parsing/filtering/sorting into a Web Worker; send compact results and use job IDs to ignore stale responses. No UI lockups during typical multi-MB imports.
- Export **filtered/sorted** rows as CSV using selected delimiter and correct quoting; optional export-all. Include header when configured. Export should round-trip embedded delimiters, quotes and newlines.
- Clearly show when a file is too large for available memory; fail gracefully rather than crashing the page. Do not promise arbitrary file sizes.

## 6. UNIX Timestamp Converter

- Two-way conversion: UNIX epoch timestamp ↔ human-readable date/time.
- Input timestamp units: `Auto`, `Seconds`, `Milliseconds`; auto detection must show the chosen unit and allow override (avoid pretending all ambiguous magnitudes can be inferred).
- Show UTC ISO-8601 and local date/time; use browser time zone and display its name/offset. Allow entering a date/time with an explicit UTC/local selector.
- Show current UNIX seconds and milliseconds, copy controls, validation for non-numeric/out-of-range values, negative timestamps and zero.
- Use native `Date` and `Intl`; no dependencies. Be careful about timezone/DST ambiguities.

## 7. PWA, deployment and privacy

- `manifest.webmanifest`: name, short name, icons (192 and 512), display `standalone`, theme/background colors, and relative `start_url`/`scope` compatible with GitHub Pages project paths.
- Register Service Worker with a **relative URL and explicit scope**. Precache all application HTML/CSS/JS/icons/manifest and any worker scripts using a versioned cache. Ensure complete initial precache succeeds before claiming offline readiness.
- Serve application shell and assets cache-first offline; handle updates by installing a new cache, activating atomically, and removing obsolete caches only when safe. Show an `Update available` prompt and reload after user confirmation; do not silently discard unsaved input.
- No external runtime requests. Do not rely on external fonts, scripts, CSS or APIs. Show offline/online status; note that browsers can evict storage and an initial online load is required.
- Include README instructions for enabling GitHub Pages from repository root (or chosen publish folder), verifying HTTPS, installing the PWA and testing offline after reload. Service Workers require secure contexts (HTTPS or localhost); opening `index.html` via `file://` is not a valid PWA test.
- Never transmit, log remotely, or persist user payloads by default. Do not use `eval`, dynamic code execution or `innerHTML` with imported text. Apply reasonable input/file-size safeguards and escape all rendered data by using DOM text APIs.

## 8. Accessibility and usability

- Responsive from 320px width; use a stacked input/output layout on narrow screens.
- Accessible labels, focus indicators, keyboard navigation, status updates (`aria-live`), error messages and adequate contrast in both themes.
- Disable/indicate actions while processing; allow cancellation for long operations. Preserve user input on tool navigation when possible within the current session, but never silently persist it across reloads.
- For large output, avoid expensive live reformatting on every keystroke; format on explicit button click, with optional debounce only for small inputs.

## 9. Tests and acceptance criteria

Build a browser-runnable automated test harness with deterministic assertions and representative fixtures. Tests should cover:

**JSON**
- Nested objects/arrays, empty containers, escaped quotes/backslashes, commas/braces inside strings, unicode text.
- One and multiple JSON payloads surrounded by timestamps/log text.
- `Format In Place`: preserve every non-JSON character exactly, format multiple JSON spans, preserve prefix/suffix and line endings, skip ambiguous spans silently.
- Mismatched delimiters, truncated arrays/objects, unterminated strings, non-JSON braces in logs.
- Confirm output preserves literal payload values and warns rather than inventing missing syntax.

**XML**
- Nested/self-closing elements, quoted `>` in attributes, comments, CDATA, processing instructions, namespaces.
- Log-prefix/suffix extraction and multiple fragments.
- `Format In Place`: preserve every non-XML character exactly, format multiple XML spans, and leave ambiguous/malformed spans untouched without user-facing errors.
- Mixed content and `xml:space="preserve"` unchanged; malformed tags and truncated CDATA diagnosed.
- Ensure XML-like text inside CDATA/comments is never interpreted as markup.

**SQL**
- T-SQL bracketed identifiers, escaped strings, comments, nested subqueries, CTEs, `CASE`, joins, `GO`.
- Token contents and comment/string semantics preserved.

**CSV**
- Comma/semicolon/tab/pipe detection from first two logical records; ambiguous detection surfaced.
- Header/no-header auto and manual override; manual delimiter changes trigger reparse.
- Quoted delimiters, doubled quotes, multiline fields, CRLF/LF, BOM, empty/trailing fields, inconsistent row widths.
- Combined global search, per-column filters, stable sort, pagination, export round-trip.
- Verify DOM row count stays bounded by selected page size.

**Timestamp**
- Epoch zero, pre-epoch values, seconds vs milliseconds, UTC/local, invalid and out-of-range values.

**PWA**
- Online first load → successful cache → disconnect network → hard reload → every tool still works.
- Test GitHub Pages repository subpath, including worker scope and all relative assets.
- Deploy an updated cache version and verify update prompt, correct new assets and no unsaved-input loss.
- Verify no external runtime network requests or third-party dependencies.

**Performance acceptance:** Target responsive UI for a representative 5–20 MB CSV and multi-MB log snippets on a modern desktop browser; use Worker-based jobs and pagination to avoid blocking the main thread. Measure parse, filter, sort and render times in development, but do not hard-code unsupported millisecond guarantees. Handle larger files with clear limits/failure states.

## 10. Implementation sequence and definition of done

1. Create static shell, registry, routing, responsive UI and theme.
2. Add Service Worker, manifest, local icons and reliable offline update behavior.
3. Implement JSON scanner/extractor/formatter and tests.
4. Implement XML scanner/extractor/formatter and tests, prioritizing content preservation.
5. Implement SQL tokenizer/formatter and tests.
6. Implement CSV parser, two-record detection, table, filters/sort/pagination, Worker and export; test edge cases.
7. Implement timestamp converter and tests.
8. Run automated tests, manual accessibility checks, GitHub Pages subpath deployment and actual offline smoke test.
9. Write README documenting features, known limitations, offline setup and how to add a new tool.

**Done means:** every listed tool is implemented; no external libraries or network dependencies; tests pass; offline reload works after initial caching; no data is sent off-device; malformed input produces best-effort output or unchanged text without visible parsing errors or silent mutation; CSV controls and exports work; the UI stays usable for large inputs.

## 11. Agent execution rules

- Implement the working application, not only scaffolding or pseudocode.
- Prefer simple, auditable code over elaborate abstractions.
- Treat all user-supplied text/files as untrusted.
- Do not replace the specified scanners with native JSON/XML parsers or external packages.
- When correctness and pretty formatting conflict, **preserve content silently**; optional diagnostics belong only in the developer console.
- If a feature is ambiguous, choose the safest conservative behavior and document it in README; do not invent parser correctness guarantees.
- Include a concise final implementation report listing completed features, tests executed, deployment instructions and any remaining limitations.
