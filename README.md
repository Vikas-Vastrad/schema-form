# FormForge

Angular 20 standalone frontend with Material buttons, CDK drag and drop, Bootstrap, Signals and Reactive Forms. All data stays in one browser profile and origin.

## Windows quick start

1. Install Node.js 24 LTS with npm. Reopen VS Code after installation.
2. Extract the ZIP. Open the form-forge folder containing package.json in VS Code.
3. In Terminal → New Terminal run each command below.

```powershell
node -v
npm.cmd -v
npm.cmd ci
npm.cmd start
```

Open http://localhost:4200 in your browser. Stop with Ctrl+C. For later sessions run npm.cmd start. No global CLI, API keys or database required. If port 4200 is occupied use npm.cmd start -- --port 4300. Each port has separate browser storage.

## First walkthrough

- Open Job application. Select Company name on the canvas to inspect the condition. In Preview choose Employed, leave Company name blank and test the form. Switch to Fresher to hide the requirement.
- Return to the editor and publish locally. Submit fictional answers and open My forms → responses. Preview submissions are discarded.
- To build your own form click Create form, rename it, then drag or click a field. Drag handles reorder fields. Click a field to edit it. Conditions reference preceding dropdowns or radio groups. Editing returns a published form to draft.
- JSON downloads the schema. Import JSON creates a draft copy. Response downloads contain answers only. Export before clearing site data.

## Checks and production

```powershell
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test
```

Tests launch their own dev server when needed. The production site is in dist/form-forge/browser. Serve it over HTTP or HTTPS. Hash routing supports static hosts. Use localhost or HTTPS for randomUUID.

## Code tour

- src/main.ts registers lazy routes.
- src/app/store.ts defines field types, schema checks, sample data and local persistence.
- src/app/home.ts manages forms, imports and response downloads.
- src/app/builder.ts manages edits, drag events, history and delayed saves.
- src/app/renderer.ts builds controls and updates dependent fields in schema order.
- tests/form.spec.ts covers core flows.

## Scope

Single-user prototype. Use one tab at a time and fictional data. No login, server, cross-browser links, multi-user access or version history. File controls save filenames only. Password fields are for UI demonstration and excluded from responses. Local publishing opens the fill view in this browser. Import supports FormForge exports up to 300 fields and 500 KB. Clearing browser storage removes drafts and responses. For real submissions add an authenticated backend, server validation and appropriate storage.
