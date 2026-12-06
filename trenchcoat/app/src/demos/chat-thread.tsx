import { useEffect, useRef, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { ChatThreadMessage } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

// A fixed "now", so times and the thumbnail stay the same: Thursday 12 March 2026, 15:40
const NOW = new Date(2026, 2, 12, 15, 40).getTime();
const at = (daysAgo: number, h: number, m: number) => new Date(2026, 2, 12 - daysAgo, h, m).getTime();
const DANA = { sender: "user" as const, author: "Dana Ortiz" };
const DESK = { sender: "assistant" as const, author: "Facilities Desk" };

const EARLIER: ChatThreadMessage[] = [
  { id: "e1", ...DANA, time: at(6, 9, 12), text: "Is the cryo-EM back from service yet?" },
  { id: "e2", ...DESK, time: at(6, 9, 13), text: "Not yet – the vendor expects to return it on Monday. I'll tell you when it's bookable." },
];
const START: ChatThreadMessage[] = [
  { id: "m1", ...DANA, time: at(1, 16, 2), text: "Hi – our group needs the confocal microscope for about three hours this week." },
  { id: "m2", ...DESK, time: at(1, 16, 2), text: "Happy to help. The confocal in Room B214 is free Thursday 09:00–12:00 and Friday 13:00–17:00." },
  { id: "m3", ...DESK, time: at(1, 16, 3), text: "Thursday needs a trained operator from your group on the booking." },
  { id: "m4", ...DANA, time: at(0, 15, 31), text: "Thursday morning works. Priya Shah is trained – can you put her on it?" },
  {
    id: "m5",
    ...DANA,
    time: at(0, 15, 32),
    text: "Here's the sample sheet.",
    attachments: [{ name: "sample-sheet-march.pdf", size: 248_000, type: "PDF" }],
    status: "sent",
  },
  { id: "m6", sender: "system", time: at(0, 15, 33), text: "Priya Shah was added to the booking request" },
  { id: "m7", ...DESK, time: at(0, 15, 34), text: "Booked: confocal B214, Thursday 09:00–12:00, operator Priya Shah. A calendar invite is on its way." },
];
const REPLY = "I've also reserved the sample prep bench next door from 08:30, so you can mount the slides before your slot starts. Anything else?";

export default function Demo({ ui }: { ui: typeof UI }) {
  const { ChatThread } = ui;
  const [messages, setMessages] = useState(START);
  const [hasEarlier, setHasEarlier] = useState(true);
  const [note, setNote] = useState("Scroll up while a reply streams in – a pill brings you back");
  const timer = useRef(0);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const ask = () => {
    window.clearInterval(timer.current);
    const n = messages.length;
    const q: ChatThreadMessage = { id: `q${n}`, ...DANA, time: NOW, text: "Perfect, thanks! Can we prep the slides beforehand?", status: "sent" };
    const a: ChatThreadMessage = { id: `a${n}`, ...DESK, time: NOW, text: "", streaming: true };
    setMessages((m) => [...m, q, a]);
    const words = REPLY.split(" ");
    let i = 0;
    timer.current = window.setInterval(() => {
      i++;
      const done = i >= words.length;
      setMessages((m) => m.map((x) => (x.id === a.id ? { ...x, text: words.slice(0, i).join(" "), streaming: !done } : x)));
      if (done) window.clearInterval(timer.current);
    }, 90);
    setNote("A reply is streaming in");
  };

  return (
    <div style={{ width: "100%", maxWidth: 560, display: "grid", gap: 8 }}>
      <ChatThread
        style={{ height: 380 }}
        label="Facilities Desk chat"
        now={NOW}
        messages={messages}
        hasEarlier={hasEarlier}
        onLoadEarlier={() =>
          new Promise<void>((done) =>
            window.setTimeout(() => {
              setMessages((m) => [...EARLIER, ...m]);
              setHasEarlier(false);
              setNote("Earlier messages loaded above – what you were reading stayed put");
              done();
            }, 700),
          )
        }
      />
      <p style={{ ...caption, margin: 0 }}>
        <span role="status">{note}</span>{" "}
        <button type="button" style={textButton} onClick={ask}>
          Send a reply
        </button>
      </p>
    </div>
  );
}
