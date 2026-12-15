# Privacy Policy — Claude Handoff

**Last updated:** 15 December 2026
**Contact:** paubalsoj@gmail.com · https://github.com/Pau-Balsach/claude-handoff

Claude Handoff is an **independent, unofficial** browser extension. It is not affiliated with or endorsed by Anthropic. "Claude" is a trademark of Anthropic.

## In one sentence

Everything the extension does happens **in your browser and on your computer**. It does not send your conversations, files or any other data to us or to third parties: we have no server.

## What the extension does

When you click an export button on the extension's page, it reads the conversation or project you have open in claude.ai, using your existing signed-in session, and builds a ZIP file on your computer so you can continue the work in another conversation or another account. It never acts on its own: it only runs when you ask.

## Data it reads

Only when you click an export button, and only for the conversation or project open in claude.ai:

- The conversation's messages (yours and Claude's), its tool calls and results, and files created during it.
- The conversation's attachments (their extracted text and, when claude.ai allows it, the original file).
- For a project: its instructions, knowledge files and conversations.

These are **read-only (GET) requests** to claude.ai itself, made with your signed-in session just as the page itself does. The extension **does not read or store your password, cookies or access tokens**.

## What it does with that data

- It processes it **in your browser's memory** and builds the ZIP there.
- The ZIP is saved to your downloads folder. **From then on the file is yours**: the extension neither keeps it nor sends it anywhere.
- By default, the exported copy **masks likely secrets** (API keys, tokens, passwords). Detection is heuristic and cannot guarantee finding all of them. **Review the ZIP before sharing it.**

## What the extension stores in your browser

Only counters and diagnostic results (for example, how many times it started, or whether a check passed) and your preference for masking secrets (on or off). **It does not store the content of your conversations or files.**

## Who it shares data with

No one. There is no analytics, telemetry, advertising, own servers or third-party services. The extension's own pages have all network connections blocked.

## Permissions and why

- **Access to `https://claude.ai/*`:** required to read the conversation or project you have open. It requests no other website.
- **`storage`:** to store the counters and diagnostic results described above.

## Your rights and control

You can remove the extension's data by uninstalling it. You manage exported ZIP files yourself: delete them whenever you like. Since we never receive your data, we hold no copies to delete.

## Warnings

- The exported ZIP may contain personal or confidential information present in your conversations. Treat it with the same care as the conversations themselves.
- The extension uses internal claude.ai interfaces that are undocumented and may change. If they do, an export may stop working or be incomplete; the extension says so and never presents a partial export as complete.
- Make sure your use of the extension complies with Anthropic's terms and your organization's policies.

## Changes to this policy

If what the extension does with your data changes, this policy and its date will be updated before the new version is published.
