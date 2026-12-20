# Point to AI

## Less prompting. More polish.

Give AI-generated UI a handcrafted finish. Review a page in one click, group similar fixes, and copy one precise change list to your coding agent. Spend less time explaining which button you meant.

**Local design review uses zero model tokens.**

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd)** · [Try the V2.0 demo](https://okkwang-crypto.github.io/point-to-ai/) · [Spot the 4px bug](https://okkwang-crypto.github.io/point-to-ai/4px.html#en) · [简体中文](README.zh-CN.md)

This repository and demo show V2.0. The version available in the Chrome Web Store may differ.

[![Seven buttons are 38px tall. Two labels sit 4px too high. See the padding change from 4/12 to 8/8. Illustration based on the V2.0 test.](docs/assets/four-pixels.gif)](https://okkwang-crypto.github.io/point-to-ai/4px.html#en)

## What makes an AI-built page feel unfinished?

A row of cards with three corner radii. Buttons that line up perfectly until you look at the labels. A 14px gap where the rest of the page uses 16px.

**Review the page in one click.** Point to AI groups related differences. Choose **Use suggestions** to select eligible fixes together, or preview an individual value. Keep intentional variations. Add the edits you want to **Changes**.

**Spend fewer prompts explaining the same edit.** The instructions pair the target with the CSS property, current value, and desired value for each confirmed style change. Add a note about what should stay untouched, then copy the list into your coding agent.

### Seven buttons. One finding.

In our test, seven buttons had the same height. Two labels sat 4px too high. Changing the button height would have fixed the wrong thing.

Point to AI grouped the two buttons under **vertical padding**. We previewed 8px on both sides and added the finding to Changes. The export contained four CSS edits.

| Target | Top padding | Bottom padding |
| --- | --- | --- |
| `#cta3` | 4px → 8px | 12px → 8px |
| `#cta4` | 4px → 8px | 12px → 8px |

The other five buttons were absent from the edit list. [See the recorded output](docs/evidence/extension-excerpt.json) · [Read the test](evals/v2/hierarchy.mjs)

The animation illustrates that case. The [live demo](https://okkwang-crypto.github.io/point-to-ai/) runs the actual tool on a sample dashboard, with no install, account or API key.

**One handoff, in plain English** · A summary of the case above

> For `#cta3` and `#cta4` only, change the top padding from 4px to 8px and the bottom padding from 12px to 8px. Keep both buttons 38px tall. Leave the other five alone.

A precise handoff can save tokens when it prevents clarification and regeneration. Your agent still uses tokens to read and implement the changes. For a simple edit, a short prompt can cost less.

## Try it on your page

1. Open [Point to AI in the Chrome Web Store](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd) on desktop Chrome and select **Add to Chrome**. Confirm with **Add extension**.
2. Open a regular webpage. Select **Extensions → Point to AI** and enable it for that tab.
3. Select an element and describe your edit. Copy the instructions for your coding agent.

**Try design review in the [V2.0 demo](https://okkwang-crypto.github.io/point-to-ai/)**. In **Design review**, drag around a group of components. Review the selection, preview a value and choose **Add to changes**. Open **Changes** and click **Copy instructions**.

Paste the result into a coding agent with access to your project. Check its diff. Point to AI previews changes on the page. Your agent handles the source code.

## How to share a review

| When you see… | Try… |
| --- | --- |
| Something feels off across a row of cards | Review the group. Compare size, spacing, radius and type. Preview a suggestion or enter your own value. |
| You know exactly which button needs a new label | Select it, write a note and attach an optional screenshot. |
| Someone else will implement the change | Export Markdown for the task or annotated HTML so they can locate the feedback on a page copy. |

<details>
<summary>See the inspection panel and a pinned note</summary>

<img src="docs/assets/audit-en.png" alt="Design review panel with grouped minimum height and spacing suggestions" width="360">

![Single note pinned to the Scheduled tasks button in the V2.0 standalone preview](docs/assets/annotation-en.png)

</details>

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

**Found a case we missed?** [Share a small, anonymized example](https://github.com/OkkWang-crypto/point-to-ai/issues/new/choose) where two components should match, or where the tool suggested a change you would reject. Star this repo if you want to find it again for your next UI review.
