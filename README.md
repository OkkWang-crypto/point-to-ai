# Point to AI

## AI built the whole page. Why does changing one button take so many prompts?

**Point to what you mean. Tell AI what to change.**

Point to AI is a Chrome extension that turns clicks on a live webpage into precise instructions for your LLM or coding agent. Pick the elements, describe the edits in plain language, then paste the instructions into your AI chat. The relevant page structure and your constraints go with them. Give your model fewer reasons to guess, ask again or rewrite the wrong code.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd)** · [Try V2.0 in your browser](https://okkwang-crypto.github.io/point-to-ai/) · [简体中文](README.zh-CN.md)

[![Illustration of the selected Export orders button. The note asks for a new label and keeps the existing style. Copy instructions sends the assembled text to your clipboard.](docs/assets/orders-en.svg)](https://okkwang-crypto.github.io/point-to-ai/)

**Spend fewer tokens explaining which element you mean.** Click it and let the extension collect the context.<br>
**Make several requests in one pass.** Select the target for each edit, then copy the whole list into your AI chat.<br>
**Give AI-generated UI a handmade finish.** Review the page in one click and turn the differences you approve into specific edits.

The source and interactive demo here show V2.0. Check the Chrome Web Store listing for the version available to install.

## 01 · Cut the extra turns that cost you tokens

Open the [sample dashboard](https://okkwang-crypto.github.io/point-to-ai/) and look for **To ship**. It appears on a summary card and in the order table. The store, products and orders are fictional.

Say you want the card to read **Awaiting shipment**. You could type “Change To ship to Awaiting shipment.” If the agent changes both labels, your next few messages might look familiar.

> “Keep the status in the order list.”<br>
> “Leave the number and the card title alone.”<br>
> “Can you undo the change to the filter logic?”

You came to change a label. Now you're explaining the layout and walking back a patch.

**Try pointing first.** Open **Changes**, click the summary card and write this.

> Change “To ship” to “Awaiting shipment” on this card only. Keep the count, the calculation behind it and the order list below unchanged.

You don't need the name of the component or a CSS selector. **The words “this card” now travel with the element you picked.**

### What does the model get from a single click?

Look at the three buttons in the illustration above. Select the middle one and type “Rename this button ‘Export.’ Keep its style.”

| What the agent needs | What the copied instructions include |
| --- | --- |
| Which control? | A button in the top-right action group |
| Which of the three? | Second of three, between **Import orders** and **New order** |
| How can I find it? | A target identifier, a selector and a local HTML fragment containing the button and its surrounding structure |
| What should change? | Your original request, including the instruction to preserve its styling |

<details>
<summary>See how V2.0 represents “the middle button”</summary>

An abridged example with the demo text translated into English. Runtime IDs, the selector and the HTML fragment are omitted for readability.

```json
{
  "scope": "single",
  "target": { "tag": "button" },
  "request": "Rename this button ‘Export.’ Keep its style.",
  "contextPositions": [
    {
      "at": 2,
      "of": 3,
      "container": "Top-right actions",
      "before": "Import orders",
      "after": "New order"
    }
  ]
}
```

Here, `before` and `after` describe neighboring elements. Available context varies by page. A runtime identifier may exist only in the browser. Your agent still needs to find the corresponding component in the project.

</details>

**Why point when I can send a screenshot?** A screenshot is great for showing how something should look. Selecting the element tells the agent where that reference belongs. If a page has a dozen similar buttons, you can pair the reference and the request with the exact one you mean.

### How can a longer first message save tokens?

Count what the model reads and writes **from the first request to the accepted change**. A correction can mean another pass through the code and another patch. Avoid that detour and you can save the tokens it would have cost. Collecting several changes also lets you explain the page once.

For a unique label and a trivial edit, a short prompt can be cheaper. The bigger opportunity is a page full of repeated controls, nested components and exceptions that matter. Local design review uses no model tokens. The external agent still spends tokens reading instructions and editing code. [How to measure the difference](docs/tests.md)

## 02 · Tell AI what to change on one element, a group or the whole page

You notice a long button label. Two cards could double as filters. Then you realize exports must respect those filters across pages.

**Stay on the page while you think.** Add a note wherever you spot an issue. Point to AI assembles the saved requests under **Generated instructions**. Review them together before you switch back to your coding agent.

### One dashboard, three scopes, one prompt

| What you select | What you ask the agent to do |
| --- | --- |
| **One element** · Click **Export orders** | Rename this button “Export.” Keep the icon, styling and export behavior. |
| **A group** · Click **To ship**, then Shift-click the **In transit** card while the note is open | Clicking either card should filter the order list to that status. Click it again to clear the filter. Leave the other cards alone. |
| **The page** · Choose **Add page note** | Apply filters without reloading the page. Preserve the date range and sort order. |

Choose **Copy instructions** once. One note can apply to multiple elements, and multiple notes can coexist in the same request. The model gets a separate scope for each edit.

### Four ways to prompt an AI coding agent from the page

#### Product managers · Put a rule on the action that triggers it

Select **Export orders** and describe the exception.

> Export all matching orders across pages. Disable export when the current filter returns no orders.

Exporting a page, a filtered set and the entire store are three different requests. Define the scope and the empty state together.

#### Designers · Change one detail inside a component

Double-click a supported component to reach its inner elements. Select the icon or label. If you have a reference image, attach it to that note.

> Set the space between this plus icon and the label to 8px. Keep the icon at 20px and preserve the button height. Use the reference for spacing only. Keep the current theme colors.

When a note includes images, copying the instructions also saves a separate image archive. Attach the relevant images to a model that can read them.

#### Developers · Keep a local change local

Select **Filter** in the order list and call out the risk of editing a shared component.

> Show the active filter count on this button. Hide the count when all filters are cleared. Check whether the button is shared and keep the count off other instances.

You can set the boundary of the change while looking at the running app, before you know which source file owns it.

#### Testers · Turn a reproduction into a fix request

Select the control that triggers the bug. Here’s a hypothetical example for a paginated list.

> On page 3, changing the filter gives me an empty list. Going back to page 1 reveals results. Check the page reset logic, preserve the sort order and add a regression test.

The agent has a target, a sequence to reproduce, an observed result and a way to verify the fix.

### A reusable prompt for your next edit

> Change the selected ___ to ___. Apply this only when ___. Preserve ___. Verify by ___.

Point to AI adds the page context. You supply the judgment about what “done” means.

## 03 · Give AI-generated UI the finish of a hand-tuned page

Sometimes you can't point to the problem yet.

Every button works. Each card looks reasonable on its own. Put them together and the page feels unfinished. Three corner radii compete in one row, spacing drifts from section to section and a few labels float above the others.

Ask an agent to “make it look more polished” and you might get a new palette and a softer shadow. The alignment problem can survive the redesign.

**Try this. Seven buttons are all 38px tall. Which two labels sit too high?**

[![Two labels sit 4px too high in a row of seven equal-height buttons. Illustration based on a V2.0 test.](docs/assets/four-pixels.gif)](https://okkwang-crypto.github.io/point-to-ai/4px.html#en)

[Play all 10 UI challenges](https://okkwang-crypto.github.io/point-to-ai/4px.html#en) · [Run design review on a sample page](https://okkwang-crypto.github.io/point-to-ai/)

In this V2.0 test, Point to AI grouped buttons four and five under one finding. Each had 4px of padding above the label and 12px below it.

Setting both sides to 8px moved the labels down exactly 4px. **The buttons stayed 38px tall. The other five never entered the change list.** [Inspect the four exported CSS operations](docs/evidence/extension-excerpt.json)

### Turn “something feels off” into edits the model can implement

1. **Review.** Open **Design review** for a page-level check, or drag around related components and choose **Review now**. Compare sizes, spacing, corner radii, type and alignment.
2. **Preview.** Inspect the affected elements together. Choose **Use suggestions** to select eligible edits in a batch, or try individual values. Undo a preview and keep deliberate differences.
3. **Approve.** Choose **Add to changes**. The confirmed edits include the target, property, original value and desired value. Copy them alongside your written requests. Unconfirmed previews stay out.

**Try it on the [demo store](https://okkwang-crypto.github.io/point-to-ai/).** Open **Design review**, inspect the entire page and switch the 38px button height to 40px. The three top actions and the Filter button change together. Switch back to the original value to compare.

In the [recorded workflow test](docs/evidence/journey-excerpt.json), a design adjustment and a written page note survived a reload. The copied instructions contained both.

**What if two edits disagree?** If confirmed style operations conflict, Point to AI asks you to settle the value before generating instructions. For shared styles, the instructions also tell the agent to check other instances before changing the rule.

That's the workflow I wanted when building Point to AI. When I can see the problem, I point to it. When I can only feel that something is off, I measure it. Either way, I can give the agent a concrete change to make.

## Try it with one button

1. Open the [V2.0 demo](https://okkwang-crypto.github.io/point-to-ai/), switch the preview to English if needed, finish or skip the tour and open **Changes**.
2. Select **Export orders** in the top right and choose **Add note**. Write “Rename this to Export. Keep the style.” Save the note.
3. Expand the generated instructions. Look for **Import orders** and **New order**. You didn't type either of those clues.
4. For your own project, [install from the Chrome Web Store](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd), open a regular page and enable Point to AI from the Extensions menu.

**Try pasting this line above your first set of instructions.**

> Match each request to a component in this project. Make only the requested changes. Check other instances before touching shared styles. If a target is ambiguous, ask me first. Explain how to verify each change.

<details>
<summary>Source access, model calls and page data</summary>

- Point to AI collects your requests, previews styles and builds instructions in the browser. You choose what to paste into which model. To change the source, use a coding agent with access to your project.
- Inspect page fragments, URLs, form content and images before sharing them. You can also keep a Markdown export or an annotated HTML copy for your records. An exported page can request resources from its original site.
- Protected browser and store pages are unavailable. A very large page may receive partial coverage. Select a smaller area for a closer check. [Permissions and limits](docs/privacy.md)

</details>

## Build and verify

Use Python 3.10+ and Node.js 24. Building uses the Python standard library. The browser test suite also needs Chrome and Playwright Core.

```sh
python3 src/v2/build.py
python3 src/v2/verify.py
node evals/check-standalone.mjs Point-to-AI-V2.0.html
```

To check the local build, open `Point-to-AI-V2.0.html` in your browser. [Test evidence and reproduction steps](docs/tests.md) · [Engineering notes in Chinese](src/v2/README.md) · [Licensing notes](NOTICE.md)

If this saved you a round of “I meant the other one,” consider starring the repo. If your agent still picked the wrong element, [share an anonymized example](https://github.com/OkkWang-crypto/point-to-ai/issues/new/choose).
