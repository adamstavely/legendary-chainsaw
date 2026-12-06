<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Approval Card

**Agents** · Also in React

An agent asks before it acts – risk badge, preview with an optional diff or arguments, Approve and Deny with shortcuts, a pausing countdown, and a smooth morph into a resolved row

- **Element:** `<tc-approval-card>`
- **Size:** 30.0 KB gzip · 109.6 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/approval-card";` |
| React / Next.js | `import { ApprovalCard } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/approval-card";` · tags starting with tc- are custom elements |
| Angular | `import { ApprovalCard } from "@adamstavely/trenchcoat/angular/approval-card";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/approval-card";` |

## Example

The live example is in the gallery at `#/approval-card`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

An agent asks before it does something consequential. The card names the action, shows its risk and a preview –
recipients, key-value details, anything that helps someone judge it – and offers Approve and Deny, with ⌘↵ and Esc
as shortcuts. An optional countdown denies the request when time runs out; it pauses while people hover or focus the
card, and Stop turns it off. Once decided, the card folds into a compact row that says what happened and when, so a
run's history stays readable.

For decisions that need more than a glance, four optional properties add the reasoning behind the request: `why`
(“Why you're seeing this” – the rule or threshold that made the agent ask), `consequences` (“If you approve” and “If
you deny”, side by side), `editableDetails` (an “Edit arguments” mode that turns the text details into fields, so
people can fix a recipient or an amount before approving) and `evidence` (chips that open the sources the request
rests on). Left unset, the card looks exactly as it always has.

Two more show exactly what would change: `diff` – a file change as a small unified diff, its path and +/− counts
above the lines – and `args` – the call's arguments as a readable code block with its keys, strings and numbers
coloured. Both sit in the preview and scroll past `--tc-approval-card-code-max`.

`editableArgs` lets people change those arguments before approving. Edit, under the arguments, turns each one into a
field: text, a number, a yes / no box, or a choice when `argsSchema` lists them. Anything else, such as a list or an
object, becomes JSON that's checked as it's typed. A changed argument says "Edited", and a small diff under the block
shows each change, the agent's value removed and the person's added. Approve becomes "Approve with changes", and
`onApprove` and `tc-status-change` carry `args` (as they'll run) and `edited`. Reset puts every argument back.

When the request is for a right rather than one action – push to main, send email, spend money – `scopes` lets people
say how long the yes holds: “Just once”, a while (`duration` minutes) or “Always”, in place of the “Always allow”
checkbox. A high-risk request is never offered “Always”. A timed approval's row says the time left, with a thin bar
that drains until it runs out, and Revoke takes it back early. `agent` says who is asking: their avatar (or initials)
in the header and their name and model before the description.

`allowChanges` adds **Ask for changes**: a note in the buttons' place, and Send makes the status
`"changes-requested"` with the note – for requests that are nearly right and should go back rather than be denied.

`requests` turns the card into the approval requests of one agent run, as a stack. The first pending one is on top –
a card of its own, with everything above: the diff, the arguments (editable with `editable-args`), why, the
consequences, Ask for changes – and up to two more peek out behind it, with “1 of 2”. A line above it says who asked,
what kind of request it is and when, and whether it blocks the run; a line under it the steps it holds back. A strip
says where the run stands in words: “Waiting on you 2 · Decided 1/3 · Paused – 3 steps wait on 2 requests”. A decision
drops the request into the Decided list while the next rises; decided rows fold open to show what was decided, the
note, and the arguments as approved and as asked.

Four more say what approving actually sets off. `blastRadius` counts what it touches, group by group (“1,240 survey
sites · 3 published figures”), names a few of them with “and 1,236 more”, and offers **Adjust scope** – the total
goes on Approve and Deny too (“Approve 1,243”). `reversibility` tags the request **Reversible**, **Partly
reversible** or **Irreversible** beside the risk badge, with a line saying what that means (`reversibility-note`
for your own words). `payment` shows a purchase as a small receipt: the merchant, its lines, the total and the card
charged – only ever masked, “Visa ···· 4242”. `executeIn` gives an undo window: after Approve the row says “Runs in
8s” with **Cancel** and a draining bar, and `tc-execute` fires when the time is up – Cancel puts the request back to
pending, and it never runs.

### When to use

- An agent is about to send, pay, delete or publish, and a person must say yes first.
- Inside a chat or a run's timeline, where the decision belongs next to what led up to it.
- Requests that shouldn't wait forever – set `expires-in` so an unanswered one is denied.
- High-stakes requests where people need the reason, the consequences or the sources – add `why`, `consequences`
  and `evidence`.
- Actions whose arguments a person may correct rather than deny – set `editable-details`.
- A tool call whose JSON arguments a person may fix before it runs (a smaller batch, a dry run first) – set
  `editable-args`, with `argsSchema` for types and choices.
- Changes people should read line by line before saying yes – a file edit as `diff`, a command or migration as `args`.
- An agent asking for a right for a while – pushing to a branch, sending email – set `scopes` and `agent`.
- Requests that are nearly right and should go back with a note – set `allow-changes`.
- An agent run that pauses at several points needing a person, decided one at a time in order – set `requests`.
- Bulk changes, where how many things change matters more than any one of them – set `blastRadius`.
- Anything that can't be undone, or only partly – set `reversibility`.
- An agent buying something – set `payment`, and `executeIn` so a mistaken Approve can still be caught.

### When not to use

- Setting in advance what the agent may do without asking – use [Autonomy Dial](autonomy-dial.md), or [Tool Permissions](tool-permissions.md) per tool.
- Handing a task to a person to do, not just approve – use [Handoff](handoff.md).
- Showing a tool call that has already run – use [Tool Call Card](tool-call-card.md).
- Quick yes/no questions from several agents, not tied to one run – use [Decision Inbox](decision-inbox.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Label** `.ui-ap__label` – where the request comes from, e.g. “Step 4 · gmail.send”
3. **Preview** `.ui-ap__preview` – custom content and the key-value details
4. **Always allow** `.ui-ap__always` – approve this action from now on
5. **Countdown** `.ui-ap__timer` – the time left, and Stop
6. **Buttons** `.ui-ap__actions` – Ask for changes, Edit, Deny and Approve, with their shortcuts
7. **How long** `.ui-ap__scopes` – with `scopes`, in place of “Always allow”: once, a while or always
8. **Note** `.ui-ap__note` – with `allowChanges`, what should change, before Ask for changes is sent
9. **Resolved row** `.ui-ap__resolved` – what was decided and when; a timed approval's time left, Revoke and the drain bar;
10. **Stack** `.ui-ap__stack` – with `requests`: the strip `.ui-ap__stats`, a meta line `.ui-ap__meta`, the top
11. **Reversibility** `.ui-ap__rev` – the tag beside the risk badge: an icon and a word; its line `.ui-ap__rev-note` opens the card
12. **Blast radius** `.ui-ap__blast` – in the preview: the counts `.ui-ap__blast-groups`, Adjust scope `.ui-ap__adjust`,
13. **Payment** `.ui-ap__pay` – in the preview: the merchant, the lines `.ui-ap__pay-lines` with the total, and the card `.ui-ap__pay-card`

## Looks

Standard puts the header on a gray tray, above a white card with the preview and “Always allow”, and the countdown
and buttons on the tray below it. In Standard the preview sits in its own gray box. Clean is one white card with the header as its first row: the preview
as plain rows under a hairline, then “Always allow” and the countdown, with Edit, Deny and Approve at the bottom. `actions="tray"` or `actions="card"` moves the buttons
in either look. The diff and the arguments sit in a white box on Standard's gray preview and on a soft fill in
Clean; `--tc-approval-card-code-max` (220px) is the height they scroll past.

“How long” is a segmented track in Standard, the chosen option raised in white, and separate chips in Clean. With
`requests`, Standard puts the header on the tray above a white card holding the strip, the stack and the decided list;
Clean is one white card with the header as its first row. The top request is an approval card in the same look, with
up to two cards peeking out under it by `--tc-approval-card-peek` (6px).

## Usage

### HTML

```html
<tc-approval-card id="ask" heading="Send campaign email" risk="high" expires-in="45"></tc-approval-card>

<script type="module">
  import "@adamstavely/trenchcoat/approval-card";
  import "@adamstavely/trenchcoat/tokens.css";

  const card = document.querySelector("#ask");
  card.description = "The October product update goes to 2,412 customers.";
  card.details = [
    { label: "Subject", value: "What's new in October" },
    { label: "Scheduled", value: "Today, 14:00" },
  ];
  card.why = "Campaigns to more than 500 contacts need a person.";
  card.consequences = { approve: "The email goes out now and can't be recalled.", deny: "Nothing is sent." };
  card.evidence = [{ label: "Draft v3", detail: "Doc", href: "/drafts/oct" }];
  card.editableDetails = true;
  card.onApprove = ({ always }) => fetch("/api/campaigns/oct/send", { method: "POST", body: JSON.stringify({ always, details: card.details }) });
  card.addEventListener("tc-details-change", (e) => console.log(e.detail.label, e.detail.value));
  card.addEventListener("tc-deny", (e) => console.log(e.detail.reason));
</script>
```

### React / Next.js

```tsx
import { ApprovalCard, type ApprovalRequest } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";
import { useState } from "react";

export function SendCampaign({ send }: { send: (always: boolean) => Promise<void> }) {
  return (
    <ApprovalCard
      title="Send campaign email"
      description="The October product update goes to 2,412 customers."
      risk="high"
      why="Campaigns to more than 500 contacts need a person."
      consequences={{ approve: "The email goes out now and can't be recalled.", deny: "Nothing is sent." }}
      evidence={[{ label: "Draft v3", detail: "Doc", href: "/drafts/oct" }]}
      editableDetails
      details={[
        { label: "Subject", value: "What's new in October" },
        { label: "Scheduled", value: "Today, 14:00", editable: false },
      ]}
      expiresIn={45}
      onApprove={({ always }) => send(always)}
      onDeny={({ reason }) => console.log(reason)}
    />
  );
}

export function MoveEmbargo() {
  return (
    <ApprovalCard
      title="Move the embargo forward a week"
      risk="medium"
      diff={{
        path: "survey-2026/report.config.ts",
        lines: [
          { kind: "context", text: "export const report = {" },
          { kind: "remove", text: '  embargo: "2026-11-20T09:00Z",' },
          { kind: "add", text: '  embargo: "2026-11-13T09:00Z",' },
          { kind: "context", text: "};" },
        ],
      }}
      args={{ branch: "survey-2026", commit: true }}
    />
  );
}

export function PushRequest({ onGrant }: { onGrant: (until?: number) => void }) {
  return (
    <ApprovalCard
      title="Push to main"
      agent={{ name: "Coder", model: "Claude Sonnet" }}
      description="acme/web"
      risk="medium"
      scopes={["once", "timed", "always"]}
      defaultScope="timed"
      duration={60}
      onStatusChange={(status, change) => status === "approved" && onGrant(change?.until)}
      onGrantExpire={() => console.log("Coder may no longer push to main")}
    />
  );
}

export function RunApprovals({ initial, send }: { initial: ApprovalRequest[]; send: (id: string, status: string, note?: string) => void }) {
  const [requests, setRequests] = useState(initial);
  return (
    <ApprovalCard
      title="Approvals"
      description="Publish the 2026 field-survey report"
      requests={requests}
      editableArgs
      onRequestsChange={(next, { request, status, note }) => {
        setRequests(next);
        send(request.id, status, note);
      }}
    />
  );
}

export function ReclassifySites({ run }: { run: () => void }) {
  return (
    <ApprovalCard
      title="Reclassify coastal survey sites"
      risk="high"
      reversibility="irreversible"
      blastRadius={{
        groups: [
          { label: "survey sites", count: 1240 },
          { label: "published figures", count: 3 },
        ],
        sample: ["Harbor Point", "Stillwater Fen", "Kestrel Ridge"],
        noun: "records",
      }}
      allowChanges
      executeIn={8000}
      onExecute={run}
      onRunCancel={({ left }) => console.log(`Cancelled with ${left} ms to go`)}
    />
  );
}

export function OrderSamplers() {
  return (
    <ApprovalCard
      title="Order replacement water samplers"
      risk="medium"
      reversibility="partial"
      reversibilityNote="The order can be cancelled until it ships."
      payment={{
        merchant: "Fieldstone Outfitters",
        currency: "USD",
        items: [
          { label: "Water samplers ×6", amount: 1170 },
          { label: "Shipping", amount: 24 },
        ],
        card: "Visa ···· 4242",
      }}
      executeIn={10000}
    />
  );
}

export function RunMigration({ run }: { run: (args: Record<string, unknown>, edited: boolean) => void }) {
  return (
    <ApprovalCard
      title="Run the station ID migration"
      risk="high"
      args={{ dataset: "field-survey-2026", rows: 48210, dry_run: false }}
      editableArgs
      argsSchema={{ properties: { rows: { type: "integer", title: "Rows" }, dry_run: { type: "boolean", title: "Dry run" } } }}
      onApprove={({ args, edited }) => run(args ?? {}, !!edited)}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/approval-card";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";

defineProps<{ description: TcApprovalCard["description"]; icon: TcApprovalCard["icon"] }>();
const onStatusChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-approval-card :description="description" :icon="icon" @tc-status-change="onStatusChange"></tc-approval-card>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { ApprovalCard } from "@adamstavely/trenchcoat/angular/approval-card";
import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";

@Component({
  selector: "app-approval-card-example",
  imports: [ApprovalCard],
  template: `<tc-approval-card [description]="description()" [icon]="icon()" (tc-status-change)="onStatusChange($event)"></tc-approval-card>`,
})
export class ApprovalCardExample {
  readonly description = input.required<TcApprovalCard["description"]>();
  readonly icon = input.required<TcApprovalCard["icon"]>();
  onStatusChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/approval-card";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";

  let { description, icon }: { description: TcApprovalCard["description"]; icon: TcApprovalCard["icon"] } = $props();
  let el: TcApprovalCard;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-status-change", on);
    return () => el.removeEventListener("tc-status-change", on);
  });
</script>

<tc-approval-card bind:this={el} {description} {icon}></tc-approval-card>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `""` | The action, e.g. "Send campaign email" – the group's name |
| `description` | – | `string \| Element \| undefined` | `undefined` | One line of context below the heading: text, or an element (cloned) |
| `risk` | `risk` | `ApprovalRisk \| undefined` | `undefined` | Tinted badge in the header; leave out to hide it |
| `icon` | – | `Element \| undefined` | `undefined` | Icon element in the header tile (cloned) – defaults to a small shield |
| `agent` | – | `ApprovalAgent \| undefined` | `undefined` | Who asks: their avatar (or initials) in the header tile, their name and model before the description |
| `details` | – | `ApprovalDetail[] \| undefined` | `undefined` | Key-value rows in the preview, e.g. To, Subject, Scheduled |
| `preview` | – | `string \| Element \| undefined` | `undefined` | Anything to show above the details, e.g. a recipient list: text, or an element (cloned) |
| `status` | `status` | `ApprovalStatus` | `"pending"` | The status |
| `onApprove` | – | `((decision: ApprovalDecision) => void \| Promise<unknown>) \| undefined` | `undefined` | Called on Approve with the "Always allow" choice. Return a promise to show a spinner and lock the card until it settles; a rejection keeps it pending and shows `errorLabel`, and Approve can be pressed again to retry |
| `errorLabel` | `error-label` | `string` | `"Couldn't approve. Try again."` | Shown under the buttons when an onApprove promise rejects |
| `editable` | `editable` | `boolean` | `false` | Shows an "Edit" button (it fires tc-edit) |
| `expiresIn` | `expires-in` | `number \| undefined` | `undefined` | Seconds until the request expires and is denied with reason "timeout" |
| `allowStopTimer` | `allow-stop-timer` | `boolean` | `true` | Show a "Stop" button next to the countdown that turns the time limit off (WCAG 2.2.1). Default true |
| `stopTimerLabel` | `stop-timer-label` | `string` | `"Stop"` | Its label – the countdown ("Expires in 42 seconds…") describes it |
| `allowAlways` | `allow-always` | `boolean` | `true` | Show the "Always allow this action" checkbox. Default true |
| `alwaysLabel` | `always-label` | `string` | `"Always allow this action"` | The "Always allow" checkbox's label |
| `scopes` | – | `ApprovalScope[] \| undefined` | `undefined` | How long an approval may hold – "once", "timed" (`duration` minutes), "always" – offered as "How long" in place of "Always allow"; never "always" with risk="high" |
| `scope` | `scope` | `ApprovalScope` | `"once"` | The "How long" choice |
| `duration` | `duration` | `number` | `60` | Minutes a "timed" approval holds |
| `scopesLabel` | `scopes-label` | `string` | `"How long"` | The "How long" group's name |
| `revokeLabel` | `revoke-label` | `string` | `"Revoke"` | The resolved row's button that takes a timed or always approval back |
| `approveLabel` | `approve-label` | `string` | `"Approve"` | The Approve button's label |
| `denyLabel` | `deny-label` | `string` | `"Deny"` | The Deny button's label |
| `editLabel` | `edit-label` | `string` | `"Edit"` | The Edit button's label (shown with `editable`) |
| `allowChanges` | `allow-changes` | `boolean` | `false` | Shows "Ask for changes": a note, then the status "changes-requested" with it |
| `askChangesLabel` | `ask-changes-label` | `string` | `"Ask for changes"` | The "Ask for changes" button's label |
| `noteLabel` | `note-label` | `string` | `"What should change?"` | The note's label |
| `sendLabel` | `send-label` | `string` | `"Send"` | The note's Send button label |
| `cancelLabel` | `cancel-label` | `string` | `"Cancel"` | The note's Cancel button label |
| `shortcuts` | `shortcuts` | `boolean` | `true` | Show ⌘↵ / Esc hints on the buttons (the shortcuts work either way). Default true |
| `label` | – | `string \| Element \| undefined` | `undefined` | Small label on the gray tray above the card, e.g. "Step 4 · gmail.send": text, or an element (cloned) |
| `actions` | `actions` | `"tray" \| "card" \| undefined` | `undefined` | Where the buttons sit: on the gray tray below the card or inside the white card. Default: "tray" in the Standard look, "card" in the Clean look |
| `why` | `why` | `string \| undefined` | `undefined` | "Why you're seeing this": one line on what made the agent ask, e.g. the rule or threshold it met |
| `whyLabel` | `why-label` | `string` | `"Why you're seeing this"` | The heading of the `why` line |
| `consequences` | – | `ApprovalConsequences \| undefined` | `undefined` | What happens if the person approves, and if they deny – one sentence each |
| `ifApproveLabel` | `if-approve-label` | `string` | `"If you approve"` | The heading of the approve consequence |
| `ifDenyLabel` | `if-deny-label` | `string` | `"If you deny"` | The heading of the deny consequence |
| `editableDetails` | `editable-details` | `boolean` | `false` | Shows "Edit arguments", which turns the text details into fields; each change fires tc-details-change |
| `editDetailsLabel` | `edit-details-label` | `string` | `"Edit arguments"` | The "Edit arguments" button's label |
| `doneDetailsLabel` | `done-details-label` | `string` | `"Done"` | The button's label while editing |
| `evidence` | – | `ApprovalEvidence[] \| undefined` | `undefined` | Sources the request rests on, shown as chips |
| `evidenceLabel` | `evidence-label` | `string` | `"Evidence"` | The heading of the evidence chips |
| `diff` | – | `ApprovalDiff \| undefined` | `undefined` | A file change the action would make, shown as a small unified diff: `{ path, lines: [{ kind, text }] }` |
| `diffLabel` | `diff-label` | `string` | `"Changes"` | The heading of the diff |
| `args` | – | `ApprovalArgs \| undefined` | `undefined` | The call's arguments, shown as a readable code block |
| `argsLabel` | `args-label` | `string` | `"Arguments"` | The heading of the arguments |
| `editableArgs` | `editable-args` | `boolean` | `false` | Lets the person change the arguments before approving: Edit beside them turns each one into a field |
| `argsSchema` | – | `ApprovalArgsSchema \| undefined` | `undefined` | The arguments' JSON Schema (its `properties`): types and choices for the fields |
| `editArgsLabel` | `edit-args-label` | `string` | `"Edit"` | The arguments' Edit button label |
| `doneArgsLabel` | `done-args-label` | `string` | `"Done"` | Its label while editing |
| `resetArgsLabel` | `reset-args-label` | `string` | `"Reset"` | The Reset button's label – it puts every argument back |
| `approveEditedLabel` | `approve-edited-label` | `string` | `"Approve with changes"` | The Approve button's label once an argument has changed |
| `changesLabel` | `changes-label` | `string` | `"Your changes"` | The heading of the diff of changed arguments |
| `requests` | – | `ApprovalRequest[] \| undefined` | `undefined` | One agent run's requests: set, the card is their stack – the first pending one on top as a card of its own (`heading` and `description` name the run), the decided ones listed below |
| `stackLabels` | – | `Partial<ApprovalStackLabels>` | `{}` | The stack's words, merged over defaultApprovalStackLabels |
| `now` | `now` | `number \| undefined` | `undefined` | The clock, epoch ms, for the requests' "6m ago" and a timed approval's countdown – unset, request times show the time of day and the card keeps its own |
| `locale` | `locale` | `string \| undefined` | `undefined` | Locale for the requests' time of day, and the counts and amounts |
| `blastRadius` | – | `ApprovalBlastRadius \| undefined` | `undefined` | What approving touches: `{ groups: [{ label, count }], sample?, sampleOf?, noun?, adjustable? }` – the total goes on Approve and Deny |
| `reversibility` | `reversibility` | `ApprovalReversibility \| undefined` | `undefined` | Whether it can be undone: a tag beside the risk badge and a line in the card |
| `reversibilityNote` | `reversibility-note` | `string \| undefined` | `undefined` | The reversibility line's words, in place of the default for the kind |
| `payment` | – | `ApprovalPayment \| undefined` | `undefined` | A purchase the action makes, shown as a receipt: `{ merchant, items: [{ label, amount }], currency, total?, card? }` |
| `executeIn` | `execute-in` | `number \| undefined` | `undefined` | Milliseconds between Approve and the action running: the row shows "Runs in 10s · Cancel", then tc-execute fires |
| `extrasLabels` | – | `Partial<ApprovalExtrasLabels>` | `{}` | The words of the blast radius, reversibility, payment and delayed run, merged over defaultApprovalExtrasLabels |
| `editedArgs` | – | `ApprovalArgs \| undefined` | – | The arguments as they'd be approved now: `args` with the person's changes |
| `argsEdited` | – | `` | – | Some argument differs from `args` |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-status-change` | – | Yes | The card was approved, denied, sent back with a note or expired; detail `{ status }`, plus `{ args, edited }` on approve with `editableArgs`, `{ scope, until }` with `scopes` and `{ note }` for "changes-requested". Cancelable: preventDefault() keeps the status (controlled use) |
| `tc-deny` | – | No | Denied by the user or by the countdown; detail `{ reason: "user" \| "timeout" }` |
| `tc-expire` | – | No | The countdown ran out (tc-deny fires too); detail: null |
| `tc-edit` | – | No | Edit was pressed (shown with `editable`); detail: null |
| `tc-details-change` | – | Yes | An argument was edited in "Edit arguments" mode; detail `{ details, index, label, value }: ApprovalDetailsChange`. Cancelable: preventDefault() keeps the rows (controlled use) |
| `tc-evidence-select` | – | No | An evidence chip without `href` was pressed; detail `{ evidence, index }: ApprovalEvidenceSelect` |
| `tc-scope-change` | – | Yes | A "How long" choice was picked; detail `{ scope }: ApprovalScopeChange`. Cancelable: preventDefault() keeps `scope` |
| `tc-revoke` | – | Yes | Revoke was pressed on a timed or always approval; detail `{ scope }: ApprovalRevoke`. Cancelable: prevented, it stays approved; else the status goes back to "pending" |
| `tc-grant-expire` | – | No | A timed approval ran out, once; detail `{ until }: ApprovalGrantExpire` |
| `tc-scope-adjust` | – | Yes | "Adjust scope" was pressed; detail `{ groups, total }: ApprovalScopeAdjust`. Cancelable: unless prevented, with `allowChanges` the note opens to say how |
| `tc-execute` | – | No | With `executeIn`: the delay after Approve ran out and the action should run, once; detail: null |
| `tc-cancel` | – | Yes | With `executeIn`: Cancel was pressed before it ran; detail `{ left }: ApprovalRunCancel`. Cancelable: unless prevented, the status goes back to "pending" |
| `tc-requests-change` | – | Yes | With `requests`: the top request was decided; detail `{ requests, request, status, note?, args?, edited? }: ApprovalRequestsChange`. Cancelable: preventDefault() keeps `requests` (controlled use) |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-approval-card-primary-kbd-fg` | `light-dark(rgba(255, 255, 255, 0.72), rgba(25, 25, 27, 0.72))` | both |
| `--tc-approval-card-spin` | `800ms` | both |
| `--tc-approval-card-code-max` | `220px` | both |

#### Design tokens it reads (55)

`--tc-border-control`, `--tc-border-control-hover`, `--tc-border-default`, `--tc-card-radius`, `--tc-card-shadow`, `--tc-divider`, `--tc-duration-fast`, `--tc-duration-instant`, `--tc-duration-moderate`, `--tc-duration-slow`, `--tc-duration-slower`, `--tc-duration-slowest`, `--tc-ease-move`, `--tc-ease-standard`, `--tc-fill-default`, `--tc-fill-subtle`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-sans`, `--tc-font-size-md`, `--tc-font-size-sm`, `--tc-hairline`, `--tc-line-height-none`, `--tc-line-height-snug`, `--tc-line-height-tight`, `--tc-pill-font-size-lg`, `--tc-pill-font-weight`, `--tc-pill-h-lg`, `--tc-pill-px-lg`, `--tc-pill-radius`, `--tc-radius-lg`, `--tc-radius-xs`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-3-5`, `--tc-space-4`, `--tc-status-danger-bg`, `--tc-status-danger-fg`, `--tc-status-warning-bg`, `--tc-status-warning-fg`, `--tc-surface-control`, `--tc-surface-inverse`, `--tc-surface-on-tray`, `--tc-surface-raised`, `--tc-surface-tray`, `--tc-text-muted`, `--tc-text-on-inverse`, `--tc-text-primary`, `--tc-tracking-normal`, `--tc-tray-inset`, `--tc-tray-radius`

## Frameworks

*The site shows these one framework at a time, behind tabs; here they're all written out. [Set-up for each framework](../foundations/frameworks.md)*

### Set-up

- **HTML:** Import the module once – it registers the tag – and load `@adamstavely/trenchcoat/tokens.css`. Nothing else to set up.
- **React / Next.js:** The wrappers in `@adamstavely/trenchcoat/react` take React props and callbacks. In Next.js (App Router) they render on the client only: use them from a `"use client"` file.
- **Vue / Nuxt:** Tell the template compiler that `tc-` tags are custom elements: `compilerOptions.isCustomElement` in the Vue plugin, or `vue.compilerOptions` in `nuxt.config.ts`.
- **Angular:** Import the element's directive from its own entry point, `@adamstavely/trenchcoat/angular/<name>` (it loads that element only, so a lazy route keeps it), into the component's `imports` – no `CUSTOM_ELEMENTS_SCHEMA`. The directive registers the tag, and strict templates check every binding and event.
- **Svelte:** Import the module in the component's script. Svelte sets a property when the element has one, so lists and objects pass as they are.

### Data properties

*Lists, objects and functions are properties, not attributes – bind them as properties:*

| Property | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- |
| `description` | `el.description = …;` | `<… description={…} />` | `<tc-approval-card :description="…">` | `<tc-approval-card [description]="…">` | `<tc-approval-card {description}>` |
| `icon` | `el.icon = …;` | `<… icon={…} />` | `<tc-approval-card :icon="…">` | `<tc-approval-card [icon]="…">` | `<tc-approval-card {icon}>` |
| `agent` | `el.agent = …;` | `<… agent={…} />` | `<tc-approval-card :agent="…">` | `<tc-approval-card [agent]="…">` | `<tc-approval-card {agent}>` |
| `details` | `el.details = …;` | `<… details={…} />` | `<tc-approval-card :details="…">` | `<tc-approval-card [details]="…">` | `<tc-approval-card {details}>` |
| `preview` | `el.preview = …;` | `<… preview={…} />` | `<tc-approval-card :preview="…">` | `<tc-approval-card [preview]="…">` | `<tc-approval-card {preview}>` |
| `onApprove` | `el.onApprove = …;` | `<… onApprove={…} />` | `<tc-approval-card :onApprove="…">` | `<tc-approval-card [onApprove]="…">` | `<tc-approval-card {onApprove}>` |
| `scopes` | `el.scopes = …;` | `<… scopes={…} />` | `<tc-approval-card :scopes="…">` | `<tc-approval-card [scopes]="…">` | `<tc-approval-card {scopes}>` |
| `label` | `el.label = …;` | `<… label={…} />` | `<tc-approval-card :label="…">` | `<tc-approval-card [label]="…">` | `<tc-approval-card {label}>` |
| `consequences` | `el.consequences = …;` | `<… consequences={…} />` | `<tc-approval-card :consequences="…">` | `<tc-approval-card [consequences]="…">` | `<tc-approval-card {consequences}>` |
| `evidence` | `el.evidence = …;` | `<… evidence={…} />` | `<tc-approval-card :evidence="…">` | `<tc-approval-card [evidence]="…">` | `<tc-approval-card {evidence}>` |
| `diff` | `el.diff = …;` | `<… diff={…} />` | `<tc-approval-card :diff="…">` | `<tc-approval-card [diff]="…">` | `<tc-approval-card {diff}>` |
| `args` | `el.args = …;` | `<… args={…} />` | `<tc-approval-card :args="…">` | `<tc-approval-card [args]="…">` | `<tc-approval-card {args}>` |
| `argsSchema` | `el.argsSchema = …;` | `<… argsSchema={…} />` | `<tc-approval-card :argsSchema="…">` | `<tc-approval-card [argsSchema]="…">` | `<tc-approval-card {argsSchema}>` |
| `requests` | `el.requests = …;` | `<… requests={…} />` | `<tc-approval-card :requests="…">` | `<tc-approval-card [requests]="…">` | `<tc-approval-card {requests}>` |
| `stackLabels` | `el.stackLabels = …;` | `<… stackLabels={…} />` | `<tc-approval-card :stackLabels="…">` | `<tc-approval-card [stackLabels]="…">` | `<tc-approval-card {stackLabels}>` |
| `blastRadius` | `el.blastRadius = …;` | `<… blastRadius={…} />` | `<tc-approval-card :blastRadius="…">` | `<tc-approval-card [blastRadius]="…">` | `<tc-approval-card {blastRadius}>` |
| `payment` | `el.payment = …;` | `<… payment={…} />` | `<tc-approval-card :payment="…">` | `<tc-approval-card [payment]="…">` | `<tc-approval-card {payment}>` |
| `extrasLabels` | `el.extrasLabels = …;` | `<… extrasLabels={…} />` | `<tc-approval-card :extrasLabels="…">` | `<tc-approval-card [extrasLabels]="…">` | `<tc-approval-card {extrasLabels}>` |

*Also attributes: `heading`, `risk`, `status`, `error-label`, `editable`, `expires-in`, `allow-stop-timer`, `stop-timer-label` and 38 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-status-change` | Yes | `el.addEventListener("tc-status-change", (e) => …)` | `onStatusChange={…}` | `@tc-status-change="…"` | `(tc-status-change)="…($event)"` | `el.addEventListener("tc-status-change", …)` |
| `tc-deny` | No | `el.addEventListener("tc-deny", (e) => …)` | `onDeny={…}` | `@tc-deny="…"` | `(tc-deny)="…($event)"` | `el.addEventListener("tc-deny", …)` |
| `tc-expire` | No | `el.addEventListener("tc-expire", (e) => …)` | `onExpire={…}` | `@tc-expire="…"` | `(tc-expire)="…($event)"` | `el.addEventListener("tc-expire", …)` |
| `tc-edit` | No | `el.addEventListener("tc-edit", (e) => …)` | `onEdit={…}` | `@tc-edit="…"` | `(tc-edit)="…($event)"` | `el.addEventListener("tc-edit", …)` |
| `tc-details-change` | Yes | `el.addEventListener("tc-details-change", (e) => …)` | `onDetailsChange={…}` | `@tc-details-change="…"` | `(tc-details-change)="…($event)"` | `el.addEventListener("tc-details-change", …)` |
| `tc-evidence-select` | No | `el.addEventListener("tc-evidence-select", (e) => …)` | `onEvidenceSelect={…}` | `@tc-evidence-select="…"` | `(tc-evidence-select)="…($event)"` | `el.addEventListener("tc-evidence-select", …)` |
| `tc-scope-change` | Yes | `el.addEventListener("tc-scope-change", (e) => …)` | `ref.current.addEventListener("tc-scope-change", …)` | `@tc-scope-change="…"` | `(tc-scope-change)="…($event)"` | `el.addEventListener("tc-scope-change", …)` |
| `tc-revoke` | Yes | `el.addEventListener("tc-revoke", (e) => …)` | `onRevoke={…}` | `@tc-revoke="…"` | `(tc-revoke)="…($event)"` | `el.addEventListener("tc-revoke", …)` |
| `tc-grant-expire` | No | `el.addEventListener("tc-grant-expire", (e) => …)` | `onGrantExpire={…}` | `@tc-grant-expire="…"` | `(tc-grant-expire)="…($event)"` | `el.addEventListener("tc-grant-expire", …)` |
| `tc-scope-adjust` | Yes | `el.addEventListener("tc-scope-adjust", (e) => …)` | `onScopeAdjust={…}` | `@tc-scope-adjust="…"` | `(tc-scope-adjust)="…($event)"` | `el.addEventListener("tc-scope-adjust", …)` |
| `tc-execute` | No | `el.addEventListener("tc-execute", (e) => …)` | `onExecute={…}` | `@tc-execute="…"` | `(tc-execute)="…($event)"` | `el.addEventListener("tc-execute", …)` |
| `tc-cancel` | Yes | `el.addEventListener("tc-cancel", (e) => …)` | `onRunCancel={…}` | `@tc-cancel="…"` | `(tc-cancel)="…($event)"` | `el.addEventListener("tc-cancel", …)` |
| `tc-requests-change` | Yes | `el.addEventListener("tc-requests-change", (e) => …)` | `onRequestsChange={…}` | `@tc-requests-change="…"` | `(tc-requests-change)="…($event)"` | `el.addEventListener("tc-requests-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `details`, `status`, `scope` and `requests` itself unless a listener calls `preventDefault()` on `tc-details-change`, `tc-status-change`, `tc-scope-change` or `tc-requests-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-approval-card id="approval-card"></tc-approval-card>

<script type="module">
  import "@adamstavely/trenchcoat/approval-card";

  const el = document.querySelector("#approval-card");
  el.addEventListener("tc-details-change", (e) => {
    e.preventDefault(); // the element keeps its details…
    if (allowed(e.detail.details)) el.details = e.detail.details; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

```tsx
import { useState, type ComponentProps } from "react";
import { ApprovalCard } from "@adamstavely/trenchcoat/react";

type Own = ComponentProps<typeof ApprovalCard>;
type Props = Omit<Own, "details" | "onDetailsChange"> & { initial: NonNullable<Own["details"]> };

// Controlled: passing details makes the wrapper prevent the element's own change; the app sets it
export function ControlledApprovalCard({ initial, ...props }: Props) {
  const [details, setDetails] = useState<Own["details"]>(initial);
  return <ApprovalCard {...props} details={details} onDetailsChange={(next) => setDetails(next)} />;
}
```

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/approval-card";
import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";

const props = defineProps<{ initial: TcApprovalCard["details"] }>();
const details = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onDetailsChange = (e: CustomEvent<{ details: TcApprovalCard["details"] }>) => {
  e.preventDefault();
  details.value = e.detail.details;
};
</script>

<template>
  <tc-approval-card :details="details" @tc-details-change="onDetailsChange"></tc-approval-card>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { ApprovalCard } from "@adamstavely/trenchcoat/angular/approval-card";
import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";

@Component({
  selector: "app-controlled-approval-card",
  imports: [ApprovalCard],
  template: `<tc-approval-card [details]="details()" (tc-details-change)="onDetailsChange($event)"></tc-approval-card>`,
})
export class ControlledApprovalCard {
  readonly initial = input.required<TcApprovalCard["details"]>();
  readonly details = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onDetailsChange(e: CustomEvent<{ details: TcApprovalCard["details"] }>) {
    e.preventDefault();
    this.details.set(e.detail.details);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/approval-card";
  import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";

  let { initial }: { initial: TcApprovalCard["details"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let details = $derived(initial);
  let el: TcApprovalCard;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      details = (e as CustomEvent<{ details: TcApprovalCard["details"] }>).detail.details;
    };
    el.addEventListener("tc-details-change", on);
    return () => el.removeEventListener("tc-details-change", on);
  });
</script>

<tc-approval-card bind:this={el} {details}></tc-approval-card>
```

### Slots and children

No slots: everything it shows comes from its properties (and, in React, the wrapper's children).

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-approval-card")` returns a `TcApprovalCard` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";`
- **React / Next.js:** Props: `import type { ApprovalCardProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof ApprovalCard>`. The element class, for refs: `import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcApprovalCard["description"]` with `import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";`
- **Angular:** The directive types the template: `[description]` takes `TcApprovalCard["description"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcApprovalCard } from "@adamstavely/trenchcoat/approval-card";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The action, e.g. "Send campaign email" – with `requests`, the stack's heading ("Approvals" when empty) |
| `description` | `React.ReactNode` | One line of context below the title |
| `icon` | `React.ReactNode` | Icon in the header tile – defaults to a small shield |
| `details` | `ApprovalDetail[]` | Key-value rows in the preview, e.g. To, Subject, Scheduled |
| `preview` | `React.ReactNode` | Anything to show above the details, e.g. a recipient list – children work too |
| `children` | `React.ReactNode` | The preview, when `preview` isn't given |
| `label` | `React.ReactNode` | Small label on the gray tray above the card |
| `status` | `ApprovalStatus` | The status. Controlled when defined – the card then only asks for changes through `onStatusChange` |
| `defaultStatus` | `ApprovalStatus` | Starting status when `status` isn't controlled |
| `onStatusChange` | `(status: ApprovalStatus, change?: { args?: ApprovalArgs; edited?: boolean; note?: string; scope?: ApprovalScope; until?: number }) => void` | Called with the new status whenever the card is approved, denied, sent back with a note or expires (controlled or not). With `editableArgs`, an approve also passes the arguments as approved and whether the person changed them; with `scopes`, the scope and when a timed approval ends; "changes-requested" passes the note |
| `scope` | `ApprovalScope` | With `scopes`: the "How long" choice. Controlled when defined – changes come through `onScopeChange` |
| `defaultScope` | `ApprovalScope` | The starting choice when `scope` isn't controlled |
| `onScopeChange` | `(scope: ApprovalScope) => void` | Called when a "How long" choice is picked |
| `onRevoke` | `(scope: ApprovalScope) => void` | Called when Revoke takes a timed or always approval back (the status goes back to "pending") |
| `onGrantExpire` | `(until: number) => void` | Called once when a timed approval runs out |
| `requests` | `ApprovalRequest[]` | One agent run's requests: given, the card is their stack. Controlled when defined – decisions come back through `onRequestsChange` |
| `defaultRequests` | `ApprovalRequest[]` | The requests at first, when `requests` isn't controlled |
| `onRequestsChange` | `(requests: ApprovalRequest[], change: Omit<ApprovalRequestsChange, "requests">) => void` | Called with every request after the top one was decided, and the decision itself |
| `onDeny` | `(decision: { reason: DenyReason }) => void` | Called when the card is denied, by the user or by the countdown (`reason: "timeout"`) |
| `onEdit` | `() => void` | Shows an "Edit" button |
| `onExpire` | `() => void` | Called when the countdown runs out (onDeny is called too) |
| `onDetailsChange` | `(details: ApprovalDetail[], change: { index: number; label: string; value: string }) => void` | With `editableDetails`, called with the rows after an argument is edited. Given, the rows are controlled – pass them back as `details`; without it the card keeps the edits itself |
| `onEvidenceSelect` | `(evidence: ApprovalEvidence, index: number) => void` | Called when an evidence chip without `href` is pressed |
| `onScopeAdjust` | `(change: ApprovalScopeAdjust) => boolean \| void` | With `blastRadius`: called when "Adjust scope" is pressed. Return true to handle it yourself; otherwise, with `allowChanges`, the card opens "Ask for changes" to say how |
| `onExecute` | `() => void` | With `executeIn`: called once when the delay after Approve runs out – run the action now |
| `onRunCancel` | `(change: ApprovalRunCancel) => void` | With `executeIn`: called when Cancel is pressed before it runs (the status goes back to "pending") |

*Renamed or hidden on the wrapper: `children`, `heading`, `description`, `icon`, `details`, `preview`, `label`, `status`, `editable`, `scope`, `requests`*

## Accessibility

### Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the preview's controls, “Always allow”, Stop, Edit, Deny and Approve |
| ⌘ Enter / Ctrl Enter | Approves, from anywhere in the card |
| Escape | Denies, from anywhere in the card – except inside the preview content or a text field |
| Space | On “Always allow”, ticks or clears it |
| Enter / Space | On “Edit arguments”, turns the text details into fields and focuses the first; on “Done”, turns them back |
| Escape | In an argument field, leaves “Edit arguments” (keeping the edits) and returns focus to its button – it doesn't deny |
| Tab, then arrow keys | The diff and the arguments are each one tab stop; the arrow keys scroll them |
| Enter / Space | On the arguments' Edit, turns them into fields and focuses the first; on Done, back to the code block |
| Escape | In an argument field, leaves editing (keeping the changes) and returns focus to Edit – it doesn't deny |
| ⌘ Enter / Ctrl Enter | In an argument field, approves with the changes – unless a JSON field doesn't parse, which is then focused |
| Enter / Space | On Adjust scope, fires `tc-scope-adjust`; with `allowChanges` (unless prevented) the note opens, starting “Narrow the scope: ” |
| Enter / Space | On the resolved row's Cancel (with `executeIn`), stops the run before it starts and puts the request back to pending |
| ← / → / ↑ / ↓ | In “How long”, picks the previous or next scope, wrapping round |
| ⌘ Enter / Ctrl Enter | In the note, sends Ask for changes |
| Escape | In the note, closes it and returns focus to Ask for changes |
| ↓ / ↑, Home / End | With `requests`, in the Decided list: moves to the next, previous, first or last row (one tab stop) |
| Enter / Space | On a decided row, folds it open or shut |

With `requests`, the top request has the single card's keys. After a decision, focus moves to the next request's card
– not onto its Approve, so a second ⌘↵ can't approve it by accident – or to the decided row when none is left.

### Screen readers

The card is a `group` named by the action and described by its context line and, while a countdown runs, by “Expires
in 42 seconds unless approved. The timer pauses while the card is hovered or focused.” Deny and Approve carry
`aria-keyshortcuts`. The risk reads as “High risk”. A status region says the decision – “Approved: Send campaign
email”, “Denied: …” or “Expired: …” – and, once only, “20 seconds left to decide: Send campaign email. Stop the timer
to keep it open.” While an approval is on its way the card is `aria-busy`; if it fails, an alert says
`errorLabel`. After a decision focus moves to the resolved row, which then names the group.

With `why`, the card is also described by the reason line. Each argument field is named by its row's label (“To”,
“Amount”), and an edited row says “Edited”. The evidence chips are a list labelled “Evidence”: links when they have an
`href` (opening in a new tab), buttons otherwise.

The diff is a region named “Changes: report.config.ts”; each changed line starts with “Added:” or “Removed:” – the
+ and − are hidden – and the counts read “1 added, 1 removed”. The arguments are a region named “Arguments”.

With `editableArgs`, Edit reads “Edit arguments” and says whether it's expanded. The fields are a group named
“Arguments”, each labelled by its schema `title` or its key, with the schema's `description` as its description. A
changed field says “Edited”; a JSON field that doesn't parse is `aria-invalid` and described by “Not valid JSON yet”.
Approving then is held back: a status message says which field to fix, and focus goes to it. Reset is announced
(“Arguments put back as the agent asked”), and the changes are a region named “Your changes: arguments”.

“How long” is a radiogroup named by `scopesLabel`, each scope a radio with `aria-checked`. The status region says the
outcome once – “Approved for 1 hour: Push to main”, “Changes asked: …”, and when a timed approval runs out, “Access
expired: …” – the minutes left are on screen, not announced. The note is a labelled text area.

The reversibility tag reads as its word (“Irreversible”); its icon is hidden. The blast radius starts with “Affects
1,243 records:” and the groups' counts; the sample is a list. Approve and Deny are named with the total and the noun
(“Approve 1,243 records”). The payment is a list of lines with “Total” last, and “Charged to Visa ···· 4242”. With
`executeIn`, the status region says “Approved: … Runs in 8 seconds unless cancelled.” once – the seconds left are on
screen, not announced – and “Running: …” when it starts.

With `requests`, the card is a group named by the heading and described by the run. The top request is a card of its
own – a group named by its heading. The Decided list is a list named “Decided”, its rows disclosure buttons
(`aria-expanded`, `aria-controls`). The status region says each decision and what comes next: “Approved: Move the
embargo forward a week. Next: Run the station ID migration.”

### Every component

- Passes axe (WCAG 2.2 A and AA) in both looks, light and dark, in Chromium, Firefox and WebKit.
- Forced colours (Windows High Contrast): controls keep a system-colour border, selection is Highlight, focus shows an outline.
- Reduced motion: animations stop or shorten under `prefers-reduced-motion`.
- Not yet tested with a screen reader by a person (VoiceOver, NVDA).

## Browser support

| Browser | Works fully from | Set by |
| --- | --- | --- |
| Chrome / Edge | **123** | light-dark() |
| Firefox | **120** | light-dark() |
| Safari (macOS) | **17.5** | light-dark() |
| Safari (iOS, iPadOS) | **17.5** | light-dark() |

*Tested in Chromium 156, Firefox 157 and WebKit 27.2 – the engines behind Chrome and Edge, Firefox, and Safari – where every element's tests and axe checks run (Playwright 1.64.0). The versions come from the platform features the component uses, from MDN's browser-compat-data; [how they're worked out](../foundations/browser-support.md).*

### Features it needs

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Why |
| --- | --- | --- | --- | --- | --- | --- |
| light-dark() | 123 | 120 | 17.5 | 17.5 | itself, tokens.css | Every colour token is a light / dark pair; without it no colour token resolves. |
| color-mix() | 111 | 113 | 16.2 | 16.2 | tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | itself, internal/approval-parts, internal/approval-stack, internal/approval-extras | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | itself, internal/controllers | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, internal/approval-parts, internal/approval-stack, internal/approval-extras, internal/kit | Focus rings for keyboard users. |
| inset | 87 | 66 | 14.1 | 14.1 | itself | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, internal/approval-parts, internal/approval-stack, internal/approval-extras, internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | itself | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/approval-parts, internal/approval-extras, internal/card-head, internal/kit, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |
| overscroll-behavior: contain | 63 (Edge 18) | 59 | 16 | 16 | internal/approval-parts | Scrolling past the end of a list carries on scrolling the page. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 42.4 KB | 13.1 KB |
| Lit · the library every element is built on, the parts it uses | 21.4 KB | – |
| `internal/approval-parts` · Shared Trenchcoat code | 24.6 KB | – |
| `internal/approval-stack` · Shared Trenchcoat code | 16.4 KB | – |
| `internal/approval-extras` · Shared Trenchcoat code | 15.5 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/decision-bar` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **109.6 KB** | **30.0 KB** |
| With Lit – the first component on a page | 131.5 KB | 37.5 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.2 ms** | the gallery demo's data, 60 DOM nodes – to layout, median of 7 |
| Typical update | **0.4 ms** | one item of details replaced |
| First on the page | 17 ms | default properties; includes adding its CSS to the document |
| 100 items | 2.9 ms | details: first render, 351 nodes; update 0.4 ms |
| 1,000 items | 13 ms | details: first render, 3,051 nodes; update 1.5 ms |

1,000 items of details: 13 ms, 3,051 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **0 timer callbacks/s** on screen, **0 timer callbacks/s** scrolled away, **0 timer callbacks/s** under reduced motion (measured).
- No animation-frame loop.
- Timers: `setInterval, cleared`, `setTimeout`, `setTimeout` (internal/approval-extras).
- 2 infinite CSS animations.
- Stops or pauses in a hidden tab and under reduced motion.
- Observers: `ResizeObserver`, `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `MutationObserver` (internal/controllers – FocusRescueController).
- Listens on the page: `document visibilitychange`.
- Reads the clock: `Date.now()`.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Write the heading as the action in plain words: “Send campaign email”, not the tool's name.
- Use `description` for the consequence: who is affected and how many.
- Put what someone must check in `details` – To, Subject, Amount, When – not everything the agent knows.
- Match `risk` to the harm if it goes wrong: `high` for what reaches customers or money, or can't be undone.
- Write `why` as the trigger, not the action again: “Refunds over $1,000 need a person – this one is $2,400.”
- Write each consequence as what actually happens next, including what can't be undone: “The email goes to 2,412
  contacts now. It can't be recalled.” – and for deny, what the agent does instead.
- Keep a diff to the lines that change and two or three around them; link to the full file elsewhere.
- Pass the arguments the call will actually run with, not a summary – that is what people are approving.
- Label evidence chips by what they are (“Invoice INV-2291”), with the type or age in `detail`.
- With `scopes`, write the heading as the right – “Push to main” – and put where in `description` (“acme/web”).
- Name blast-radius groups by what people recognise (“survey sites”, not “rows”), and pick a `noun` that covers them all.
- Keep the sample to three to five names; they're there to make the count concrete.
- Mark `reversibility` from what actually happens afterwards, and use `reversibility-note` when the default line isn't
  true for your action (“The order can be cancelled until it ships”).
- Give `payment.card` as the masked name people know (“Visa ···· 4242”) – never the number.
- With `requests`, write each request's `heading` as the action, name the run in `description`, and list in `holds`
  the run's steps that wait on it. Mark `blocking` only on requests that stop the whole run.

## Do and don't

### Do

- Return a promise from `onApprove` – the card shows a spinner, and on failure stays pending with an error so people
  can try again.
- Give people enough time: a countdown under 30 seconds rarely is, and keep Stop available.
- Offer `editable` when the agent's draft can be changed before it runs.
- Use `editable-details` for short values a person might correct – a recipient, an amount, a date – and set
  `editable: false` on rows that must not change.
- Handle `tc-details-change` and run the action with the edited arguments, not the agent's originals.
- With `editable-args`, run the call with `args` from `onApprove` or `tc-status-change` – and record `edited`, so the
  run's history says a person changed it.
- Give `argsSchema` `title`s and `enum`s for arguments people should pick rather than type.
- With `scopes`, listen to `tc-grant-expire` to stop the agent when a timed right runs out, and to `tc-revoke`.
- Run the action on `tc-execute`, not on the approval, when you set `executeIn` – and keep the window short (5–15 s).
- Handle `tc-scope-adjust` by letting people narrow the selection – or set `allowChanges` and let the note carry it.
- With `requests`, keep the decided ones in the list, pass `now` when the page has a clock, and run each call with the
  `args` from `tc-requests-change`.

### Don't

- Don't ask for approval of harmless actions – people learn to click Approve without reading.
- Don't hide the risk badge on high-risk actions to make the card calmer.
- Don't turn off `allow-stop-timer` unless the deadline is real and can't be extended.
- Don't fill `why` and `consequences` with boilerplate on every card – they lose their weight.
- Don't offer `editable-args` for arguments a person can't judge, like ids or hashes – mark those calls read-only.
- Don't offer “always” for anything that spends money or sends messages on someone's behalf.
- Don't mark something `reversible` because it could be undone in theory – only if people can actually do it.
- Don't rely on `executeIn` as the only safeguard for an irreversible action – it's a last chance, not a review.
- Don't use `requests` for one request, and don't reorder them while someone is deciding.

## Related

- [Autonomy Dial](autonomy-dial.md) – How much an agent may do on its own – a three-stop dial, and its real actions gliding between “Runs on its own” and “Asks you first”, with a lock for what always asks
- [Handoff](handoff.md) – The agent hands the task to you mid-run – what it did, why it stopped and what it needs – and takes it back when you're done
- [Tool Call Card](tool-call-card.md) – An agent's tool call in one line – live timer, status and summary, folds open to highlighted arguments and result with copy, retry on errors and a group that sums them up
- [Tool Permissions](tool-permissions.md) – Which agent may use which tools – allow, ask or deny per cell, presets for the common setups, and a summary of what you changed

## Changelog

- **Leftover React sources removed:** `chat-composer`, `inline-diff`, `thinking-loader`, `thinking-state`, `approval-card`, `kpi-chart` and `tool-call-card` had Lit ports and nothing but their own tests used them. The elements and their React wrappers are unchanged.
- `tc-approval-card` gains decision detail: why you're seeing it, what each choice does, editable arguments and evidence chips.
