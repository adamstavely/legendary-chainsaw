import * as React from "react";
import { type TeamInviteAvatar } from "../team-invite";
import { RawTeamInvite } from "./raw/team-invite";

export type { TeamInviteAvatar } from "../team-invite";

export type TeamInviteProps = Omit<React.ComponentProps<typeof RawTeamInvite>, "children" | "look" | "avatars"> & {
  /** The two teammates that are already connected, then the one being invited */
  avatars: [TeamInviteAvatar, TeamInviteAvatar, TeamInviteAvatar];
};
/** A third teammate is dragged into the empty slot and joins the team */
export function TeamInvite(props: TeamInviteProps) {
  return React.createElement(RawTeamInvite, props);
}
