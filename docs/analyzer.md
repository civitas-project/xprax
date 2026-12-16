# Confirmation analyzer

Run `bun test tests/analyzer.test.ts` with Playwright Chromium installed. `analyze` consumes one dialog sample with unique control IDs and a connected trigger. Findings follow registry order:

- `name`: Playwright found no dialog with a nonblank accessible name.
- `contain`: an active element after Tab or Shift+Tab fell outside the supplied control IDs.
- `return`: active element after Escape differed from the trigger.
- `theme`: `resolve` rejected the token artifact, including invalid aliases.
- `confirm`: the artifact lacks a registered rule reference or a nonblank evidence pointer.

The named modal cycles focus explicitly. The unnamed nonmodal fixture leaks focus and redirects it after close. No false positives or negatives observed on these seeds. Incomplete control lists can cause false alarms; sparse traces can miss escapes. Evidence contents, removed triggers, focus visibility, submission policy and other browsers remain unchecked here. Findings report observations, not causes. Empty output grants no empirical pass or UX claim. No fixes run automatically.
