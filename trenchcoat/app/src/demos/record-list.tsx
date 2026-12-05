import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { RecordGroup, RecordItem, RecordListProps, RecordStat, RecordStatus } from "../../../src/elements/react/record-list";
import { caption, textButton } from "../demo-kit";

/* One fictional fraud review of a freight company, Northwind Freight, seen through six kinds of record: its linked
   accounts, the assets held against it, the documents on file, ways to reach its director, the places on record and
   the team's watchlist. Each is the same Record List with different rows and options – a preset, not a component. */

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 10, 20);
const date = (ms: number) => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(ms);

/* ---------- Accounts: IBANs, amounts, a stats strip ---------- */
const ACCOUNT_STATUSES: Record<string, RecordStatus> = {
  flagged: { label: "Flagged", tone: "danger" },
  review: { label: "Under review", tone: "warning" },
  monitored: { label: "Monitored", tone: "info" },
  closed: { label: "Closed", tone: "neutral" },
};
const iban = { icon: "bank-card", valueLabel: "IBAN", mask: "iban" } as const;
const ACCOUNTS: RecordItem[] = [
  { id: "a1", ...iban, title: "Banque Rhône", subtitle: "Lyon, France", meta: ["Business operating"], value: "FR7630006000011234567890189", status: "flagged", amount: { value: 298000, label: "Flagged · 90 days" }, note: "Three transfers to a newly registered holding company" },
  { id: "a2", ...iban, title: "Crédit Saône", subtitle: "Lyon, France", meta: ["Personal current"], value: "FR7614508000400556677881234", status: "monitored", amount: { value: 58000, label: "Flagged · 90 days" } },
  { id: "a3", ...iban, title: "Gulf Meridian Bank", subtitle: "Dubai, UAE", meta: ["Offshore-linked"], value: "AE070331234567890121180", status: "review", amount: { value: 120000, label: "Cash-in · 90 days", currency: "USD" } },
  { id: "a4", ...iban, title: "Limassol Trust", subtitle: "Cyprus", meta: ["Holding company"], value: "CY17002001280000001200527600", status: "closed", note: "Closed 2 May, after the last transfer" },
];
const ACCOUNT_STATS: RecordStat[] = [
  { id: "volume", label: "Flagged volume", value: "€428K", detail: "last 90 days" },
  { id: "linked", label: "Linked accounts", value: "4", detail: "across 3 countries" },
  { id: "shell", label: "Shell entities", value: "2", detail: "suspected" },
];

/* ---------- Assets: groups and kinds ---------- */
const ASSET_GROUPS: RecordGroup[] = [
  { id: "vehicles", label: "Vehicles" },
  { id: "devices", label: "Devices" },
];
const ASSET_STATUSES: Record<string, RecordStatus> = {
  confirmed: { label: "Confirmed", tone: "success" },
  suspected: { label: "Suspected", tone: "warning" },
  seized: { label: "Seized", tone: "danger" },
  "in-analysis": { label: "In analysis", tone: "info" },
};
const ASSETS: RecordItem[] = [
  { id: "v1", group: "vehicles", icon: "car", title: "Audi A6 Avant", value: "AB-441-KX", valueLabel: "Plate", meta: ["Black · 2023"], note: "Registered to customer", status: "confirmed" },
  { id: "v2", group: "vehicles", icon: "motorcycle", title: "BMW R1250", meta: ["Seen on depot camera, plate unread"], status: "suspected" },
  { id: "d1", group: "devices", icon: "smartphone", title: "iPhone 15 Pro", value: "356938035643809", valueLabel: "IMEI", meta: ["Company phone"], status: "in-analysis" },
  { id: "d2", group: "devices", icon: "laptop", title: "MacBook Pro 14", value: "C02FK3QXMD6T", valueLabel: "Serial", meta: ["Returned at offboarding"], status: "seized" },
];

/* ---------- Documents: counts by status in the header ---------- */
const DOCUMENT_STATUSES: Record<string, RecordStatus> = {
  verified: { label: "Verified", tone: "success" },
  expired: { label: "Expired", tone: "neutral" },
  flagged: { label: "Flagged", tone: "warning" },
  fraudulent: { label: "Fraudulent", tone: "danger" },
};
const DOCUMENTS: RecordItem[] = [
  { id: "p", icon: "id-card", title: "Passport", subtitle: "Spain", value: "PAE481207", valueLabel: "Number", meta: ["DOC-1", `Expires ${date(T0 + 1600 * DAY)}`], status: "verified" },
  { id: "n", icon: "id-card", title: "National ID", subtitle: "Spain", value: "48120731K", valueLabel: "Number", status: "verified" },
  { id: "r", icon: "id-card", title: "Residence permit", subtitle: "France", value: "RP2209914", valueLabel: "Number", meta: [`Expired ${date(T0 - 170 * DAY)}`], status: "expired" },
  { id: "u", icon: "document", title: "Utility bill", meta: ["DOC-7"], status: "fraudulent", note: "Forged template – the supplier's logo is from 2019" },
];

/* ---------- Contact points: masked by kind, Copy and an action ---------- */
const CONTACT_GROUPS: RecordGroup[] = [
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "address", label: "Address" },
];
const CONTACTS: RecordItem[] = [
  { id: "e1", group: "email", icon: "email", title: "Primary", value: "elena.ruiz@example.com", valueLabel: "Email", mask: "email", meta: [`Last used ${date(T0 - 2 * DAY)}`], status: "verified" },
  { id: "e2", group: "email", icon: "email", title: "Work", value: "e.ruiz@northwind.example", valueLabel: "Email", mask: "email", status: "flagged", note: "Bounced twice in May" },
  { id: "p1", group: "phone", icon: "phone", title: "Mobile", value: "+34 612 448 107", valueLabel: "Phone", mask: "phone", meta: [`Last used ${date(T0 - 9 * DAY)}`], status: "verified", actions: [{ id: "call", label: "Call" }] },
  { id: "h1", group: "address", icon: "pin", title: "Home", value: "Calle de la Luna 14, Madrid", valueLabel: "Address", mask: "address", status: "review" },
];

/* ---------- Places: a single-select listbox ---------- */
const PLACE_STATUSES: Record<string, RecordStatus> = {
  confirmed: { label: "Confirmed", tone: "success" },
  unverified: { label: "Unverified", tone: "warning" },
  vacated: { label: "Vacated", tone: "neutral" },
};
const PLACES: RecordItem[] = [
  { id: "hq", icon: "work", title: "Registered office", subtitle: "Work", meta: ["14 Harbour Row, Leith", "55.9763, -3.1722", "Jun 2021 –"], status: "confirmed" },
  { id: "wh", icon: "star", title: "Warehouse 7", subtitle: "Frequent", meta: ["Unit 7, Grangemouth", "Deliveries 2025 –"], status: "unverified" },
  { id: "home", icon: "home", title: "Director's residence", subtitle: "Residence", meta: ["9 Marylebone Lane, London", "Feb 2017 – Nov 2020"], status: "vacated" },
];

/* ---------- Watchlist: avatars, risk as status, sort, filters, limit and View all ---------- */
const RISKS: Record<string, RecordStatus> = {
  critical: { label: "Critical", tone: "danger" },
  elevated: { label: "Elevated", tone: "warning" },
  guarded: { label: "Guarded", tone: "info" },
  low: { label: "Low", tone: "neutral" },
};
const WATCH: RecordItem[] = [
  { id: "w1", avatar: { shape: "square" }, title: "Northwind Freight", meta: ["MER-4471", "Case 22-1187"], status: "critical" },
  { id: "w2", avatar: {}, title: "Elena Ruiz", meta: ["CUS-40218", "Case 22-1187"], status: "critical" },
  { id: "w3", avatar: {}, title: "Ravi Menon", meta: ["CUS-2210", "Chargebacks"], status: "elevated" },
  { id: "w4", avatar: { shape: "square" }, title: "Aurelia Estates SL", meta: ["MER-0981"], status: "guarded" },
  { id: "w5", avatar: {}, title: "Mia Lindqvist", meta: ["CUS-7781"], status: "low" },
  { id: "w6", avatar: {}, title: "Dana Okafor", meta: ["CUS-0098"], status: "elevated" },
];

type Preset = { label: string; props: Partial<RecordListProps> & { records: RecordItem[] }; hint: string };
const PRESETS: Record<string, Preset> = {
  accounts: { label: "Accounts", hint: "Show an IBAN with the eye, or press View.", props: { title: "Linked accounts", noun: "account", openLabel: "View", records: ACCOUNTS, stats: ACCOUNT_STATS, statuses: ACCOUNT_STATUSES } },
  assets: { label: "Assets", hint: "Show a plate or serial, or press Open.", props: { title: "Assets", noun: "asset", records: ASSETS, groups: ASSET_GROUPS, statuses: ASSET_STATUSES } },
  documents: { label: "Documents", hint: "The header counts documents by status.", props: { title: "Documents", openLabel: "View", statusCounts: true, records: DOCUMENTS, statuses: DOCUMENT_STATUSES } },
  contact: { label: "Contact", hint: "Show a value, then copy it.", props: { title: "Contact", noun: "contact point", openLabel: "", copyable: true, records: CONTACTS, groups: CONTACT_GROUPS, actions: [{ id: "note", label: "Note" }] } },
  places: { label: "Places", hint: "Pick a place – a page would show it on a map.", props: { title: "Places", noun: "place", selectable: true, defaultSelected: "hq", records: PLACES, statuses: PLACE_STATUSES } },
  watchlist: { label: "Watchlist", hint: "Filter by risk, or open a row.", props: { title: "Watchlist", sort: "status", filters: true, limit: 4, viewAll: "View all", openLabel: "Open", records: WATCH, statuses: RISKS } },
};

export default function Demo({ ui }: { ui: typeof UI }) {
  const { RecordList } = ui;
  const [preset, setPreset] = useState("accounts");
  const [said, setSaid] = useState<string | null>(null);
  const p = PRESETS[preset];
  return (
    <div style={{ width: "100%", maxWidth: 680, display: "grid", gap: 8 }}>
      <RecordList
        key={preset}
        description="Northwind Freight · account CUS-40218 review"
        {...p.props}
        onOpen={(r) => setSaid(`Opened ${r.title}.`)}
        onSelectedChange={(_, r) => setSaid(r ? `Picked ${r.title}.` : "Cleared.")}
        onAction={(a, r) => setSaid(`${a} ${r.title}.`)}
        onViewAll={() => setSaid("View all.")}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        {Object.entries(PRESETS).map(([k, v], i) => (
          <span key={k}>
            {i ? " · " : ""}
            <button
              type="button"
              style={{ ...textButton, fontWeight: k === preset ? 600 : undefined }}
              aria-pressed={k === preset}
              onClick={() => {
                setPreset(k);
                setSaid(null);
              }}
            >
              {v.label}
            </button>
          </span>
        ))}
        <div>{said ?? p.hint}</div>
      </div>
    </div>
  );
}
