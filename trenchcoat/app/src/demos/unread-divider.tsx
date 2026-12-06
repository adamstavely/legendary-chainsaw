import { Fragment, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { UnreadDividerVariant } from "../../../src/elements/react";
import { bubble, caption, surface, textButton } from "../demo-kit";

type Msg = { who: string; text: string };
const THREAD: Msg[] = [
  { who: "Rowan", text: "The nightly build on main is red again – the browser tests timed out." },
  { who: "Assistant", text: "Shards 1 to 3 and 5 to 8 passed in about 3 minutes each. Shard 4 is still running." },
  { who: "Rowan", text: "Is it the same files as last night?" },
  { who: "Assistant", text: "Yes – the same 41 files, and they passed on main this morning." },
  { who: "Rowan", text: "OK, I'm heading into the planning meeting. Keep an eye on it?" },
  { who: "Assistant", text: "Shard 4 has hung for over an hour while the others finished, so I've cancelled it and re-run only that job." },
  { who: "Assistant", text: "The re-run passed in 3 minutes 12 seconds. Nothing in the logs points at our code." },
  { who: "Assistant", text: "I've compared shard durations over the last 30 runs: shard 4 hung twice before, both times on the same runner pool." },
  { who: "Assistant", text: "I opened a ticket with the platform team and linked the three runs." },
];
const VARIANTS: UnreadDividerVariant[] = ["wavy", "zigzag", "line", "dashed", "dotted"];
const LATER: Msg[] = [
  { who: "Rowan", text: "Thanks – I've added it to Thursday's ops review." },
  { who: "Assistant", text: "The platform team moved shard 4 to the new pool. Tonight's build will tell us if that fixed it." },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { UnreadDivider } = ui;
  const [messages, setMessages] = useState(THREAD);
  // Everything before this index had been read when the reader came back
  const [lastRead, setLastRead] = useState(5);
  const [visit, setVisit] = useState(0);
  const [variant, setVariant] = useState<UnreadDividerVariant>("wavy");
  const [status, setStatus] = useState("Scroll up past the line and a pill brings you back");
  const unread = messages.length - lastRead;

  // Away and back: two more messages arrive and the line moves to them; once more starts over
  const comeBack = () => {
    const more = messages.length === THREAD.length;
    setMessages(more ? [...THREAD, ...LATER] : THREAD);
    setLastRead(more ? THREAD.length : 5);
    setVisit((v) => v + 1);
    setStatus("Came back: the line is where you left off");
  };

  return (
    <div style={{ width: "100%", maxWidth: 560, display: "grid", gap: 8 }}>
      <div style={{ ...surface, height: 340, overflowY: "auto", overflowX: "hidden", padding: 16, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10, alignContent: "start", borderRadius: 12 }} tabIndex={0} aria-label="Build chat">
        {messages.map((m, i) => (
          <Fragment key={`${visit}-${i}`}>
            {i === lastRead && unread > 0 ? (
              <UnreadDivider
                key={`divider-${visit}`}
                count={unread}
                variant={variant}
                onSeen={() => setStatus(`Seen – the page could record ${messages.length} messages as read now`)}
                onMarkRead={() => {
                  setLastRead(messages.length);
                  setStatus("Marked as read");
                }}
              />
            ) : null}
            <div style={{ ...bubble, padding: "8px 12px", borderRadius: 12, fontSize: 14, lineHeight: 1.45, justifySelf: m.who === "Rowan" ? "end" : "start", maxWidth: "85%" }}>
              <strong style={{ display: "block", fontSize: 12, marginBottom: 2 }}>{m.who}</strong>
              {m.text}
            </div>
          </Fragment>
        ))}
      </div>
      <p style={{ ...caption, margin: 0 }}>
        <span role="status">{status}</span>{" "}
        <button type="button" style={textButton} onClick={comeBack}>
          Leave and come back
        </button>{" "}
        <button type="button" style={textButton} onClick={() => setVariant(VARIANTS[(VARIANTS.indexOf(variant) + 1) % VARIANTS.length])}>
          Line: {variant}
        </button>
      </p>
    </div>
  );
}
