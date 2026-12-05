import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcTextDetails, type TextDetailsCopyDetail, type TextDetailsKind, type TextDetailsLookupDetail, type TextDetailsMatch, type TextDetailsOpenChange, type TextDetailsOpenDetail } from "../text-details";
import { h } from "./internal";

export type {
  Coordinate,
  CoordinateEmbed,
  CoordinateMatch,
  CoordinateNotation,
  CoordinatePlace,
  EntityInfo,
  EntityKind,
  EntityMatch,
  FindTimesOptions,
  IdentifierInfo,
  IdentifierKind,
  IdentifierMatch,
  IdentifierSeverity,
  IpRange,
  IsbnBook,
  IsbnMatch,
  IsbnParts,
  TextDetailsCopyDetail,
  TextDetailsInfo,
  TextDetailsKind,
  TextDetailsLookupDetail,
  TextDetailsMatch,
  TextDetailsOpenChange,
  TextDetailsOpenDetail,
  TextDetailsResolver,
  TextDetailsTrigger,
  TimeDetailsLabels,
  TimeMatch,
} from "../text-details";
export {
  defaultEntityKindLabels,
  defaultIdentifierKindLabels,
  defaultTextDetailsKindLabels,
  defaultTimeDetailsLabels,
  entityKinds,
  findCoordinates,
  findEntities,
  findIdentifiers,
  findIsbns,
  findTextDetails,
  findTimes,
  identifierKinds,
  ipRange,
  isValidIsbn,
  parseCoordinate,
  parseIsbn,
  phoneCountry,
  textDetailsKinds,
  timeZoneAbbreviations,
} from "../text-details";

const RawTextDetails = createComponent({
  tagName: "tc-text-details",
  elementClass: TcTextDetails,
  react: React,
  events: {
    onTcLookup: "tc-lookup" as EventName<CustomEvent<TextDetailsLookupDetail>>,
    onTcCopy: "tc-copy" as EventName<CustomEvent<TextDetailsCopyDetail>>,
    onTcOpen: "tc-open" as EventName<CustomEvent<TextDetailsOpenDetail>>,
    onTcOpenChange: "tc-open-change" as EventName<CustomEvent<TextDetailsOpenChange>>,
  },
});
type RawProps = React.ComponentProps<typeof RawTextDetails>;
type Wrapped = "onTcLookup" | "onTcCopy" | "onTcOpen" | "onTcOpenChange" | "onCopy" | "children";
export type TextDetailsProps = Omit<RawProps, Wrapped> & {
  /** Called when a card needs details; call `detail.respondWith(details | promise)` to answer, or use `resolve` instead */
  onLookup?: (detail: TextDetailsLookupDetail, event: CustomEvent<TextDetailsLookupDetail>) => void;
  /** Called when Copy is pressed, with the text, its kind and form ("value", "decimal", "dms", "isbn13", "isbn10"); return false to stop the component writing to the clipboard itself */
  onCopy?: (text: string, kind: TextDetailsKind, form: string) => boolean | void;
  /** Called before a link in the card opens (Write email, Call, Open, doi.org, a map, the app's links); return false to handle it yourself */
  onOpenLink?: (detail: TextDetailsOpenDetail) => boolean | void;
  /** Called with what the open card is for, or null when it closed */
  onOpenChange?: (open: TextDetailsMatch | null) => void;
};

/** Contact details, identifiers, coordinates, ISBNs and times in text, marked: hover, focus or right-click one for its card – what it is, Copy, links and what the app knows */
export function TextDetails({ onLookup, onCopy, onOpenLink, onOpenChange, ...props }: TextDetailsProps) {
  return h(RawTextDetails, {
    ...props,
    onTcLookup: (e: CustomEvent<TextDetailsLookupDetail>) => onLookup?.(e.detail, e),
    onTcCopy: (e: CustomEvent<TextDetailsCopyDetail>) => {
      if (onCopy?.(e.detail.text, e.detail.kind, e.detail.form) === false) e.preventDefault();
    },
    onTcOpen: (e: CustomEvent<TextDetailsOpenDetail>) => {
      if (onOpenLink?.(e.detail) === false) e.preventDefault();
    },
    onTcOpenChange: (e: CustomEvent<TextDetailsOpenChange>) => onOpenChange?.(e.detail.open),
  });
}
