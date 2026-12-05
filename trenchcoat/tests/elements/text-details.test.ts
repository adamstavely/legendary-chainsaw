/*
 * <tc-text-details> in real browsers. The finders each kind brings (findEntities, findIdentifiers, parseCoordinate /
 * findCoordinates, findTimes, parseIsbn / findIsbns) and how findTextDetails settles them together; then the element:
 * the marks, the card by hover, focus, right-click and the Menu key, each kind's card, lookups through the resolver and
 * tc-lookup, the cache, loading / error / nothing known, Copy, tc-open, the map, the time tooltip beside dialog cards,
 * `kinds`, leaving and coming back, the React wrapper and axe.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import "../../src/elements/text-details";
import {
  findCoordinates,
  findEntities,
  findIdentifiers,
  findIsbns,
  findTextDetails,
  findTimes,
  ipRange,
  isValidIsbn,
  parseCoordinate,
  parseIsbn,
  phoneCountry,
  type EntityKind,
  type IdentifierKind,
  type TcTextDetails,
  type TextDetailsCopyDetail,
  type TextDetailsInfo,
  type TextDetailsKind,
  type TextDetailsLookupDetail,
  type TextDetailsMatch,
  type TextDetailsOpenDetail,
  type TextDetailsResolver,
  type TimeMatch,
} from "../../src/elements/text-details";
import { TextDetails } from "../../src/elements/react/text-details";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => cleanup());

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const plain = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const near = (c: { latitude: number; longitude: number } | null, lat: number, lng: number) => {
  expect(c).not.toBeNull();
  expect(c!.latitude).toBeCloseTo(lat, 4);
  expect(c!.longitude).toBeCloseTo(lng, 4);
};
const DATE = "2026-11-08";
const SHA256 = "d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592";

/* ---------- Finding things: each kind's finder, as before ---------- */

describe("contact details (findEntities)", () => {
  const found = (t: string, kinds?: EntityKind[]) => findEntities(t, kinds).map((m) => `${m.kind}:${m.text}`);

  describe("findEntities", () => {
    test("emails, with the domain in lower case; the @ inside them isn't a handle", () => {
      const m = findEntities("Write to priya.natarajan@Research.Example.org or help+it@example.org.");
      expect(m.map((x) => `${x.kind}:${x.text}`)).toEqual(["email:priya.natarajan@Research.Example.org", "email:help+it@example.org"]);
      expect(m[0].value).toBe("priya.natarajan@research.example.org");
      expect(found("not an address: a..b@example.org, .a@example.org")).toEqual([]);
    });

    test("links: http(s) and bare www., trailing punctuation and unopened brackets left out", () => {
      const t = "See https://intranet.example.org/soc/runbook?id=7. Or (www.example.org/status), or http://legacy.example.org!";
      const m = findEntities(t);
      expect(m.map((x) => x.text)).toEqual(["https://intranet.example.org/soc/runbook?id=7", "www.example.org/status", "http://legacy.example.org"]);
      expect(m[1].value).toBe("https://www.example.org/status");
      expect(m[2].value).toBe("http://legacy.example.org");
      expect(found("https://example.org/wiki/A_(b) and www.nope")).toEqual(["url:https://example.org/wiki/A_(b)"]);
      // An address inside a link is part of the link
      expect(found("https://example.org/u/a@example.org")).toEqual(["url:https://example.org/u/a@example.org"]);
    });

    test("handles: @name and @name@server; not inside words or addresses, and a name needs a letter", () => {
      expect(found("Ping @ops_lead and @analyst@social.example.org; email a@example.org; @3 people; me@")).toEqual(["handle:@ops_lead", "handle:@analyst@social.example.org", "email:a@example.org"]);
    });

    test("phones: international and national formats", () => {
      const m = findEntities("Desk +44 20 7946 0958, night line (555) 010-4477, also 1-555-010-0199 and +14155550142 or +33 1 23 45 67 89.");
      expect(m.map((x) => x.text)).toEqual(["+44 20 7946 0958", "(555) 010-4477", "1-555-010-0199", "+14155550142", "+33 1 23 45 67 89"]);
      expect(m.map((x) => x.value)).toEqual(["+442079460958", "5550104477", "15550100199", "+14155550142", "+33123456789"]);
    });

    test("lookalikes stay plain: dates, versions, IP addresses, card numbers, ids, times, ISBNs", () => {
      expect(
        found("On 2026-10-28 and 28/10/2026 we shipped v1.2.3.4 to 192.0.2.10; card 4111 1111 1111 1111, ticket 40817726512, at 10:30, ISBN 978-0-13-468599-1, ranges 2019-2024."),
      ).toEqual([]);
    });

    test("a run too long for one number keeps the number at its start", () => {
      expect(found("Call (555) 010-4477 12 times")).toEqual(["phone:(555) 010-4477"]);
    });

    test("kinds limits what's found; overlaps are settled first", () => {
      const t = "Mail ops@example.org, call +1 555 010 4477, see https://example.org/a@example.org";
      expect(found(t, ["email"])).toEqual(["email:ops@example.org"]);
      expect(found(t, ["phone", "url"])).toEqual(["phone:+1 555 010 4477", "url:https://example.org/a@example.org"]);
    });

    test("phoneCountry: by the longest calling code", () => {
      expect(phoneCountry("+442079460958")).toBe("United Kingdom");
      expect(phoneCountry("+35312345678")).toBe("Ireland");
      expect(phoneCountry("+15550100199")).toBe("United States or Canada");
      expect(phoneCountry("5550100199")).toBeUndefined();
    });
  });
});

describe("identifiers (findIdentifiers)", () => {
  const found = (t: string, kinds?: IdentifierKind[]) => findIdentifiers(t, kinds).map((m) => `${m.kind}:${m.text}`);
  const MD5 = "9e107d9d372bb6826bd81d3542a419d6";
  const SHA1 = "2fd4e1c67a2d28fced849ee1bb76e7391b93eb12";

  describe("findIdentifiers", () => {
    test("DOIs: the suffix runs to whitespace, without a sentence's closing punctuation", () => {
      const m = findIdentifiers("Method from doi:10.5555/example.2026.0142, see also (https://doi.org/10.1000/xyz_(1)).");
      expect(m.map((x) => x.text)).toEqual(["10.5555/example.2026.0142", "10.1000/xyz_(1)"]);
      expect(found("v10.5555/abc and 210.5555/abc")).toEqual([]);
    });

    test("CVE ids in either case, normalised to upper case; years before 1999 stay plain", () => {
      const m = findIdentifiers("Patched CVE-2026-0001 and cve-2025-123456; not CVE-1990-1234.");
      expect(m.map((x) => x.value)).toEqual(["CVE-2026-0001", "CVE-2025-123456"]);
    });

    test("IPv4 with an optional prefix; octets past 255, leading zeros and versions stay plain", () => {
      expect(found("Blocked 192.0.2.44 and 198.51.100.0/24; ignore 256.1.1.1, 10.01.1.1, v1.2.3.4, 1.2.3.4.5 and 10.0.0.1/33.")).toEqual(["ip:192.0.2.44", "ip:198.51.100.0/24"]);
    });

    test("IPv6: full and compressed, normalised to the shortest form; times and code stay plain", () => {
      const m = findIdentifiers("From 2001:0DB8:0000:0000:0000:0000:0000:0001, then 2001:db8::7/64 and ::1: loopback. Not 10:30:00 or std::vector or a::b.");
      expect(m.map((x) => [x.text, x.value])).toEqual([
        ["2001:0DB8:0000:0000:0000:0000:0000:0001", "2001:db8::1"],
        ["2001:db8::7/64", "2001:db8::7/64"],
        ["::1", "::1"],
      ]);
    });

    test("hashes by length, hex in one case with a digit and a letter; other lengths, all digits and Mixed case stay plain", () => {
      expect(found(`md5 ${MD5}, sha1 ${SHA1.toUpperCase()}, sha256 ${SHA256}`).map((s) => s.split(":")[0])).toEqual(["hash", "hash", "hash"]);
      expect(findIdentifiers(`x ${SHA1.toUpperCase()}`)[0].value).toBe(SHA1);
      expect(found(`ids 12345678901234567890123456789012, short abcdef0123, mixed 9E107d9d372bb6826bd81d3542a419d6, long ${SHA256}0`)).toEqual([]);
    });

    test("tracking numbers: UPS 1Z on its own, others only after a carrier's name", () => {
      expect(found("UPS 1Z999AA10123456784; FedEx tracking # 449044304137821; DHL: 1234567890; Royal Mail no. AB123456789GB")).toEqual([
        "tracking:1Z999AA10123456784",
        "tracking:449044304137821",
        "tracking:1234567890",
        "tracking:AB123456789GB",
      ]);
      const m = findIdentifiers("FedEx tracking # 449044304137821 and 1Z999AA10123456784");
      expect(m.map((x) => x.carrier)).toEqual(["FedEx", "UPS"]);
      expect(found("Order 449044304137821; the DHL depot closes; ups and downs")).toEqual([]);
    });

    test("kinds limits what's found", () => {
      const t = `CVE-2026-0001 on 192.0.2.10, hash ${MD5}`;
      expect(found(t, ["ip"])).toEqual(["ip:192.0.2.10"]);
      expect(found(t, ["cve", "hash"])).toEqual(["cve:CVE-2026-0001", `hash:${MD5}`]);
    });
  });

  describe("ipRange", () => {
    test("names the range an address falls in", () => {
      const scope = (v: string) => ipRange(v)?.scope;
      expect(["10.4.0.1", "172.20.1.1", "192.168.1.1", "127.0.0.1", "169.254.1.1", "100.64.0.1", "192.0.2.1", "224.0.0.1", "240.0.0.1", "255.255.255.255", "8.8.8.8"].map(scope)).toEqual([
        "private", "private", "private", "loopback", "link-local", "shared", "documentation", "multicast", "reserved", "broadcast", "public",
      ]);
      expect(["::", "::1", "fe80::1", "fd12::1", "2001:db8::1", "ff02::1", "::ffff:c000:201", "2606:4700::1"].map(scope)).toEqual([
        "unspecified", "loopback", "link-local", "private", "documentation", "multicast", "mapped", "public",
      ]);
      expect(ipRange("192.168.1.1")!.block).toBe("192.168.0.0/16");
      expect(ipRange("not an address")).toBeNull();
    });
  });
});

describe("coordinates (parseCoordinate, findCoordinates)", () => {
  describe("parseCoordinate", () => {
    test("decimal pairs, with or without a space after the comma; the latitude comes first", () => {
      near(parseCoordinate("38.8977, -77.0365"), 38.8977, -77.0365);
      near(parseCoordinate("38.8977,-77.0365"), 38.8977, -77.0365);
      near(parseCoordinate("-33.8568, 151.2153"), -33.8568, 151.2153);
      near(parseCoordinate("+51.501, −0.142"), 51.501, -0.142);
    });

    test("decimals with hemispheres, before or after the number, with or without degree signs", () => {
      near(parseCoordinate("38.8977° N, 77.0365° W"), 38.8977, -77.0365);
      near(parseCoordinate("N 38.8977 W 77.0365"), 38.8977, -77.0365);
      near(parseCoordinate("33.8568S 151.2153E"), -33.8568, 151.2153);
      // The letters say which is which, whatever the order
      near(parseCoordinate("77.0365° W, 38.8977° N"), 38.8977, -77.0365);
      // Degree signs alone are enough
      near(parseCoordinate("38.8977°, -77.0365°"), 38.8977, -77.0365);
    });

    test("degrees, minutes and seconds – typographic or ASCII marks, or d", () => {
      near(parseCoordinate("38°53′51.6″N 77°02′11.6″W"), 38.8977, -77.0366);
      near(parseCoordinate(`38°53'51.6"N, 77°02'11.6"W`), 38.8977, -77.0366);
      near(parseCoordinate("38d53'51.6''N 77d2'11.6''W"), 38.8977, -77.0366);
      near(parseCoordinate("57° 2′ N, 3° 36′ W"), 57.0333, -3.6);
    });

    test("out of range, contradictory or too vague: null", () => {
      for (const bad of [
        "95.1234, 10.5678", // latitude past 90
        "45.1234, 181.0000", // longitude past 180
        "38°61′N 77°02′W", // 61 minutes
        "38.5°30′N 77°W", // minutes after decimal degrees
        "-38.8977 S, 77.0365 E", // a sign and a hemisphere
        "38.8977 N, 12.3456 S", // two latitudes
        "3, 4",
        "12.50, 13.75", // prices: too few decimals
        "38.8977 -77.0365", // plain decimals need a comma
        "38.8977, -77.0365, 12",
        "20°, 25°", // degree signs alone: temperatures
        "90° / 180°", // and angles
        "",
        "N",
      ]) {
        expect(parseCoordinate(bad), bad).toBeNull();
      }
    });
  });

  describe("findCoordinates", () => {
    const found = (t: string) => findCoordinates(t).map((m) => m.text);

    test("each notation in running text; the range covers the coordinates only", () => {
      const t = "Mast at 57.0412, -3.6127. Buoy 50°49′12″N 1°05′24″W, then N 51.5007 W 0.1246 (the pier).";
      const m = findCoordinates(t);
      expect(m.map((x) => x.text)).toEqual(["57.0412, -3.6127", "50°49′12″N 1°05′24″W", "N 51.5007 W 0.1246"]);
      expect(m[0].start).toBe(t.indexOf("57.0412"));
      expect(m[0].end).toBe(t.indexOf("57.0412") + "57.0412, -3.6127".length);
      near(m[1], 50.82, -1.09);
      near(m[2], 51.5007, -0.1246);
    });

    test("lookalikes stay plain: versions, out-of-range pairs, prices, numbers inside words", () => {
      expect(found("Release v2.10, 3.40 shipped; budget 12.50, 13.75; ref AB38.8977, -77.0365x")).toEqual([]);
      expect(found("Reading 95.1234, 10.5678 is off the scale")).toEqual([]);
      expect(found("Scores 3, 4 and 1.5, 2.5")).toEqual([]);
      expect(found("ID-38.8977, 77.0365")).toEqual([]);
      expect(found("")).toEqual([]);
    });

    test("two pairs side by side are found separately", () => {
      expect(found("From 57.0412, -3.6127 to 57.1200, -3.7000.")).toEqual(["57.0412, -3.6127", "57.1200, -3.7000"]);
    });

    test("comma-joined lists pair the right numbers; a trailing zoom or altitude doesn't stop a pair", () => {
      const list = findCoordinates("38.1234,-77.1234,39.1234,-78.1234");
      expect(list.map((m) => m.text)).toEqual(["38.1234,-77.1234", "39.1234,-78.1234"]);
      near(list[0], 38.1234, -77.1234);
      near(list[1], 39.1234, -78.1234);
      expect(found("https://maps.example.org/@38.8977,-77.0365,15z")).toEqual(["38.8977,-77.0365"]);
      expect(found("Logger at 38.8977,-77.0365,120.5 m")).toEqual(["38.8977,-77.0365"]);
    });

    test("whole numbers with only degree signs stay plain; a hemisphere or minutes still make a place", () => {
      expect(found("Highs of 20°, 25° today")).toEqual([]);
      expect(found("Turn 90° / 180° and back")).toEqual([]);
      expect(found("Drop at 38° N, 77° W")).toEqual(["38° N, 77° W"]);
      expect(found("Buoy 50°49′N 1°05′W")).toEqual(["50°49′N 1°05′W"]);
    });
  });
});

describe("times (findTimes)", () => {
  const iso = (m: TimeMatch) => new Date(m.at).toISOString().slice(0, 16);
  const found = (t: string, date = DATE) => findTimes(t, { date }).map((m) => `${m.text}=${iso(m)}`);

  describe("findTimes", () => {
    test("24-hour times with UTC, GMT, Z and offsets", () => {
      expect(found("Starts 06:00 UTC, ends 07:15:30 GMT; backup at 23:00Z; Lagos 14:00 GMT+1, Recife 09:00 UTC−3, Delhi 11:30 UTC+5:30.")).toEqual([
        "06:00 UTC=2026-11-08T06:00",
        "07:15:30 GMT=2026-11-08T07:15",
        "23:00Z=2026-11-08T23:00",
        "14:00 GMT+1=2026-11-08T13:00",
        "09:00 UTC−3=2026-11-08T12:00",
        "11:30 UTC+5:30=2026-11-08T06:00",
      ]);
      const [m] = findTimes("at 14:00 GMT+1", { date: DATE });
      expect([m.zone, m.offset, m.dated]).toEqual(["GMT+1", 60, false]);
    });

    test("12-hour times and zone names; generic US names follow daylight saving on the date", () => {
      expect(found("9 am ET, 6:30 PM PST, 16:00 CET, 18:00 CEST, 9am JST, 12:15 a.m. EST")).toEqual([
        "9 am ET=2026-11-08T14:00",
        "6:30 PM PST=2026-11-09T02:30",
        "16:00 CET=2026-11-08T15:00",
        "18:00 CEST=2026-11-08T16:00",
        "9am JST=2026-11-08T00:00",
        "12:15 a.m. EST=2026-11-08T05:15",
      ]);
      expect(found("9 am PT", "2026-07-01")).toEqual(["9 am PT=2026-07-01T16:00"]);
      expect(found("9 am PT", "2026-11-08")).toEqual(["9 am PT=2026-11-08T17:00"]);
    });

    test("ISO stamps and an ISO date before a time are dated", () => {
      const m = findTimes("Fallback 2026-11-09 22:00 UTC; logged 2026-11-08T11:30:00+05:30 and 2026-11-08T06:00:00.000Z.", { date: DATE });
      expect(m.map((x) => `${x.text}=${iso(x)}`)).toEqual([
        "2026-11-09 22:00 UTC=2026-11-09T22:00",
        "2026-11-08T11:30:00+05:30=2026-11-08T06:00",
        "2026-11-08T06:00:00.000Z=2026-11-08T06:00",
      ]);
      expect(m.map((x) => [x.zone, x.dated])).toEqual([
        ["UTC", true],
        ["+05:30", true],
        ["Z", true],
      ]);
    });

    test("ranges: the start takes the end's zone (and am/pm when it has none)", () => {
      expect(found("Read-only 05:30–09:00 UTC, office hours 9–11 am PT, and 10 am to 2 pm ET.")).toEqual([
        "05:30=2026-11-08T05:30",
        "09:00 UTC=2026-11-08T09:00",
        "9=2026-11-08T17:00",
        "11 am PT=2026-11-08T19:00",
        "10 am=2026-11-08T15:00",
        "2 pm ET=2026-11-08T19:00",
      ]);
    });

    test("lookalikes stay plain: no zone, a bare hour, lower-case names, versions, rooms, dates, impossible times", () => {
      expect(found("Done by 07:30; at 6 UTC; 6 pm et al.; 10:30 utc; v2.4.1 UTC; room 14-10; 2026-11-08; 25:00 UTC; 12:61 UTC; 13 pm ET; IST 10:00 IST; 1:2:06:00 UTC")).toEqual([]);
    });

    test("without a date, bare times fall on today in their own zone", () => {
      const now = Date.UTC(2026, 10, 8, 20, 0); // 05:00 on the 9th in Tokyo
      expect(findTimes("06:00 UTC and 23:30 JST", { now }).map(iso)).toEqual(["2026-11-08T06:00", "2026-11-09T14:30"]);
    });
  });
});

describe("ISBNs (parseIsbn, isValidIsbn, findIsbns)", () => {
  describe("parseIsbn / isValidIsbn", () => {
    test("valid ISBN-10s convert to ISBN-13 (978 prefix, new check digit)", () => {
      expect(parseIsbn("0306406152")).toEqual({ isbn10: "0306406152", isbn13: "9780306406157", valid: true });
      expect(parseIsbn("0-13-110362-8")).toEqual({ isbn10: "0131103628", isbn13: "9780131103627", valid: true });
      expect(parseIsbn("0 19 853453 1")).toEqual({ isbn10: "0198534531", isbn13: "9780198534532", valid: true });
    });

    test("an X check digit, either case", () => {
      expect(parseIsbn("0-8044-2957-X")).toEqual({ isbn10: "080442957X", isbn13: "9780804429573", valid: true });
      expect(parseIsbn("155860832x")).toEqual({ isbn10: "155860832X", isbn13: "9781558608320", valid: true });
      expect(isValidIsbn("0-395-92720-X")).toBe(true);
      // X anywhere but the tenth place, or as an ISBN-13's digit, isn't valid
      expect(isValidIsbn("08044X2957")).toBe(false);
      expect(isValidIsbn("978080442957X")).toBe(false);
    });

    test("valid 978 ISBN-13s convert back to ISBN-10", () => {
      expect(parseIsbn("978-0-306-40615-7")).toEqual({ isbn10: "0306406152", isbn13: "9780306406157", valid: true });
      expect(parseIsbn("9780804429573")).toEqual({ isbn10: "080442957X", isbn13: "9780804429573", valid: true });
      expect(parseIsbn("978 1 59327 584 6")).toEqual({ isbn10: "1593275846", isbn13: "9781593275846", valid: true });
    });

    test("979 ISBN-13s are valid but have no ISBN-10", () => {
      expect(parseIsbn("979-10-90636-07-1")).toEqual({ isbn13: "9791090636071", valid: true });
      expect(parseIsbn("9798654632401")).toEqual({ isbn13: "9798654632401", valid: true });
      expect("isbn10" in parseIsbn("9791000000008")).toBe(false);
    });

    test('"ISBN", "ISBN-10" and "ISBN-13" labels, with or without a colon', () => {
      expect(parseIsbn("ISBN 0-306-40615-2").isbn13).toBe("9780306406157");
      expect(parseIsbn("ISBN-10: 0306406152").valid).toBe(true);
      expect(parseIsbn("isbn-13: 978-0-306-40615-7").valid).toBe(true);
      expect(parseIsbn("ISBN:9780306406157").valid).toBe(true);
      expect(parseIsbn("  9780306406157  ").valid).toBe(true);
    });

    test("wrong check digits, wrong lengths and other characters are invalid", () => {
      for (const bad of ["0306406153", "9780306406158", "030640615", "97803064061577", "03064O6152", "", "ISBN", "978-0-306-40615", "0-306-40615-2 7"]) {
        expect(parseIsbn(bad), bad).toEqual({ isbn13: "", valid: false });
      }
      // A valid EAN-13 that isn't a book (no 978 / 979 prefix)
      expect(isValidIsbn("4006381333931")).toBe(false);
      // A 13-digit number with the 978 prefix but a failing checksum
      expect(isValidIsbn("9781234567890")).toBe(false);
      expect(isValidIsbn(undefined as unknown as string)).toBe(false);
    });
  });

  describe("findIsbns", () => {
    const found = (t: string) => findIsbns(t).map((m) => m.text);

    test("compact, hyphenated and spaced forms, with or without a label; the range covers the number", () => {
      const t = "See ISBN 0-306-40615-2, ISBN-13: 978-0-13-110362-7 and 9780804429573 (or 0 19 853453 1).";
      const m = findIsbns(t);
      expect(m.map((x) => x.text)).toEqual(["0-306-40615-2", "978-0-13-110362-7", "9780804429573", "0 19 853453 1"]);
      expect(m[0]).toEqual({ start: t.indexOf("0-306"), end: t.indexOf("0-306") + 13, text: "0-306-40615-2", isbn13: "9780306406157", isbn10: "0306406152" });
      expect(m.map((x) => x.isbn13)).toEqual(["9780306406157", "9780131103627", "9780804429573", "9780198534532"]);
    });

    test("ISBN-13 written as prefix, hyphen, rest; X digits; 979; right after the label; at the text's ends", () => {
      expect(found("978-0306406157")).toEqual(["978-0306406157"]);
      expect(found("Order 0-8044-2957-X today")).toEqual(["0-8044-2957-X"]);
      expect(found("ISBN979-10-90636-07-1")).toEqual(["979-10-90636-07-1"]);
      expect(findIsbns("979-10-90636-07-1")[0].isbn10).toBeUndefined();
      expect(found("ISBN-10:0306406152.")).toEqual(["0306406152"]);
      expect(found("(9780306406157)")).toEqual(["9780306406157"]);
    });

    test("two numbers side by side are found separately", () => {
      expect(found("0306406152 9780131103627")).toEqual(["0306406152", "9780131103627"]);
      expect(found("0306406152, 0131103628 and 080442957X")).toEqual(["0306406152", "0131103628", "080442957X"]);
    });

    test("lookalikes aren't found: failing check digits, phone numbers, order ids, longer numbers", () => {
      // Fails the checksum
      expect(found("ISBN 0-306-40615-3 and 978-0-306-40615-8")).toEqual([]);
      // Phone numbers, however written
      expect(found("Call 555-123-4567 or (020) 7946 0958 or +1 415 555 0132")).toEqual([]);
      expect(found("Call 0306406152x")).toEqual([]);
      // A 13-digit order id with a valid EAN checksum but no book prefix, and one with the prefix but a bad checksum
      expect(found("Order 4006381333931 shipped; ref 9781234567890")).toEqual([]);
      // Inside a longer number, a word or a decimal
      expect(found("Tracking 1Z0306406152 / 103064061520 / 97803064061570 / 1.0306406152 / 12-0306406152")).toEqual([]);
      // A valid number followed by more digits after a hyphen
      expect(found("0306406152-7")).toEqual([]);
      // Wrongly grouped: mixed separators or a lone separator in an ISBN-10
      expect(found("0-306 40615-2 or 03064-06152")).toEqual([]);
      expect(found("")).toEqual([]);
    });
  });
});

describe("findTextDetails: every kind together", () => {
  const found = (t: string, kinds?: TextDetailsKind[]) => findTextDetails(t, kinds, { date: DATE }).map((m) => `${m.kind}:${m.text}`);

  test("one passage, every kind, in order", () => {
    expect(
      found(`Mail ops@example.org or +44 20 7946 0958; see www.example.org and @ops_lead. CVE-2026-0001 from 192.0.2.44, hash ${SHA256}, doi:10.5555/x.1, UPS 1Z999AA10123456784. Mast 57.0412, -3.6127 at 06:00 UTC; ISBN 978-0-306-40615-7.`),
    ).toEqual([
      "email:ops@example.org",
      "phone:+44 20 7946 0958",
      "url:www.example.org",
      "handle:@ops_lead",
      "cve:CVE-2026-0001",
      "ip:192.0.2.44",
      `hash:${SHA256}`,
      "doi:10.5555/x.1",
      "tracking:1Z999AA10123456784",
      "coordinate:57.0412, -3.6127",
      "time:06:00 UTC",
      "isbn:978-0-306-40615-7",
    ]);
  });

  test("values are normalised per kind: a place's position, a time's instant, an ISBN's 13 digits", () => {
    const [place, time, book] = findTextDetails("At 57.0412, -3.6127 by 06:00 UTC, read 0-306-40615-2.", undefined, { date: DATE });
    expect([place.value, time.value, book.value]).toEqual(["57.0412,-3.6127", "2026-11-08T06:00:00.000Z", "9780306406157"]);
  });

  test("overlaps: a link beats the DOI inside it; a dated time beats the phone-shaped date in it; a valid ISBN isn't a phone", () => {
    expect(found("https://doi.org/10.1000/xyz")).toEqual(["url:https://doi.org/10.1000/xyz"]);
    expect(found("Fallback 2026-11-09 22:00 UTC")).toEqual(["time:2026-11-09 22:00 UTC"]);
    expect(found("979-10-90636-07-1")).toEqual(["isbn:979-10-90636-07-1"]);
  });

  test("kinds limits what's returned; overlaps are settled first", () => {
    const t = "See https://doi.org/10.1000/xyz and 10.5555/abc at 06:00 UTC";
    expect(found(t, ["doi"])).toEqual(["doi:10.5555/abc"]);
    expect(found(t, ["time", "url"])).toEqual(["url:https://doi.org/10.1000/xyz", "time:06:00 UTC"]);
  });
});

/* ---------- The element ---------- */

const IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 2 2'%3E%3Crect width='2' height='2' fill='%23345'/%3E%3C/svg%3E";
const TEXT = `Incident lead: priya.natarajan@example.org (+44 20 7946 0958).
Runbook at http://legacy.example.org/soc and www.example.org/status – ping @ops_lead.
CVE-2026-0001 exploited from 192.0.2.44 and 2001:db8::7; dropper ${SHA256}; write-up doi:10.5555/example.2026.0142; disk: UPS 1Z999AA10123456784.
Mast at 57.0412, -3.6127; buoy 50°49′12″N 1°05′24″W. Read ISBN 978-0-306-40615-7 or 979-10-90636-07-1.
Rebuild at 06:00 UTC; late call 02:00 UTC. Skip v2.10, 3.40, order 9781234567890 and 07:30.`;
const KINDS = ["email", "phone", "url", "url", "handle", "cve", "ip", "ip", "hash", "doi", "tracking", "coordinate", "coordinate", "isbn", "isbn", "time", "time"];
const INFO: Record<string, TextDetailsInfo> = {
  "email:priya.natarajan@example.org": {
    name: "Priya Natarajan",
    summary: "Security operations lead, Harbour Research Institute",
    avatar: IMG,
    fields: [{ label: "Team", value: "SOC" }],
    links: [{ label: "Directory", url: "https://directory.example.org/pn" }, { label: "Bad", url: "javascript:alert(1)" }],
  },
  "handle:@ops_lead": { name: "Ops lead rota" },
  "cve:CVE-2026-0001": { title: "Example heap overflow in the badge reader firmware", severity: "critical", score: 9.8, summary: "Made-up advisory for this example.", links: [{ label: "Vendor advisory", url: "https://vendor.example.org/adv/1" }, { label: "Bad", url: "javascript:alert(1)" }] },
  "ip:192.0.2.44": { owner: "Example Hosting Ltd", asn: "AS64500", fields: [{ label: "First seen", value: "28 Oct 2026" }] },
  "tracking:1Z999AA10123456784": { status: "Out for delivery" },
  "coordinate:57.0412,-3.6127": { name: "North weather mast", kind: "Weather station", address: "Cairn ridge, Highland", elevation: 812.4, timezone: "Europe/London", image: IMG },
  "coordinate:50.8200,-1.0900": { name: "Harbour buoy 7", kind: "Navigation buoy" },
  "isbn:9780306406157": { title: "Signals and Systems", subtitle: "A primer", authors: ["Ada Moreno", "Li Wei"], publisher: "Northgate Press", year: 2019, pages: 412, cover: IMG },
};
type Calls = { kind: TextDetailsKind; value: string; signal: AbortSignal; match: TextDetailsMatch }[];
const resolver = (calls: Calls, ms = 0): TextDetailsResolver =>
  (kind, value, signal, match) => {
    calls.push({ kind, value, signal, match });
    // Places by position to four places, the rest by kind and value
    const key = kind === "coordinate" ? `coordinate:${value.split(",").map((n) => Number(n).toFixed(4)).join(",")}` : `${kind}:${value}`;
    return new Promise((res) => setTimeout(() => res(INFO[key] ?? null), ms));
  };

const make = (o: { look?: string; resolve?: TextDetailsResolver; text?: string; trigger?: string; kinds?: TextDetailsKind[] } = {}) =>
  fixture<TcTextDetails>(
    html`<tc-text-details
      style="width: 640px; margin-top: 120px"
      look=${o.look ?? "standard"}
      hover-delay="60"
      trigger=${o.trigger ?? "both"}
      locale="en-US"
      time-zone="America/New_York"
      date=${DATE}
      .kinds=${o.kinds ?? ["email", "phone", "url", "handle", "doi", "ip", "hash", "cve", "tracking", "coordinate", "time", "isbn"]}
      .text=${o.text ?? TEXT}
      .resolve=${o.resolve}
    ></tc-text-details>`,
  );
const marksOf = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-txd__mark")];
const markOf = (el: Element, kind: string, n = 0) => marksOf(el).filter((m) => m.dataset.kind === kind)[n];
const card = (el: Element) => el.querySelector<HTMLElement>(".ui-txd__pop");
const status = (el: Element) => plain(el.querySelector('[role="status"]')!.textContent);
const facts = (c: Element) => [...c.querySelectorAll(".ui-txd__fact")].map((f) => plain(f.textContent));
const links = (c: Element) => [...c.querySelectorAll<HTMLAnchorElement>(".ui-txd__link")].map((a) => a.getAttribute("href"));
const named = (c: Element) => (c.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => plain(document.getElementById(id)?.textContent)).join(" ");
const described = (m: HTMLElement) => plain(document.getElementById(m.getAttribute("aria-describedby")!)?.textContent);
const enter = (t: Element) => t.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
const leave = (t: Element) => t.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
const rightClick = (t: Element) => {
  const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
  t.dispatchEvent(e);
  return e.defaultPrevented;
};
/** Waits until a card is open and done looking up (and `check` holds on it, when given) */
const opened = async (el: TcTextDetails, check: (c: HTMLElement) => boolean = () => true) => {
  await expect
    .poll(() => {
      const c = card(el);
      return !!c && c.dataset.status !== "loading" && check(c);
    }, { timeout: 3000 })
    .toBe(true);
  await settle(el.parentElement!);
};
/** Waits until the time tooltip is placed */
const shown = async (el: TcTextDetails) => {
  await expect.poll(() => card(el)?.dataset.kind === "time" && card(el)!.hasAttribute("data-placed"), { timeout: 3000 }).toBe(true);
  return card(el)!;
};

describe("tc-text-details", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: every kind becomes a mark; lookalikes stay plain; the text is unchanged`, async () => {
      const el = await make({ look });
      expect(el.dataset.ui).toBe("txd");
      expect(el.dataset.look).toBe(look);
      expect(el.querySelector(".ui-txd__text")!.textContent).toBe(TEXT);
      expect(marksOf(el).map((m) => m.dataset.kind)).toEqual(KINDS);
      const m = markOf(el, "email");
      expect(m.tagName).toBe("BUTTON");
      expect(m.getAttribute("aria-haspopup")).toBe("dialog");
      expect(m.getAttribute("aria-expanded")).toBe("false");
      expect(described(m)).toBe("Email address details. Tab moves into them");
      expect(described(markOf(el, "cve"))).toBe("CVE details. Tab moves into them");
      expect(described(markOf(el, "coordinate"))).toBe("Place details. Tab moves into them");
      expect(described(markOf(el, "isbn"))).toBe("Book details. Tab moves into them");
      const t = markOf(el, "time");
      expect(t.tagName).toBe("TIME");
      expect(t.tabIndex).toBe(0);
      expect(t.getAttribute("datetime")).toBe("2026-11-08T06:00:00.000Z");
      expect(card(el)).toBeNull();
    });
  }

  test("all kinds by default", async () => {
    const el = await fixture<TcTextDetails>(html`<tc-text-details date=${DATE} .text=${TEXT}></tc-text-details>`);
    expect(el.kinds).toHaveLength(12);
    expect(marksOf(el).map((m) => m.dataset.kind)).toEqual(KINDS);
  });

  /* ----- Contact details ----- */

  test("hover opens an email's card after the delay: facts, what the app knows, Copy and Write email", async () => {
    const calls: Calls = [];
    const el = await make({ resolve: resolver(calls) });
    const opens: (TextDetailsMatch | null)[] = [];
    el.addEventListener("tc-open-change", (e) => opens.push((e as CustomEvent).detail.open));
    enter(markOf(el, "email"));
    await wait(20);
    await el.updateComplete;
    expect(card(el)).toBeNull();
    await opened(el);
    const c = card(el)!;
    expect(c.getAttribute("role")).toBe("dialog");
    expect(getComputedStyle(c).position).toBe("fixed");
    expect(named(c)).toBe("Email address priya.natarajan@example.org");
    expect(facts(c)).toEqual(["Mailbox priya.natarajan", "Domain example.org"]);
    expect(plain(c.querySelector(".ui-txd__name")!.textContent)).toBe("Priya Natarajan");
    expect(plain(c.querySelector(".ui-txd__summary")!.textContent)).toBe("Security operations lead, Harbour Research Institute");
    expect(plain(c.querySelector(".ui-txd__field")!.textContent)).toBe("Team SOC");
    expect(c.querySelector<HTMLImageElement>(".ui-txd__img")!.src).toContain("data:image/svg+xml");
    // Only the safe link is drawn
    expect(links(c)).toEqual(["https://directory.example.org/pn"]);
    const action = c.querySelector<HTMLAnchorElement>(".ui-txd__action")!;
    expect(plain(action.textContent)).toBe("Write email");
    expect(action.getAttribute("href")).toBe("mailto:priya.natarajan@example.org");
    expect(plain(c.querySelector(".ui-txd__copy-text")!.textContent)).toBe("Copy");
    expect(calls.map((x) => `${x.kind}:${x.value}`)).toEqual(["email:priya.natarajan@example.org"]);
    expect(calls[0].match.text).toBe("priya.natarajan@example.org");
    expect(opens.map((o) => o?.kind)).toEqual(["email"]);
    expect(status(el)).toBe("Priya Natarajan");
  });

  test("each contact kind's facts and action: phone with its country and Call; http links warned; www. opens with https; handle's server", async () => {
    const el = await make({ text: "Call +44 20 7946 0958 or (555) 010-4477. http://legacy.example.org/soc www.example.org @analyst@social.example.org" });
    const [intl, natl, http, www, handle] = marksOf(el);
    intl.focus();
    await opened(el);
    expect(facts(card(el)!)).toEqual(["Number +442079460958", "Country United Kingdom", "Type International"]);
    expect(card(el)!.querySelector(".ui-txd__action")!.getAttribute("href")).toBe("tel:+442079460958");
    natl.focus();
    await opened(el, (c) => c.dataset.kind === "phone" && named(c).includes("(555)"));
    expect(facts(card(el)!)).toEqual(["Number (555) 010-4477", "Type National – no country code"]);
    http.focus();
    await opened(el, (c) => c.dataset.kind === "url");
    expect(facts(card(el)!)).toEqual(["Site legacy.example.org", "Path /soc", "Security Not encrypted (http)"]);
    expect(card(el)!.querySelector(".ui-txd__fact[data-warn]")).not.toBeNull();
    const open = card(el)!.querySelector<HTMLAnchorElement>(".ui-txd__action")!;
    expect(open.getAttribute("href")).toBe("http://legacy.example.org/soc");
    expect(open.target).toBe("_blank");
    expect(open.rel).toBe("noopener noreferrer");
    www.focus();
    await opened(el, (c) => named(c).includes("www."));
    expect(facts(card(el)!)).toEqual(["Site example.org", "Security Opens with https (no scheme written)"]);
    handle.focus();
    await opened(el, (c) => c.dataset.kind === "handle");
    expect(facts(card(el)!)).toEqual(["Name @analyst", "Server social.example.org"]);
    expect(card(el)!.querySelector(".ui-txd__action")).toBeNull();
    expect(plain(card(el)!.querySelector(".ui-txd__msg")!.textContent)).toBe("Nothing more known.");
  });

  test("right-click opens a card pinned and stops the browser menu, on marks only; the Menu key opens it and moves in", async () => {
    const el = await make({ resolve: resolver([]), trigger: "contextmenu" });
    const m = markOf(el, "handle");
    expect(described(m)).toBe("Handle details. Enter or the Menu key opens them");
    expect(rightClick(m)).toBe(true);
    await opened(el, (c) => plain(c.querySelector(".ui-txd__name")?.textContent) === "Ops lead rota");
    leave(m);
    await wait(200);
    await el.updateComplete;
    expect(card(el)).not.toBeNull();
    expect(rightClick(el.querySelector(".ui-txd__text")!)).toBe(false);
    el.closeCard();
    await el.updateComplete;
    expect(card(el)).toBeNull();
    // Contextmenu-only: focus and hover don't open it
    const first = marksOf(el)[0];
    first.focus();
    enter(first);
    await wait(150);
    await el.updateComplete;
    expect(card(el)).toBeNull();
    await userEvent.keyboard("{ContextMenu}");
    await opened(el, (c) => c.contains(document.activeElement));
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(card(el)).toBeNull();
    expect(document.activeElement).toBe(first);
    await userEvent.keyboard("{Shift>}{F10}{/Shift}");
    await opened(el, (c) => c.contains(document.activeElement));
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;

    const hover = await make({ resolve: resolver([]), trigger: "hover" });
    expect(rightClick(marksOf(hover)[0])).toBe(false);
    await hover.updateComplete;
    expect(card(hover)).toBeNull();
  });

  test("keyboard: Tab goes into the card, Shift+Tab back, Esc closes and returns focus; Enter opens with focus inside", async () => {
    const el = await make({ resolve: resolver([]) });
    const a = markOf(el, "email");
    a.focus();
    await opened(el);
    await userEvent.keyboard("{Tab}");
    expect(card(el)!.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(a);
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(card(el)).toBeNull();
    expect(document.activeElement).toBe(a);
    await userEvent.keyboard("{Enter}");
    await opened(el, (c) => c.contains(document.activeElement));
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(document.activeElement).toBe(a);
  });

  test("a click pins a card and a second click closes it; openCard() opens one pinned without moving focus", async () => {
    const el = await make({ resolve: resolver([]) });
    const a = markOf(el, "isbn");
    a.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await opened(el);
    leave(a);
    await wait(200);
    await el.updateComplete;
    expect(card(el)).not.toBeNull();
    a.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await el.updateComplete;
    expect(card(el)).toBeNull();
    el.openCard(marksOf(el).indexOf(markOf(el, "handle")));
    await opened(el, (c) => c.dataset.kind === "handle");
    expect(document.activeElement).toBe(document.body);
    el.closeCard();
    await el.updateComplete;
    expect(card(el)).toBeNull();
  });

  test("the card stays open while the pointer moves into it, and closes when it leaves both", async () => {
    const el = await make({ resolve: resolver([]) });
    const m = markOf(el, "coordinate");
    enter(m);
    await opened(el);
    leave(m);
    await wait(60);
    enter(card(el)!);
    await wait(300);
    await el.updateComplete;
    expect(card(el)).not.toBeNull();
    leave(card(el)!);
    await expect.poll(() => card(el), { timeout: 3000 }).toBeNull();
  });

  test("cached by kind and value: the same address twice is looked up once; clearCache forgets it", async () => {
    const calls: Calls = [];
    const el = await make({ resolve: resolver(calls), text: "priya.natarajan@example.org and PRIYA.NATARAJAN@EXAMPLE.ORG, 57.0412, -3.6127 and 57.04120, -3.61270" });
    const [a, b, c, d] = marksOf(el);
    a.focus();
    await opened(el);
    b.focus();
    await opened(el);
    c.focus();
    await opened(el, (x) => x.dataset.kind === "coordinate");
    d.blur();
    d.focus();
    await opened(el, (x) => x.dataset.kind === "coordinate");
    expect(calls.map((x) => x.kind)).toEqual(["email", "coordinate"]);
    el.clearCache({ kind: "email", value: "priya.natarajan@example.org" });
    a.focus();
    await expect.poll(() => calls.length, { timeout: 3000 }).toBe(3);
  });

  test("loading, then an error with Retry, then the details; announced", async () => {
    let fail = true;
    const el = await make({ resolve: (kind, value) => new Promise<TextDetailsInfo | null>((res, rej) => setTimeout(() => (fail ? rej(new Error("offline")) : res(INFO[`${kind}:${value}`] ?? null)), 80)) });
    markOf(el, "email").focus();
    await expect.poll(() => card(el)?.dataset.status, { timeout: 3000 }).toBe("loading");
    expect(card(el)!.getAttribute("aria-busy")).toBe("true");
    expect(plain(card(el)!.textContent)).toContain("Looking up details…");
    await expect.poll(() => card(el)?.dataset.status, { timeout: 3000 }).toBe("error");
    expect(status(el)).toBe("Couldn't load the details.");
    fail = false;
    card(el)!.querySelector<HTMLButtonElement>(".ui-txd__retry")!.click();
    await expect.poll(() => card(el)?.dataset.status, { timeout: 3000 }).toBe("done");
    expect(status(el)).toBe("Priya Natarajan");
  });

  test("tc-lookup: kind, value, text and the match; respondWith() answers before the resolver; preventing without an answer means nothing known", async () => {
    const calls: Calls = [];
    const el = await make({ resolve: resolver(calls) });
    const seen: TextDetailsLookupDetail[] = [];
    el.addEventListener("tc-lookup", (e) => {
      const d = (e as CustomEvent<TextDetailsLookupDetail>).detail;
      seen.push(d);
      if (d.kind === "email") d.respondWith(Promise.resolve({ name: "From the event" }));
      else if (d.kind === "isbn") d.respondWith({ title: "A book from the event" });
      else e.preventDefault();
    });
    markOf(el, "email").focus();
    await opened(el, (c) => plain(c.querySelector(".ui-txd__name")?.textContent) === "From the event");
    markOf(el, "phone").focus();
    await opened(el, (c) => c.dataset.status === "empty");
    markOf(el, "tracking").focus();
    await opened(el, (c) => c.dataset.kind === "tracking" && c.dataset.status === "empty");
    markOf(el, "isbn").focus();
    await opened(el, (c) => named(c) === "A book from the event");
    expect(calls).toHaveLength(0);
    expect(seen.map((d) => [d.kind, d.value, d.text])).toEqual([
      ["email", "priya.natarajan@example.org", "priya.natarajan@example.org"],
      ["phone", "+442079460958", "+44 20 7946 0958"],
      ["tracking", "1Z999AA10123456784", "1Z999AA10123456784"],
      ["isbn", "9780306406157", "978-0-306-40615-7"],
    ]);
    expect(seen[2].match.kind === "tracking" && seen[2].match.carrier).toBe("UPS");
    expect(seen[3].match.kind === "isbn" && seen[3].match.isbn10).toBe("0306406152");
    expect(seen[0].signal).toBeInstanceOf(AbortSignal);
  });

  test("an answer that doesn't fit the kind counts as nothing known", async () => {
    // A book's shape for an email address: no name, summary, fields or links
    const el = await make({ resolve: () => ({ title: "Not a person" }) });
    markOf(el, "email").focus();
    await opened(el);
    expect(card(el)!.dataset.status).toBe("empty");
    expect(status(el)).toBe("Nothing more known.");
  });

  test("Copy fires a cancelable tc-copy; the action and links fire a cancelable tc-open", async () => {
    const el = await make({ resolve: resolver([]) });
    const copies: TextDetailsCopyDetail[] = [];
    const opens: TextDetailsOpenDetail[] = [];
    el.addEventListener("tc-copy", (e) => {
      copies.push((e as CustomEvent<TextDetailsCopyDetail>).detail);
      e.preventDefault();
    });
    el.addEventListener("tc-open", (e) => {
      opens.push((e as CustomEvent<TextDetailsOpenDetail>).detail);
      e.preventDefault();
    });
    markOf(el, "phone").focus();
    await opened(el);
    card(el)!.querySelector<HTMLButtonElement>(".ui-txd__copy-text")!.click();
    expect(copies).toEqual([{ text: "+44 20 7946 0958", kind: "phone", form: "value" }]);
    await el.updateComplete;
    expect(card(el)!.querySelector(".ui-txd__copy-text[data-done]")).toBeNull();
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    card(el)!.querySelector(".ui-txd__action")!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(opens).toEqual([{ kind: "phone", value: "+442079460958", url: "tel:+442079460958" }]);
  });

  /* ----- Identifiers ----- */

  test("a CVE's card: year, number, severity chip with its word and score, title, NVD and the app's safe links", async () => {
    const el = await make({ resolve: resolver([]) });
    markOf(el, "cve").focus();
    await opened(el);
    const c = card(el)!;
    expect(c.dataset.family).toBe("identifier");
    expect(named(c)).toBe("CVE CVE-2026-0001");
    expect(facts(c)).toEqual(["Year 2026", "Number 0001"]);
    const chip = c.querySelector<HTMLElement>(".ui-txd__chip")!;
    expect(chip.dataset.tone).toBe("danger");
    expect(plain(chip.textContent)).toBe("Critical 9.8 severity");
    expect(plain(c.querySelector(".ui-txd__title")!.textContent)).toBe("Example heap overflow in the badge reader firmware");
    expect(links(c)).toEqual(["https://nvd.nist.gov/vuln/detail/CVE-2026-0001", "https://www.cve.org/CVERecord?id=CVE-2026-0001", "https://vendor.example.org/adv/1"]);
    expect(status(el)).toBe("Example heap overflow in the badge reader firmware, Critical severity");
  });

  test("each identifier's facts: an address's range, owner and network; IPv6 normalised; a hash's algorithm; a DOI's link; a parcel's carrier and status", async () => {
    const el = await make({ resolve: resolver([]) });
    markOf(el, "ip").focus();
    await opened(el);
    expect(facts(card(el)!)).toEqual(["Version IPv4", "Range Reserved for documentation (192.0.2.0/24)"]);
    expect([...card(el)!.querySelectorAll(".ui-txd__field")].map((f) => plain(f.textContent))).toEqual(["Owner Example Hosting Ltd", "Network AS64500", "First seen 28 Oct 2026"]);
    markOf(el, "ip", 1).focus();
    await opened(el, (c) => named(c) === "IP address 2001:db8::7");
    expect(facts(card(el)!)).toEqual(["Version IPv6", "Range Reserved for documentation (2001:db8::/32)"]);
    markOf(el, "hash").focus();
    await opened(el, (c) => c.dataset.kind === "hash");
    expect(facts(card(el)!)).toEqual(["Algorithm SHA-256 (by length)", "Length 64 hex characters, 256 bits"]);
    expect(card(el)!.querySelector(".ui-txd__links")).toBeNull();
    markOf(el, "doi").focus();
    await opened(el, (c) => c.dataset.kind === "doi");
    expect(facts(card(el)!)).toEqual(["Prefix 10.5555", "Suffix example.2026.0142"]);
    expect(links(card(el)!)).toEqual(["https://doi.org/10.5555/example.2026.0142"]);
    markOf(el, "tracking").focus();
    await opened(el, (c) => c.dataset.kind === "tracking");
    expect(facts(card(el)!)).toEqual(["Carrier UPS"]);
    expect(plain(card(el)!.querySelector(".ui-txd__chip")!.textContent)).toBe("Out for delivery");
  });

  test("a prefix says how many addresses it covers; Copy copies the normalised value", async () => {
    const el = await make({ text: "Nets 198.51.100.0/24 and 2001:0DB8::/32" });
    const copies: TextDetailsCopyDetail[] = [];
    el.addEventListener("tc-copy", (e) => {
      copies.push((e as CustomEvent<TextDetailsCopyDetail>).detail);
      e.preventDefault();
    });
    marksOf(el)[0].focus();
    await opened(el);
    expect(facts(card(el)!)).toContain("Prefix /24 – 256 addresses");
    marksOf(el)[1].focus();
    await opened(el, (c) => named(c).includes("2001"));
    expect(facts(card(el)!)).toContain("Prefix /32 – 2^96 addresses");
    card(el)!.querySelector<HTMLButtonElement>('[aria-label="Copy IP address"]')!.click();
    expect(copies).toEqual([{ text: "2001:db8::/32", kind: "ip", form: "value" }]);
  });

  /* ----- Coordinates ----- */

  test("a place's card: the place, both notations, mapping links and Show map", async () => {
    const calls: Calls = [];
    const el = await make({ resolve: resolver(calls) });
    markOf(el, "coordinate").focus();
    await opened(el);
    const c = card(el)!;
    expect(c.dataset.kind).toBe("coordinate");
    expect(calls[0].value).toBe("57.0412,-3.6127");
    expect(calls[0].match.kind === "coordinate" && calls[0].match.latitude).toBeCloseTo(57.0412, 6);
    expect(named(c)).toBe("North weather mast");
    expect(plain(c.querySelector(".ui-txd__where")!.textContent)).toBe("Weather station · Cairn ridge, Highland");
    expect(plain(c.querySelector(".ui-txd__meta")!.textContent)).toBe("812 m above sea level · , Europe/London");
    expect(c.querySelector<HTMLImageElement>(".ui-txd__img")!.src).toContain("data:image/svg+xml");
    expect([...c.querySelectorAll(".ui-txd__form")].map((r) => plain(r.textContent))).toEqual(["Decimal 57.04120, -3.61270", "DMS 57°2′28.3″N 3°36′45.7″W"]);
    expect([...c.querySelectorAll<HTMLElement>(".ui-txd__link")].map((a) => a.dataset.provider)).toEqual(["google", "apple", "osm", "bing"]);
    expect(c.querySelector(".ui-txd__show")).not.toBeNull();
    expect(c.querySelector("iframe")).toBeNull();
    expect(status(el)).toBe("North weather mast, Weather station");
  });

  test('no place known: "Place details for …" names the card, and the coordinates still show', async () => {
    const el = await make({ text: "Drop at 38° N, 77° W" });
    marksOf(el)[0].focus();
    await opened(el);
    const c = card(el)!;
    expect(c.dataset.status).toBe("empty");
    expect(c.getAttribute("aria-label")).toBe("Place details for 38.00000, -77.00000");
    expect(plain(c.querySelector(".ui-txd__msg")!.textContent)).toBe("Nothing more known.");
    expect(c.querySelectorAll(".ui-txd__form")).toHaveLength(2);
  });

  test("Show map loads the embed only when pressed; it's sandboxed and resets for the next place; embed off hides it", async () => {
    const el = await make({ resolve: resolver([]) });
    expect(el.embedSrc).toContain("openstreetmap.org/export/embed.html");
    el.embedSrc = el.embedSrc.replace(/^https:\/\/[^/]+/, "https://maps.example.invalid");
    markOf(el, "coordinate").focus();
    await opened(el);
    expect(document.querySelector("iframe")).toBeNull();
    expect(plain(card(el)!.querySelector(".ui-txd__map-note")!.textContent)).toBe("Loads from maps.example.invalid");
    card(el)!.querySelector<HTMLButtonElement>(".ui-txd__show")!.click();
    await el.updateComplete;
    const f = card(el)!.querySelector("iframe")!;
    expect(f.src).toContain("maps.example.invalid/export/embed.html");
    expect(f.src).toContain("marker=57.041200,-3.612700");
    expect(f.getAttribute("sandbox")).toBe("allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    expect(f.title).toBe("Map of North weather mast");
    markOf(el, "coordinate", 1).focus();
    await opened(el, (c) => named(c) === "Harbour buoy 7");
    expect(card(el)!.querySelector("iframe")).toBeNull();
    el.embed = "off";
    await el.updateComplete;
    expect(card(el)!.querySelector(".ui-txd__show")).toBeNull();
    el.providers = [];
    await el.updateComplete;
    expect(card(el)!.querySelector(".ui-txd__link")).toBeNull();
  });

  test("Copy on a place fires tc-copy with the notation; Open in fires tc-open with the provider", async () => {
    const el = await make({ resolve: resolver([]) });
    const copies: TextDetailsCopyDetail[] = [];
    const opens: TextDetailsOpenDetail[] = [];
    el.addEventListener("tc-copy", (e) => {
      copies.push((e as CustomEvent<TextDetailsCopyDetail>).detail);
      e.preventDefault();
    });
    el.addEventListener("tc-open", (e) => {
      opens.push((e as CustomEvent<TextDetailsOpenDetail>).detail);
      e.preventDefault();
    });
    markOf(el, "coordinate", 1).focus();
    await opened(el);
    card(el)!.querySelector<HTMLButtonElement>('[aria-label="Copy DMS"]')!.click();
    card(el)!.querySelector<HTMLButtonElement>('[aria-label="Copy decimal"]')!.click();
    expect(copies).toEqual([
      { text: "50°49′12.0″N 1°5′24.0″W", kind: "coordinate", form: "dms" },
      { text: "50.82000, -1.09000", kind: "coordinate", form: "decimal" },
    ]);
    const link = card(el)!.querySelector<HTMLAnchorElement>('.ui-txd__link[data-provider="osm"]')!;
    expect(link.target).toBe("_blank");
    expect(link.rel).toBe("noopener noreferrer");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(opens).toHaveLength(1);
    expect(opens[0].provider?.id).toBe("osm");
    expect(opens[0].url).toBe(link.href);
    expect(opens[0].kind).toBe("coordinate");
  });

  /* ----- ISBNs ----- */

  test("an ISBN's card shows the book and both forms; a 979 number has no ISBN-10", async () => {
    const calls: Calls = [];
    const el = await make({ resolve: resolver(calls) });
    markOf(el, "isbn").focus();
    await opened(el);
    const c = card(el)!;
    expect(calls.map((x) => x.value)).toEqual(["9780306406157"]);
    expect(named(c)).toBe("Signals and Systems: A primer");
    expect(plain(c.querySelector(".ui-txd__where")!.textContent)).toBe("Ada Moreno, Li Wei");
    expect(plain(c.querySelector(".ui-txd__info .ui-txd__meta")!.textContent)).toBe("Northgate Press · , 2019 · , 412 pages");
    expect(c.querySelector<HTMLImageElement>(".ui-txd__img")!.src).toContain("data:image/svg+xml");
    expect([...c.querySelectorAll(".ui-txd__form")].map((r) => plain(r.textContent))).toEqual(["ISBN-13 9780306406157", "ISBN-10 0306406152"]);
    expect(status(el)).toBe("Signals and Systems, by Ada Moreno, Li Wei");
    markOf(el, "isbn", 1).focus();
    await opened(el, (x) => x.dataset.status === "empty");
    const d = card(el)!;
    expect(d.getAttribute("aria-label")).toBe("Book details for ISBN 9791090636071");
    expect(d.querySelector(".ui-txd__cover[data-empty]")).not.toBeNull();
    expect([...d.querySelectorAll(".ui-txd__form")].map((r) => plain(r.textContent))).toEqual(["ISBN-13 9791090636071", "ISBN-10 None – a 979 ISBN has no ISBN-10"]);
    expect(d.querySelectorAll(".ui-txd__copy")).toHaveLength(1);
    el.notFoundText = "Not in the catalogue";
    await el.updateComplete;
    expect(plain(card(el)!.querySelector(".ui-txd__msg")!.textContent)).toBe("Not in the catalogue");
  });

  test("Copy on an ISBN fires tc-copy with the form", async () => {
    const el = await make({ text: "Read 0-8044-2957-X." });
    const seen: TextDetailsCopyDetail[] = [];
    el.addEventListener("tc-copy", (e) => {
      seen.push((e as CustomEvent<TextDetailsCopyDetail>).detail);
      e.preventDefault();
    });
    marksOf(el)[0].focus();
    await opened(el);
    card(el)!.querySelector<HTMLButtonElement>('[aria-label="Copy ISBN-10"]')!.click();
    card(el)!.querySelector<HTMLButtonElement>('[aria-label="Copy ISBN-13"]')!.click();
    expect(seen).toEqual([
      { text: "080442957X", kind: "isbn", form: "isbn10" },
      { text: "9780804429573", kind: "isbn", form: "isbn13" },
    ]);
  });

  /* ----- Times ----- */

  test("each time is described by its local time, with the date when written or when the day changes", async () => {
    const el = await make({ text: "Rebuild at 06:00 UTC; fallback 2026-11-09 22:00 UTC; late call 02:00 UTC." });
    const ms = marksOf(el);
    expect(described(ms[0])).toBe("Your local time: 1:00 AM EST");
    expect(described(ms[1])).toBe("Your local time: 5:00 PM EST, Monday, November 9");
    expect(described(ms[2])).toBe("Your local time: 9:00 PM EST, Saturday, November 7, the day before");
  });

  test("focus opens a time's tooltip; Escape closes it; tc-open-change says which", async () => {
    const el = await make({ resolve: resolver([]) });
    const seen: (string | null)[] = [];
    el.addEventListener("tc-open-change", (e) => seen.push((e as CustomEvent).detail.open?.text ?? null));
    const m = markOf(el, "time");
    m.focus();
    const t = await shown(el);
    expect(plain(t.textContent)).toBe("Your local time 1:00 AM EST");
    expect(t.getAttribute("role")).toBe("tooltip");
    expect(m.hasAttribute("data-open")).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => card(el)).toBeNull();
    expect(document.activeElement).toBe(m);
    expect(seen).toEqual(["06:00 UTC", null]);
  });

  test("the tooltip and the dialog cards share one element: moving between a time and a place switches cleanly", async () => {
    const el = await make({ resolve: resolver([]) });
    markOf(el, "time", 1).focus();
    const t = await shown(el);
    expect(plain(t.querySelector(".ui-txd__date")!.textContent)).toBe("Saturday, November 7 · The day before");
    // Above the mark as a tooltip
    expect(t.dataset.side).toBe("top");
    markOf(el, "coordinate").focus();
    await opened(el, (c) => c.dataset.kind === "coordinate");
    expect(card(el)!.getAttribute("role")).toBe("dialog");
    await expect.poll(() => card(el)!.dataset.side).toBe("bottom");
    // Tab goes into a dialog card…
    await userEvent.keyboard("{Tab}");
    expect(card(el)!.contains(document.activeElement)).toBe(true);
    // …and back on a time the tooltip returns
    markOf(el, "time").focus();
    expect(plain((await shown(el)).querySelector(".ui-txd__time")!.textContent)).toBe("1:00 AM EST");
  });

  test("in the zone it was written in: “Your time zone too”, and no date line; timeLabels and locale reword it", async () => {
    const el = await fixture<TcTextDetails>(html`<tc-text-details locale="en-US" time-zone="UTC" date=${DATE} text="At 06:00 UTC."></tc-text-details>`);
    marksOf(el)[0].focus();
    const t = await shown(el);
    expect(plain(t.querySelector(".ui-txd__time")!.textContent)).toBe("6:00 AM UTC");
    expect(t.querySelector(".ui-txd__same")).not.toBeNull();
    expect(t.querySelector(".ui-txd__date")).toBeNull();
    const de = await fixture<TcTextDetails>(
      html`<tc-text-details locale="de-DE" time-zone="Europe/Berlin" date=${DATE} .timeLabels=${{ yours: "Bei dir", before: "Am Vortag" }} text="Um 23:30 EST."></tc-text-details>`,
    );
    expect(described(marksOf(de)[0])).toBe("Bei dir: 05:30 MEZ, Montag, 9. November, the next day");
  });

  test("now picks today when no date is given; text changing under an open card closes it", async () => {
    const el = await fixture<TcTextDetails>(html`<tc-text-details locale="en-US" time-zone="UTC" .now=${Date.UTC(2026, 0, 15, 12)} text="At 06:00 UTC."></tc-text-details>`);
    expect(marksOf(el)[0].getAttribute("datetime")).toBe("2026-01-15T06:00:00.000Z");
    marksOf(el)[0].focus();
    await shown(el);
    el.text = "Nothing to see here.";
    await settle(el);
    expect(card(el)).toBeNull();
    expect(marksOf(el)).toHaveLength(0);
  });

  /* ----- Changes and lifecycle ----- */

  test("kinds limits the marks; a change that removes the open card's match closes it with tc-open-change(null)", async () => {
    const el = await make({ resolve: resolver([]) });
    const changes: (string | null)[] = [];
    el.addEventListener("tc-open-change", (e) => changes.push((e as CustomEvent).detail.open?.kind ?? null));
    markOf(el, "email").focus();
    await opened(el);
    el.kinds = ["phone", "handle", "time"];
    await el.updateComplete;
    expect(marksOf(el).map((m) => m.dataset.kind)).toEqual(["phone", "handle", "time", "time"]);
    expect(card(el)).toBeNull();
    expect(changes).toEqual(["email", null]);
  });

  test("leaving the page aborts a lookup in flight; back with the card open, it asks again", async () => {
    const calls: Calls = [];
    const el = await make({ resolve: resolver(calls, 200) });
    markOf(el, "email").focus();
    await wait(30);
    const host = el.parentElement!;
    el.remove();
    expect(calls[0].signal.aborted).toBe(true);
    host.append(el);
    await opened(el, (c) => plain(c.querySelector(".ui-txd__name")?.textContent) === "Priya Natarajan");
    expect(calls).toHaveLength(2);
    expect(calls[1].signal.aborted).toBe(false);
  });

  test("the wrapper: resolve, onCopy (false stops the clipboard write) and onOpenChange; a parent re-render keeps the cache", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const rootEl = createRoot(host);
    const calls: Calls = [];
    const copies: string[] = [];
    const opens: (string | null)[] = [];
    const resolve = resolver(calls);
    let rerender: (n: number) => void = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      rerender = setN;
      return React.createElement(TextDetails, {
        text: TEXT,
        className: `n${n}`,
        resolve,
        hoverDelay: 60,
        date: DATE,
        onCopy: (text: string) => (copies.push(text), false),
        onOpenChange: (m: TextDetailsMatch | null) => opens.push(m?.value ?? null),
      });
    }
    await act(async () => rootEl.render(React.createElement(App)));
    await settle();
    const el = host.querySelector<TcTextDetails>("tc-text-details")!;
    markOf(el, "email").focus();
    await act(async () => opened(el));
    card(el)!.querySelector<HTMLButtonElement>(".ui-txd__copy-text")!.click();
    expect(copies).toEqual(["priya.natarajan@example.org"]);
    expect(opens).toEqual(["priya.natarajan@example.org"]);
    await act(async () => rerender(1));
    await settle();
    markOf(el, "email").blur();
    markOf(el, "email").focus();
    await act(async () => opened(el));
    expect(calls).toHaveLength(1);
    await act(async () => rootEl.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe: no violations in either look, with details, an error, nothing known and a time open (${theme})`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style=${`padding-top: 120px;${theme === "dark" ? " background: #0e0e10; color-scheme: dark" : ""}`}>
        <tc-text-details hover-delay="0" date=${DATE} locale="en-US" time-zone="America/New_York" .text=${TEXT} .resolve=${resolver([])}></tc-text-details>
        <tc-text-details hover-delay="0" look="clean" date=${DATE} .text=${TEXT} .resolve=${() => Promise.reject(new Error("down"))}></tc-text-details>
        <tc-text-details hover-delay="0" look="clean" date=${DATE} .text=${TEXT}></tc-text-details>
        <tc-text-details hover-delay="0" date=${DATE} locale="en-US" time-zone="America/New_York" .text=${TEXT}></tc-text-details>
      </div>`);
      const els = [...wrap.querySelectorAll<TcTextDetails>("tc-text-details")];
      const at = (el: TcTextDetails, kind: string) => marksOf(el).indexOf(markOf(el, kind));
      els[0].openCard(at(els[0], "cve"));
      els[1].openCard(at(els[1], "email"));
      els[2].openCard(at(els[2], "coordinate"));
      els[3].openCard(at(els[3], "time"));
      await expect.poll(() => els.map((el) => card(el)?.dataset.status ?? card(el)?.dataset.kind), { timeout: 3000 }).toEqual(["done", "error", "empty", "time"]);
      await settle(wrap);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
