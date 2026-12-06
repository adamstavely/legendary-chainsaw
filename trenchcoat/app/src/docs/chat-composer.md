---
pattern: none
status: react-twin
related: model-picker, mention-picker, prompt-library, context-tray, memory-panel
---

## Overview

The message box of an AI chat. People type or dictate a message, pick which model answers, attach files and send –
and, around the box, connect their apps, pick a project and request wider access for the agent. Voice input shows
the words as they're heard, in gray behind what's confirmed, with a live audio trace and Discard / Use recording. A
send that returns a promise keeps the message until it goes through, and brings it back with an error if it doesn't.
On request it also hosts the / and @ picker and a tray of what's in context, and a toolbar row under the box:
switch the model, open its settings or the prompt library, connect or disconnect what's on the page – so people
always know whether the model can see it – and a one-line disclaimer. The row folds to icons, then into a “More”
menu, to fit a 320 px side pane. With `skills` set, people start a message with a skill: typing / at the start (or
pressing the / button) lists them, recent ones first, then by source; a pick puts “/translate” at the start of the
message with what to type next greyed after it, and the skill and its arguments ride on the send.

With `tools` set, a “Tools” button in the toolbar row opens switches for what the model may use on this message –
web search, deep research, thinking longer, creating an image. The tools that are on follow the button as chips, each
removed with a press, and their ids ride on the send. With `show-temporary`, a toggle at the end of the row makes the
chat temporary: a quiet line above the box says “Temporary chat · Not saved to history or memory”, the box's edge
turns dashed, and `temporary` rides on the send – keeping it out of history and memory is the app's part.

With `limit` set, sending is held back but nothing is lost: the field stays editable so the draft is kept, Send is
`aria-disabled` with the reason as its description, and a notice above the composer says why. A message limit reads
“You've reached your message limit · resets at 14:00 (in 2 h 10 min)” – the countdown kept fresh – with an optional
action such as Upgrade; a trial that's over says so, with Upgrade as its primary action.

With `queue` set, what people send while the reply is still coming (`busy`) waits instead of being sent: a
“Queued” stack above the box lists the follow-ups in order. Each can be edited in place, moved up or down, removed,
or sent now – which cuts the reply short (`interrupt` rides on the send). When `busy` turns false the first one goes
on its own, unless `auto-send-queued` is off; every change to the stack is a cancelable `tc-queued-change`.

## When to use

- The prompt field at the bottom of an AI chat or assistant.
- When people should choose the model per message, or speak instead of typing.
- When the agent needs app connections, a project or an approval before it can do its best work.
- An assistant docked beside a page, where people choose whether it can see the page – turn on `pageContext` and the
  toolbar, and leave out what the pane doesn't offer with `hide-connect-apps`, `hide-project` and `hide-approval`.
- A compact assistant that talks to one model and takes no files – add `model-switcher="none"` and `hide-attach`, as
  `writing-assistant` does.
- An agent with skills or slash commands – set `skills` (and `searchSkills` when the catalogue lives on a server), so
  people can find one by name or by what it does, without knowing the list by heart.
- When the model can do more on request – search the web, research, think longer, make an image – and people should
  choose per message: set `tools` (`exclusive-tools` when only one mode can run at a time).
- When people should be able to ask something without it being kept – set `show-temporary` and honour `temporary`
  on the send.
- A chat where replies take a while – set `queue` and `busy`, so people can line up follow-ups instead of waiting.
- A plan with a message limit, or a free trial – set `limit` when people can't send right now, so they keep their
  draft and know when they can.

## When not to use

- Choosing a model with speed, quality and cost side by side – use `model-picker`, alone or next to a plain field.
- A full spoken conversation with live captions, rather than dictating one message – use `voice-mode`.
- Editing generation settings as a page of their own, not from the composer – use `model-settings`.
- Commands that act on the app rather than on the message (open a file, switch a page) – use `command-menu`.
- Deciding which tools an agent may use across a workspace, with allow / ask / deny – use `tool-permissions`.
- Showing or editing what the assistant already remembers – use `memory-panel`.
- Steering an agent's run step by step, with notes for the next step – use `agent-steering`.

## Anatomy

1. **Message** `.ui-chat-composer__message` – the text area; grows with the text. Beside it: attach, “Request approval”, the mic
2. **Skills** `.ui-chat-composer__skills` – with `skills` set, the / button that opens the skills list
3. **Send** `.ui-chat-composer__send` – sends; next to the mic, which records instead
4. **Connect apps** `.ui-chat-composer__connect` – on the tray (Clean: the last row); then “Select a project”
5. **Model** `.ui-chat-composer__picker` – with `model-switcher="toolbar"`, model-picker's menu in the toolbar row (otherwise a model button in the card)
6. **Settings and prompts** `.ui-chat-composer__tool` – open model-settings and prompt-library in popovers
7. **Page context** `.ui-chat-composer__page` – connects or disconnects what's on the page; the button beside it shows what's attached
8. **Limit** `.ui-chat-composer__limit` – with `limit` set, the notice above the composer: why sending is held back,
   when it resets, and the action `.ui-chat-composer__limit-action` (Upgrade, Learn more)
9. **Tools** `.ui-chat-composer__tool[data-tool="tools"]` – with `tools` set, opens the menu of tool switches
   `.ui-chat-composer__tool-item`; the tools that are on follow it as chips `.ui-chat-composer__chip`
10. **Temporary chat** `.ui-chat-composer__temp-btn` – with `show-temporary`, the toggle at the end of the row; while
    it's on, the line `.ui-chat-composer__temp` above the composer and a dashed edge on the box
11. **Queue** `.ui-chat-composer__queue` – with `queue` set, the queued follow-ups above the composer: each numbered,
    with move up and down `.ui-chat-composer__q-btn`, edit, “Send now” `.ui-chat-composer__q-now` and remove

Under the row, `disclaimer` adds one quiet line. Once a skill is picked, its token `.ui-chat-composer__token` – a
tint behind “/name” at the start of the message – and its argument hint `.ui-chat-composer__arg` show in the text
area; the list itself is mention-picker's.

Each of “Connect apps”, “Select a project” and “Request approval” can be left out: `hide-connect-apps` offers
“Select a project” straight away, `hide-project` folds the row away once apps are connected, and with both the tray
(Clean: the last row) has no apps row at all.

## Looks

Standard is a white card on a gray tray that holds “Connect apps” / “Select a project” above it; it scales with its
width, and the message shows one line and grows to two. Clean is one white card with hairline shadows and fixed
sizes: the message on top, growing up to four lines, the tools in a row below it, and a quiet last row that connects
apps and then lets you pick a project; its icons are 16 px glyphs with thin lines and solid shapes. In the toolbar
row, Standard tints the connected page context chip in the accent; Clean raises it as a white chip with an accent
eye, and draws the tool icons in a quieter gray with thinner lines. Tool chips follow the page chip: an accent tint
in Standard, a raised white chip with an accent icon in Clean. A temporary chat dashes the card's border in Standard
and draws a dashed hairline around the card in Clean. The skills list is mention-picker's, in the same
look: Standard sets it on a gray tray, Clean is one white popover. The token is the same accent tint in both.

## Keyboard

| Key | What it does |
|---|---|
| Enter | In the message: sends it |
| Shift Enter | In the message: a new line |
| ↓ / ↑ | On the model button: opens the list of models. In the list: the next or previous model |
| Home / End | In the list: the first or last model |
| Enter / Space | On the model button: opens or closes the list, focus in the list. In the list: picks the active model and closes it, focus back on the model button |
| Escape | Closes the list of models; while recording, discards the recording. In a toolbar popover: closes it, focus back on the button that opened it |
| Tab | In the list: closes it and moves on from the model button. The toolbar row is one Tab stop |
| ← / → | In the toolbar row: the previous or next tool, wrapping at the ends |
| Home / End | In the toolbar row: the first or last tool |
| Enter / Space | On a toolbar button: opens its popover (focus moves into it), or toggles the page context |
| ↓ / ↑ | In the “More” or Tools menu: the next or previous entry. Home / End: the first or last |
| Enter / Space | On a tool in the Tools menu: switches it on or off – the menu stays open. On a tool chip: switches it off, focus back on Tools |
| Enter / Space | On the temporary-chat toggle: turns the temporary chat on or off. Escape hides its tooltip |
| / | With `skills` set, at the start of a line: opens the skills list. Before a skill's token: a / takes its place and the list offers to replace it; Escape puts the token back |
| ↓ / ↑, Enter / Tab, Escape | In the skills list: move, pick, close – the message keeps focus (`mention-picker`) |
| Backspace | Right after a skill's token (or the space after it): removes the token whole |
| Delete | Before a skill's token: removes it whole |
| Enter | With `queue` and `busy`: adds the message to the queue instead of sending it |
| Alt ↑ / Alt ↓ | On a queued message's buttons: moves it up or down the queue |
| Enter / Escape | Editing a queued message: saves or cancels |

A key typed inside the token lands after it. With `mentions` set, typing @ (or another trigger) opens the same
picker, which has its own keys (`mention-picker`). The toolbar's model switch, settings and prompt library keep
their own keys inside their popovers (`model-picker`, `model-settings`, `prompt-library`).

## Screen readers

With `queue` set, the stack is an ordered list named “Queued messages, 2”. Its buttons name the message they act on
(“Move up: “Also compare it…””, “Edit: …”, “Send now: …”, “Remove …”); the edit field is “Edit queued message 1”.
Queuing, removing and moving are said in the live region (“Queued: … It's sent when the reply finishes.”, “Moved to
1 of 2”).

With `limit` set, the notice is a group named by its sentence; it's said once in the live region when it appears
(“You've reached your message limit. It resets at 14:00.” – the countdown isn't read, so it can't go stale), and
“You can send messages again.” when it's lifted. Send stays focusable as `aria-disabled`, described by the notice, and
Enter in the message says the reason again instead of doing nothing.

The composer is a section named “Message composer”; the text area is named “Message”. Icon buttons are named for
what they do: “Add attachment”, “Voice input”, “Send message”, “Discard recording” and “Use recording” – which is
described by what was heard so far (“Heard so far: …”). The model button has `aria-haspopup="listbox"` and
`aria-expanded`; the list is a `listbox` named “Select a model” with `aria-activedescendant` and the chosen option
`aria-selected`. A polite live region follows along: “Recording. Press Escape to discard.”, “Recording added to your
message.”, “Sending…”, “Message sent.”, “Claude selected.”, “Connecting apps…”, “Apps connected. Select a
project.”, “Unrestricted access granted.” Failures are alerts: “Your message wasn't sent. Try again.”, “Your apps
couldn't be connected. Try again.”, “Approval wasn't granted. Try again.”

The toolbar row is a `toolbar` named “Message options”. The model switch is model-picker's trigger, named “Model:
Claude”; “Model settings” and “Prompts” have `aria-haspopup="dialog"` and `aria-expanded`, and their popovers are
dialogs named “Model settings” and “Prompts”. The page context chip says its state in its name – “Page context on:
Q3 report, 4 items” or “Page context: Q3 report, off” – and is described by what pressing it does (“The model can see
this page. Press to disconnect it.”); turning it on or off is announced: “Page context on: Q3 report.”, “Page
context off.” The button beside it is “Show what's attached from the page (4)” and opens a dialog named “Attached from
Q3 report”. When the row is folded, the icon buttons keep these names; “More” has `aria-haspopup="menu"` and opens a
`menu` of `menuitem`s. “Tools” has `aria-haspopup="menu"` and opens a `menu` named “Tools” of
`menuitemcheckbox`es (`menuitemradio`s with `exclusive-tools`) with `aria-checked`, each named by its tool and
described by its description; while tools are on, the button is described by them (“On: Web search, Think longer”). A chip is named
“Web search, remove”. Switching is said: “Web search on.”, “Web search off.” The temporary-chat toggle is “Temporary
chat” with `aria-pressed`, described by “Not saved to history or memory”; its tooltip is hidden from screen readers.
Turning it on or off is said, whoever does it: “Temporary chat on. This chat won't be saved to history or memory.”,
“Temporary chat off.” A used prompt is announced (“Summarise added to your message.”). The disclaimer describes the
message field (`aria-describedby`), so it's read with it.

With skills, the text area stays focused and is the combobox: mention-picker gives it `aria-autocomplete="list"`,
`aria-controls` and `aria-activedescendant` on a listbox named “Skills”, and says the count politely (“9 skills”,
“No skills match”, and “… Picking one replaces /translate” when there's one already). The token is text in the
message, so it's read as typed (“/translate French”); while a message starts with a skill, the text area is also
described by “Skill /translate: Translate the answer into another language. Type language.” – the last sentence
until something is typed after it. Picks are said in the live region: “/translate added. Then type language.”,
“/review-pr replaces /translate.”, “/translate removed.” The / button is named “Use a skill”; the mirror that draws
the token's tint is hidden from screen readers.

## Content

- Write the placeholder as an invitation in the product's voice: “Ask anything…”, “Ask anything, or press the mic to
  dictate…”.
- Keep model descriptions to one line about what each is good for: “Thoughtful writing and code”.
- Leave the built-in labels – “Connect apps”, “Request approval” – unless your product calls them something else.
  If your product has no app connections, projects or approvals, hide them rather than leaving buttons that do nothing.
- Give the page context a short title people recognise from the page itself: “Q3 report”, “Acme renewal”, not a URL
  or an id. Pass `count` when the app attaches items, or `tokens` when it sends the page as text.
- Keep the disclaimer to one sentence or two short ones: “AI can make mistakes. Check important info.”
- Name skills with the verb people would type, lower case, hyphens for spaces: “translate”, “review-pr”. Give each a
  one-line description of what it does to the message, and a `source` people recognise: “Built-in”, “Your team”, a
  plugin's name.
- Write `argumentHint` as the thing to type in angle brackets: “<language>”, “<pr number>”. Leave it out when the
  skill takes nothing.
- Name tools for what they do, in two or three words – “Web search”, “Deep research”, “Think longer” – with a
  one-line `description` of the difference it makes. Keep it to a handful; tools the model always uses don't need a
  switch.
- Leave the limit's sentence to the composer, or say what's specific in `message`: “You've used your 40 messages for
  today”. Name the action for what it does – “Upgrade”, “See plans”, “Learn more”.

## Do

- Return a promise from `onSend` so a failed send keeps the message and says so.
- Wire `onDictate` to your speech-to-text and push `onTranscript` and `onLevel` as the words come in.
- Pass `onConnectApps` and `onRequestApproval` – without them (and without `demo`) the composer only simulates them
  and warns once in the console.
- Decide what's sent from `pageContext.connected` in your own send handler – the chip only says what the model can see.
- Put the model switch in the toolbar (`model-switcher="toolbar"`) when you also turn on settings – the two belong
  together.
- Pass `recentSkills` from what the person used last, across sessions; the composer only remembers picks while it's
  on the page.
- Read `skill` and `args` from `onSend`'s details (or tc-send) to run the skill; `message` still has the whole text.
- Give `limit.resetsAt` whenever the limit resets on its own, and clear `limit` the moment people can send again.
- Read `activeTools` and `temporary` from `onSend`'s details, and keep a temporary chat out of history, memory and
  training on your side – the composer only says it.
- Set `busy` while the reply streams and clear it when it ends; with `queue`, read `interrupt` on the send to stop the
  reply a "Send now" cut short.

## Don't

- Don't ship `demo` – it simulates connecting, approval and dictation silently.
- Don't clear the message yourself after `onSend`; the composer clears it when the send goes through.
- Don't remount the composer to put text in it – control `value` (React: `value` with `onValueChange`); typing keeps
  every keystroke and the caret while your state catches up.
- Don't put more than a handful of models in the list – use `model-picker` when people need to compare them.
- Don't send the page when the chip is off, or leave the chip on after the page has changed without updating its
  title and count.
- Don't put a / trigger in `mentions` next to `skills` – skills take the / key.
- Don't hide the / button unless your product teaches the shortcut somewhere else.
- Don't clear or disable the message field when a limit is reached – the draft is people's work; `limit` keeps it.
- Don't offer the temporary toggle unless your app really keeps those chats out of history and memory.
- Don't leave `busy` on once the reply has finished – queued messages wait until it turns false.
- Don't switch tools on behind people's backs – set `activeTools` from what they chose, or from a mode they picked.

## Example

```html
<tc-chat-composer id="composer" placeholder="Ask anything…"></tc-chat-composer>

<script type="module">
  import "@adamstavely/trenchcoat/chat-composer";
  import "@adamstavely/trenchcoat/tokens.css";

  const composer = document.querySelector("#composer");
  composer.onSend = (message, { model }) => fetch("/api/chat", { method: "POST", body: JSON.stringify({ message, model }) });
  composer.onConnectApps = () => fetch("/api/connect", { method: "POST" });
  composer.onRequestApproval = () => fetch("/api/approve", { method: "POST" });
  // This product has no projects: "Connect apps" folds away once it's done
  composer.hideProject = true;
  composer.addEventListener("tc-attach", () => document.querySelector("#file").click());

  // The toolbar row: model, settings, prompts, page context – and the disclaimer under it
  composer.modelSwitcher = "toolbar";
  composer.settings = { temperature: 0.7 };
  composer.prompts = [{ id: "sum", title: "Summarise", body: "Summarise this page in {count} bullets." }];
  composer.pageContext = { title: "Q3 report", connected: true, count: 4 };
  composer.disclaimer = "AI can make mistakes. Check important info.";
  composer.addEventListener("tc-page-context-change", (e) => console.log("page context", e.detail.change));

  // Skills: / at the start of the message; the picked skill and its arguments ride on tc-send
  composer.skills = [
    { id: "translate", name: "translate", description: "Translate the answer", source: "Built-in", argumentHint: "<language>" },
    { id: "brief", name: "exec-brief", description: "A one-page brief in the team's format", source: "Your team" },
  ];
  composer.recentSkills = ["brief"];
  composer.addEventListener("tc-send", (e) => e.detail.skill && console.log("run", e.detail.skill.id, "with", e.detail.args));

  // Out of messages until 14:00: the draft stays, Send waits, the notice says when
  composer.limit = { kind: "limit", resetsAt: new Date().setHours(14, 0, 0, 0), action: "Upgrade" };
  composer.addEventListener("tc-limit-action", () => (location.href = "/plans"));

  // Tools and a temporary chat: both ride on tc-send
  composer.tools = [
    { id: "web", label: "Web search", description: "Look things up on the web" },
    { id: "think", label: "Think longer", description: "Plan before answering" },
  ];
  composer.activeTools = ["web"];
  composer.showTemporary = true;
  composer.addEventListener("tc-active-tools-change", (e) => console.log("tools", e.detail.activeTools));
  composer.addEventListener("tc-temporary-change", (e) => console.log("temporary", e.detail.temporary));

  // While a reply streams, what's sent waits in a queue; the first one goes when busy turns false
  composer.queue = true;
  composer.busy = true;
  composer.addEventListener("tc-queued-change", (e) => console.log("queue", e.detail.change, e.detail.queued.length));
  composer.addEventListener("tc-send", (e) => e.detail.interrupt && console.log("cut the reply short"));
</script>
```

```tsx
import { useState } from "react";
import { ChatComposer, defaultModels, type ChatPageContext, type ChatSkill } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const skills: ChatSkill[] = [
  { id: "translate", name: "translate", description: "Translate the answer", source: "Built-in", argumentHint: "<language>" },
  { id: "brief", name: "exec-brief", description: "A one-page brief in the team's format", source: "Your team" },
];

export function Composer({
  send,
  pickFiles,
  trialOver,
  openCheckout,
}: {
  send: (text: string, model: string, withPage: boolean, skill?: string, tools?: string[], temporary?: boolean) => Promise<void>;
  pickFiles: () => void;
  trialOver: boolean;
  openCheckout: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [model, setModel] = useState("claude");
  const [settings, setSettings] = useState<Record<string, number | string>>({ temperature: 0.7 });
  const [page, setPage] = useState<ChatPageContext>({ title: "Q3 report", connected: true, count: 4 });
  const [tools, setTools] = useState<string[]>([]);
  const [temporary, setTemporary] = useState(false);
  return (
    <ChatComposer
      placeholder="Ask anything…"
      value={draft}
      onValueChange={setDraft}
      models={defaultModels}
      model={model}
      onModelChange={(m) => setModel(m.id)}
      modelSwitcher="toolbar"
      settings={settings}
      onSettingsChange={setSettings}
      prompts={[{ id: "sum", title: "Summarise", body: "Summarise this page in {count} bullets." }]}
      onPromptPick={(pick) => console.log("prompt", pick.template.id)}
      pageContext={page}
      onPageContextChange={setPage}
      disclaimer="AI can make mistakes. Check important info."
      skills={skills}
      recentSkills={recent}
      onSkillChange={(skill, reason) => skill && reason === "pick" && setRecent((r) => [skill.id, ...r.filter((id) => id !== skill.id)])}
      tools={[
        { id: "web", label: "Web search", description: "Look things up on the web" },
        { id: "think", label: "Think longer", description: "Plan before answering" },
      ]}
      activeTools={tools}
      onActiveToolsChange={setTools}
      showTemporary
      temporary={temporary}
      onTemporaryChange={setTemporary}
      onSend={(text, { model, skill, args, activeTools, temporary }) => send(skill ? args : text, model, page.connected, skill?.id, activeTools, temporary)}
      onAttach={pickFiles}
      onConnectApps={() => fetch("/api/connect", { method: "POST" })}
      onRequestApproval={() => fetch("/api/approve", { method: "POST" })}
      hideProject
      limit={trialOver ? { kind: "trial" } : null}
      onTrialAction={openCheckout}
    />
  );
}
```
