# Browser permissions and review limits

Point to AI runs its review rules in your browser. It reads rendered page structure, visible text, styling, positions and page context on tabs where you enable it. Preferences, notes and attachments may persist locally. Feedback from the same project may be visible on more than one page.

| Manifest entry | Purpose |
| --- | --- |
| `activeTab`, `scripting` | Activate the review interface in the selected tab. |
| `storage`, `unlimitedStorage` | Persist preferences, review notes and attachments. |
| `clipboardWrite` | Copy instructions when requested. |
| `file:///*` | Allow inspection of local files if you enable file URL access in extension details. |

[See the source manifest](../src/v2/bridge/manifest.json). Internal Chrome pages, store pages, some embedded frames and non-DOM surfaces may be inaccessible. On very large pages, review can be partial. Select a smaller region to inspect it separately.

## Before you share

Check the instructions and page copy for private URLs, text, form fields and attachments. An HTML export can load resources from the original site. Use a sample page for public issue reports. Delete notes or clear the current project in the extension when you are done.

A difference can be a legitimate component variant. Check the actual page and the coding agent’s changes before accepting a fix. A rendered element selector may have no direct equivalent in the source tree.
