# What V2.0 has been tested on

These are excerpts from the recorded local V2.0 release run on macOS with Chrome 159.0.8154.108. They measure review and export behavior on defined inputs. They do not measure the success rate of a coding agent, time saved, token savings, or accuracy on arbitrary sites.

| Test | Recorded observation | Evidence |
| --- | --- | --- |
| Seven-button case, full-page review | One group, two buttons, four operations. The test checks both target IDs, the wrapper padding and horizontal padding on the fifth button. | [Output](evidence/extension-excerpt.json) · [Assertions](../evals/v2/hierarchy.mjs) · [Build IDs](evidence/hierarchy.status.json) |
| Local review rules | 232 of 232 labeled cases passed. The set contains 178 custom examples and 18 each for Bootstrap, Bulma and Element Plus. | [Counts](evidence/rules-excerpt.json) · [Test](../evals/v2/rules.mjs) · [Build IDs](evidence/rules.status.json) |
| Sample review journey | Drag selection, preview, save, reload, clipboard, Markdown and navigation in the exported HTML were exercised on a sample page. | [Report](evidence/journey-excerpt.json) · [Test](../evals/v2/journey.mjs) · [Build IDs](evidence/journey.status.json) |

The button case is named `multi`. Each button uses a 20px line and two 1px borders. Both 8 + 8 and 4 + 12 give a 38px box. Moving 4px of padding from below the text to above it shifts the label down 4px. The [interactive illustration](4px.html) uses short English labels and horizontal layout. The actual regression fixture has Chinese labels in a vertical grid. The [hosted demo](index.html) uses the V2.0 review tools on a fictional homeware store. The [challenge](4px.html#en) starts with this button example and includes nine additional interactive exercises. Only the first exercise illustrates the recorded button regression.

## What “one click” and “zero model tokens” cover

- With the extension active on an eligible page, open Design review for page-level checks. Selecting **Use suggestions** stages eligible changes in the current scope. Adding them to **Changes** is a separate action. See the [batch selection test](../evals/v2/languages.mjs) and [confirmation test](../evals/v2/tour.mjs).
- The local review rules do not call a model. Copying feedback into an external coding agent starts a separate workflow with its own token usage. A longer initial instruction can outweigh the cost of a short follow-up.
- To evaluate the end-to-end effect, compare text alone, screenshot plus text, and Point to AI on the same tasks. Hold the model, tools, budget and starting code constant. Record total input and output tokens across all turns, including failed attempts. Report first-pass success, unintended changes, total turns and cost per completed task alongside any savings. No measured savings are asserted here.

## Reproduce from the repository root

Use Python 3.10+, Node.js 24, npm and a local installation of Chrome. Test runs use a temporary browser profile. The rules suite may download versioned, checksum-verified test fixtures. The journey test exercises clipboard and download behavior.

```sh
npm install
npm run build
npm run check
node evals/v2/run.mjs hierarchy rules journey
```

Run `npm test` for the full suite. Inspect `evals/v2/results/` after the run. The hosted `docs/index.html` has its own retail page, layout and translations. Preserve those when updating the embedded review tools. Avoid overwriting it with the standalone test fixture. Keep the verified `Point-to-AI-V092.html` build input unchanged.
