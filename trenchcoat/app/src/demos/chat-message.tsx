import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { ChatMessageStatus } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

// A fixed "now", so the times and the thumbnail stay the same
const NOW = new Date(2026, 2, 12, 15, 40).getTime();

export default function Demo({ ui }: { ui: typeof UI }) {
  const { ChatBubble, MessageActions } = ui;
  const [status, setStatus] = useState<ChatMessageStatus>("failed");
  const [note, setNote] = useState("The last message didn't send – press Retry");

  return (
    <div style={{ width: "100%", maxWidth: 520, display: "grid", gap: 4 }}>
      <ChatBubble sender="user" author="Dana Ortiz" time={NOW - 9 * 60_000} now={NOW} text="Can I book the confocal in B214 for Thursday morning?" status="sent" />
      <ChatBubble sender="assistant" author="Facilities Desk" time={NOW - 8 * 60_000} now={NOW} text={"Yes – Thursday 09:00–12:00 is free.\nThe booking needs a trained operator from your group."}>
        <MessageActions slot="actions" text="Yes – Thursday 09:00–12:00 is free." actions={["copy", "feedback"]} />
      </ChatBubble>
      <ChatBubble sender="system" time={NOW - 6 * 60_000} now={NOW} text="Priya Shah joined the conversation" />
      <ChatBubble
        sender="user"
        author="Dana Ortiz"
        time={NOW - 60_000}
        now={NOW}
        text="Priya will operate. Sample sheet attached."
        attachments={[{ name: "sample-sheet-march.pdf", size: 248_000, type: "PDF" }]}
        status={status}
        onRetry={() => {
          setNote("Sending again…");
          window.setTimeout(() => {
            setStatus("sent");
            setNote("Sent");
          }, 900);
        }}
      />
      <p style={{ ...caption, margin: "8px 0 0" }}>
        <span role="status">{note}</span>{" "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setStatus("failed");
            setNote("Failed again – press Retry");
          }}
        >
          Fail it again
        </button>
      </p>
    </div>
  );
}
