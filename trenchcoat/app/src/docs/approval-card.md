---
pattern: none
status: react-twin
related: autonomy-dial, handoff, tool-call-card, tool-permissions
---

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

## When to use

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

## When not to use

- Setting in advance what the agent may do without asking – use `autonomy-dial`, or `tool-permissions` per tool.
- Handing a task to a person to do, not just approve – use `handoff`.
- Showing a tool call that has already run – use `tool-call-card`.
- Quick yes/no questions from several agents, not tied to one run – use `decision-inbox`.

## Anatomy

1. **Label** `.ui-ap__label` – where the request comes from, e.g. “Step 4 · gmail.send”
2. **Header** – the shared card header: a boxed icon, the action, a line of context and the risk badge
3. **Preview** `.ui-ap__preview` – custom content and the key-value details
   - **Diff** `.ui-ap__code-sec` – the file's path and +/− counts above the changed lines, `.ui-ap__line` each
   - **Arguments** `.ui-ap__code` – the call's arguments as indented JSON
   - **Argument fields** `.ui-ap__argform` – with `editableArgs`, while editing: a row `.ui-ap__argrow` per argument
   - **Your changes** `.ui-ap__argdiff` – each changed argument, the old value removed and the new added
   - **Edit / Reset** `.ui-ap__args-tools` – Edit (Done while editing) and, once something changed, Reset
4. **Always allow** `.ui-ap__always` – approve this action from now on
5. **Countdown** `.ui-ap__timer` – the time left, and Stop
6. **Buttons** `.ui-ap__actions` – Ask for changes, Edit, Deny and Approve, with their shortcuts
7. **How long** `.ui-ap__scopes` – with `scopes`, in place of “Always allow”: once, a while or always
8. **Note** `.ui-ap__note` – with `allowChanges`, what should change, before Ask for changes is sent
9. **Resolved row** `.ui-ap__resolved` – what was decided and when; a timed approval's time left, Revoke and the drain bar;
   with `executeIn`, “Runs in 8s” `.ui-ap__runs` and Cancel `.ui-ap__cancel-run`
10. **Stack** `.ui-ap__stack` – with `requests`: the strip `.ui-ap__stats`, a meta line `.ui-ap__meta`, the top
    request `.ui-ap__top` (a `tc-approval-card`), what it holds `.ui-ap__holds`, and the decided list `.ui-ap__decided`
    with a row `.ui-ap__row` per decision, folding open to `.ui-ap__fold`
11. **Reversibility** `.ui-ap__rev` – the tag beside the risk badge: an icon and a word; its line `.ui-ap__rev-note` opens the card
12. **Blast radius** `.ui-ap__blast` – in the preview: the counts `.ui-ap__blast-groups`, Adjust scope `.ui-ap__adjust`,
    the sample `.ui-ap__blast-sample` with “and N more”; the total on the buttons is `.ui-ap__total`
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

## Keyboard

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

## Screen readers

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

## Do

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

## Don't

- Don't ask for approval of harmless actions – people learn to click Approve without reading.
- Don't hide the risk badge on high-risk actions to make the card calmer.
- Don't turn off `allow-stop-timer` unless the deadline is real and can't be extended.
- Don't fill `why` and `consequences` with boilerplate on every card – they lose their weight.
- Don't offer `editable-args` for arguments a person can't judge, like ids or hashes – mark those calls read-only.
- Don't offer “always” for anything that spends money or sends messages on someone's behalf.
- Don't mark something `reversible` because it could be undone in theory – only if people can actually do it.
- Don't rely on `executeIn` as the only safeguard for an irreversible action – it's a last chance, not a review.
- Don't use `requests` for one request, and don't reorder them while someone is deciding.

## Example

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
