# Point to AI

## Stop spending tokens on “I meant the other button.”

Point to AI is a Chrome extension for giving feedback directly on a webpage. Point to what needs changing, send your coding agent one set of instructions, or share an annotated page with a teammate. Before you ship, run a one-click design review.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd)** · [Try the V2.0 demo](https://okkwang-crypto.github.io/point-to-ai/) · [简体中文](README.zh-CN.md)

This repository and demo show V2.0. The version available in the Chrome Web Store may differ.

## 01 · Save tokens by cutting out follow-up prompts

Three buttons sit side by side. You want a shorter label on the middle one. How much of your prompt goes into describing where it is?

**Click the button and leave a note.**

> Rename this button “Schedule.” Keep its styling and behavior. Leave the other two alone.

[![The Scheduled tasks button is selected between Create scene and Manage scenes. Its note appears in Changes beside the Copy instructions button.](docs/assets/annotation-en.png)](https://okkwang-crypto.github.io/point-to-ai/)

Pick the next element and add another note. When you're ready, open **Changes → Copy instructions** and paste the whole list into your coding agent. Each element note includes context to locate its target. Confirmed style changes also include the property, current value and desired value.

**Where do the savings come from?** If the agent finds the right element and understands the scope on the first try, you can skip clarifications and rewrites. Local design review uses no model tokens. Your agent still uses tokens to read and edit code. Total savings depend on the task. [How to measure them](docs/tests.md)

## 02 · Leave feedback where your teammate can find it

Select a control and choose **Add note**. For a rule that applies across the page, use **Add page note**. Here’s how a team might review the same task list.

| Who | Where to leave the note | Example feedback |
| --- | --- | --- |
| Product manager | Select **Delete selected** | Disable this button until at least one task is selected. Show the number of tasks in the confirmation dialog. |
| Designer | Select the first status badge and attach a reference | Set the gap between the icon and text to 4px. Keep the row height and other badges unchanged. |
| QA engineer | Select the page controls and attach a screenshot | On page 3, switching to **Completed** shows an empty list. Page 1 has results. Reset to page 1 when the filter changes. |
| Content editor | Add a page note | Change every “Run now” on this page to “Run once.” Keep “Run frequency” in the scheduling form. |

**For a teammate** · Export an annotated HTML copy. They can open it and click a note to locate the control. For an issue tracker, export the list as Markdown.

**For a coding agent** · Copy your notes and approved design changes together. Your agent edits the source. Check the result against the original notes. [See the copy, export and navigation test](docs/evidence/journey-excerpt.json)

## 03 · Catch the small inconsistencies that make AI-generated UI feel unfinished

Three corner radii in a single row of cards. Two labels that look off even though the buttons line up. Open **Design review** to check the page in one click, or select a smaller area. Review related differences in spacing, typography, corners and alignment together.

**Seven buttons. Same height. Which two labels sit too high?**

[![All seven buttons are 38px tall. Two labels sit 4px too high. Animation based on a V2.0 test.](docs/assets/four-pixels.gif)](https://okkwang-crypto.github.io/point-to-ai/4px.html#en)

[Try the 4px challenge](https://okkwang-crypto.github.io/point-to-ai/4px.html#en) · [Review a sample dashboard](https://okkwang-crypto.github.io/point-to-ai/)

In the test, buttons four and five had 4px of top padding and 12px of bottom padding. Setting both to 8px centered the labels. The buttons stayed 38px tall. The other five were absent from the change list. [See the recorded output](docs/evidence/extension-excerpt.json)

Choose **Use suggestions** to select eligible changes in a batch. Preview them, keep intentional differences and choose **Add to changes**. You decide which details should match without measuring every component by hand.

<details>
<summary>See the design review panel</summary>

<img src="docs/assets/audit-en.png" alt="Design review showing grouped minimum height and spacing suggestions" width="360">

</details>

## Try it on your page

Install Point to AI from the [Chrome Web Store](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd) on desktop. Open a regular webpage and enable **Extensions → Point to AI** for that tab. Click an element, save a note and choose **Changes → Copy instructions**.

You can also try the [V2.0 demo](https://okkwang-crypto.github.io/point-to-ai/) without installing anything or setting up an API key.

## What leaves the browser?

Review rules run locally. Point to AI does not automatically send the review to an AI service. You choose what to copy or export. Check URLs, text, forms and attachments before sharing. An exported page can reference external resources. [Permissions and limits](docs/privacy.md)

## Build and verify

Use Python 3.10+ and Node.js 24. Building uses the Python standard library. The browser test suite also needs Chrome and Playwright Core.

```sh
python3 src/v2/build.py
python3 src/v2/verify.py
node evals/check-standalone.mjs Point-to-AI-V2.0.html
```

To check the local build, open `Point-to-AI-V2.0.html` in your browser. [Test evidence and reproduction steps](docs/tests.md) · [Engineering notes in Chinese](src/v2/README.md) · [Licensing notes](NOTICE.md)

[Share an anonymized example](https://github.com/OkkWang-crypto/point-to-ai/issues/new/choose) · If Point to AI saved you a round of explanations, consider starring the repo.
