/*
 * Progress Tracker's own styles – both looks, the bar, the checks and the rows. The element passes its \`ui\` prefix
 * ("progress"); the parts added by groups, actions and Minimize / Close are in progress-steps.ts.
 */

export const progressCss = (p: string) => /* css */ `
/* Colors and motion as variables – override them on [data-ui="${p}"] (see Theming in the docs) */
[data-ui="${p}"] {
  box-sizing: border-box;
  width: 100%;
  font-family: var(--tc-font-sans);
  color: var(--tc-text-primary);
  -webkit-font-smoothing: antialiased;
  animation: ui-${p}-in var(--tc-duration-slowest) var(--tc-ease-move) both;
}
:where([data-look="standard"], [data-look="standard"] *)[data-ui="${p}"] {
  /* The sweep of light over the dark (light, in the dark theme) bar */
  --tc-progress-tracker-shine: light-dark(rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0.7));
  max-width: 360px;
  /* A gray tray: the header on it, the white card below */
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-surface-tray);
}
:where([data-look="clean"], [data-look="clean"] *)[data-ui="${p}"] {
  /* The light band over the blue bar is pure white in the dark theme */
  --tc-progress-tracker-shine: light-dark(rgba(255, 255, 255, 0.82), #ffffff);
  container-type: inline-size;
  max-width: 340px;
  /* One white card – the header is its first row */
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-card-shadow);
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-regular);
  line-height: var(--tc-line-height-normal);
  text-align: left;
}
/* fit: "wide" for a page column, "fill" for whatever holds it */
[data-ui="${p}"][fit="wide"] { max-width: 560px; }
[data-ui="${p}"][fit="fill"] { max-width: none; }
[data-ui="${p}"] *,
[data-ui="${p}"] *::before,
[data-ui="${p}"] *::after {
  box-sizing: border-box;
}
:where([data-ui="${p}"]) button {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  cursor: pointer;
}
/* The body: the white card on the tray in Standard; in Clean the rows under the header */
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__body {
  padding: var(--tc-space-4) var(--tc-space-4) var(--tc-space-3-5);
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-on-tray);
  box-shadow: var(--tc-card-shadow);
}
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__body { padding: 0 var(--tc-space-1-5) var(--tc-space-1-5); }
/* In the header's aside: a quiet counter and – with autoPlay – Pause / Play */
.ui-${p}__count {
  color: var(--tc-text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__count { font-size: var(--tc-font-size-lg); }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__count { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); }
/* The number rolls in from below whenever it changes */
.ui-${p}__digit {
  display: inline-block;
  animation: ui-${p}-roll var(--tc-duration-slowest) var(--tc-ease-move);
}
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__digit { color: var(--tc-text-primary); }
/* Pause / Play: a ghost icon button, like Button's */
.ui-${p}__play {
  flex: none;
  display: inline-grid;
  place-items: center;
  align-self: center;
  width: var(--tc-control-h-sm);
  height: var(--tc-control-h-sm);
  margin: calc(var(--tc-control-h-sm) / -4) calc(var(--tc-control-h-sm) / -4) calc(var(--tc-control-h-sm) / -4) 0;
  border-radius: var(--tc-control-radius-sm);
  color: var(--tc-action-ghost-fg);
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-${p}__play:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-${p}__play:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-${p}__play svg { display: block; }
/* The bar: the meter recipe – ink in Standard (like its checks), the accent in Clean */
.ui-${p}__bar {
  position: relative;
  border-radius: var(--tc-meter-radius);
  background: var(--tc-meter-track);
  overflow: hidden;
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__bar { height: var(--tc-meter-h-hero); margin: var(--tc-space-1) var(--tc-space-1-5) var(--tc-space-3); }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__bar { height: var(--tc-meter-h); margin: 0 var(--tc-space-2-5) var(--tc-space-2); }
.ui-${p}__fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  transform-origin: 0 50%;
  overflow: hidden;
  transition: transform calc(2 * var(--tc-duration-slowest)) var(--tc-ease-move);
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__fill { background: var(--tc-surface-inverse); }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__fill { background: var(--tc-meter-fill); }
/* A shine runs once each time progress grows – it moves with transform (composited) */
.ui-${p}__shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 30%, var(--tc-progress-tracker-shine) 50%, transparent 70%);
  transform: translateX(100%);
  animation: ui-${p}-shine calc(2 * var(--tc-duration-reveal)) var(--tc-ease-decelerate) both;
}
.ui-${p}__list {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__list { gap: var(--tc-space-0-5); }
/* On mount the card settles in, then the rows fade up one after another */
.ui-${p}__list > li {
  position: relative;
  animation: ui-${p}-row-in var(--tc-duration-reveal) var(--tc-ease-move) both;
}
.ui-${p}__step {
  display: flex;
  align-items: center;
  width: 100%;
  background: transparent;
  text-align: left;
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__step {
  gap: var(--tc-space-3);
  padding: var(--tc-space-2) var(--tc-space-1-5);
  border-radius: var(--tc-radius-xl);
  font-size: var(--tc-font-size-lg-plus);
  line-height: var(--tc-line-height-relaxed);
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__step {
  gap: var(--tc-space-2-5);
  padding: var(--tc-space-1-5) var(--tc-space-2-5);
  border-radius: var(--tc-radius-sm);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  transition: background-color var(--tc-duration-instant) var(--tc-ease-decelerate);
}
button.ui-${p}__step:not([aria-disabled="true"]):hover {
  background: var(--tc-fill-hover);
}
/* A disabled step: dimmed, no hover, still reachable */
.ui-${p}__step[aria-disabled="true"] { cursor: not-allowed; color: var(--tc-text-disabled); }
.ui-${p}__step[aria-disabled="true"] .ui-${p}__check { opacity: 0.6; }
/* A status row (read only) isn't a control */
div.ui-${p}__step { cursor: default; }
/* Rows sit edge to edge: the ring is drawn inside the row so it never overlaps its neighbour */
.ui-${p}__step:focus-visible {
  outline: var(--tc-focus-outline);
  outline-offset: calc(-1 * var(--tc-focus-ring-width));
}
/* Checkbox: the ring fills and pops, then the tick draws itself. The unchecked ring is a control edge (≥ 3:1) */
.ui-${p}__check {
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: transparent;
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__check {
  width: 20px;
  height: 20px;
  border: 1.5px solid var(--tc-border-control);
  transition:
    background-color var(--tc-duration-base) var(--tc-ease-move),
    border-color var(--tc-duration-base) var(--tc-ease-move);
}
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__check {
  width: 16px;
  height: 16px;
  box-shadow: inset 0 0 0 1px var(--tc-border-control);
  transition:
    background-color var(--tc-duration-base) var(--tc-ease-move),
    box-shadow var(--tc-duration-base) var(--tc-ease-move);
}
.ui-${p}__check svg {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset var(--tc-duration-quick) var(--tc-ease-in);
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__check svg { width: 14px; height: 14px; stroke: var(--tc-text-on-inverse); stroke-width: 2.4; }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__check svg { width: 12px; height: 12px; stroke: var(--tc-text-on-accent); stroke-width: 2.2; }
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__step[data-status="done"] .ui-${p}__check {
  background: var(--tc-surface-inverse);
  border-color: var(--tc-surface-inverse);
  animation: ui-${p}-pop var(--tc-duration-slowest) var(--tc-ease-move);
}
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__step[data-status="done"] .ui-${p}__check {
  background: var(--tc-accent);
  box-shadow: inset 0 0 0 1px transparent;
  animation: ui-${p}-pop-clean var(--tc-duration-slowest) var(--tc-ease-move);
}
.ui-${p}__step[data-status="done"] .ui-${p}__check svg {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-fast);
}
/* Label: wraps instead of clipping (nothing is lost at narrow widths), grays out while a line strikes through it */
.ui-${p}__label {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  transition: color var(--tc-duration-slow) var(--tc-ease-standard);
}
.ui-${p}__label > span {
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
  transition: background-size var(--tc-duration-slower) var(--tc-ease-move);
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__label > span { background: linear-gradient(currentColor, currentColor) 0 58% / 0% 1.5px no-repeat; }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__label > span { background: linear-gradient(var(--tc-text-disabled), var(--tc-text-disabled)) 0 60% / 0% 1px no-repeat; }
.ui-${p}__step[data-status="done"] .ui-${p}__label {
  color: var(--tc-text-muted);
}
.ui-${p}__step[data-status="done"] .ui-${p}__label > span { transition: background-size var(--tc-duration-slowest) var(--tc-ease-move) var(--tc-duration-base); }
[data-ui="${p}"]:not([done-style="plain"]) :where([data-look="standard"], [data-look="standard"] *).ui-${p}__step[data-status="done"] .ui-${p}__label > span:first-child { background-size: 100% 1.5px; }
[data-ui="${p}"]:not([done-style="plain"]) :where([data-look="clean"], [data-look="clean"] *).ui-${p}__step[data-status="done"] .ui-${p}__label > span:first-child { background-size: 100% 1px; }
/* Failed: a red ring with a cross; pending: a ring with a turning arc. Both say so in words after the label */
.ui-${p}__step[data-status="failed"] .ui-${p}__check { border-color: var(--tc-status-danger-solid); box-shadow: inset 0 0 0 1px var(--tc-status-danger-solid); }
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__step[data-status="failed"] .ui-${p}__check { box-shadow: none; }
.ui-${p}__step[data-status="failed"] .ui-${p}__check svg { stroke: var(--tc-status-danger-fg); stroke-dashoffset: 0; }
.ui-${p}__step[data-status="pending"] .ui-${p}__check::after {
  content: "";
  position: absolute;
  inset: -1.5px;
  border: 1.5px solid transparent;
  border-top-color: var(--tc-accent);
  border-radius: 50%;
  animation: ui-${p}-spin var(--tc-duration-slowest) linear infinite;
}
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__step[data-status="pending"] .ui-${p}__check::after { inset: 0; border-width: 1px; }
.ui-${p}__state {
  margin-left: var(--tc-space-2);
  font-size: var(--tc-font-size-sm);
  font-weight: var(--tc-font-weight-medium);
  white-space: nowrap;
}
.ui-${p}__step[data-status="failed"] .ui-${p}__state { color: var(--tc-status-danger-fg); }
.ui-${p}__step[data-status="pending"] .ui-${p}__state { color: var(--tc-text-muted); }
.ui-${p}__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.ui-${p}__icon {
  flex: none;
  display: grid;
  place-items: center;
  transition: opacity var(--tc-duration-slow) var(--tc-ease-standard);
}
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__icon { width: 18px; height: 18px; }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__icon { width: 16px; height: 16px; color: var(--tc-icon-muted); }
.ui-${p}__icon > svg {
  width: 100%;
  height: 100%;
}
.ui-${p}__step[data-status="done"] .ui-${p}__icon {
  opacity: 0.45;
}
@keyframes ui-${p}-pop {
  0% { transform: scale(0.9); }
  60% { transform: scale(1.06); }
  100% { transform: scale(1); }
}
/* Touch screens: taller rows */
@media (pointer: coarse) {
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__step {
    padding-top: var(--tc-space-2-5);
    padding-bottom: var(--tc-space-2-5);
}
}
/* Narrow cards: a little less inset */
@container (max-width: 300px) {
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__bar { margin-left: var(--tc-space-2); margin-right: var(--tc-space-2); }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__step { padding-left: var(--tc-space-2); padding-right: var(--tc-space-2); }
}
@keyframes ui-${p}-pop-clean {
  0% { transform: scale(0.9); }
  60% { transform: scale(1.08); }
  100% { transform: scale(1); }
}
@keyframes ui-${p}-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
@keyframes ui-${p}-row-in {
  from {
    opacity: 0;
    filter: blur(3px);
    transform: translateY(8px);
  }
}
@keyframes ui-${p}-roll {
  from { opacity: 0; transform: translateY(60%); }
  to { opacity: 1; transform: none; }
}
@keyframes ui-${p}-spin {
  to { transform: rotate(1turn); }
}
@keyframes ui-${p}-shine {
  from { transform: translateX(100%); opacity: 1; }
  to { transform: translateX(-100%); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="${p}"],
  [data-ui="${p}"] *,
  [data-ui="${p}"] *::before,
  [data-ui="${p}"] *::after {
    animation: none !important;
    transition-duration: 1ms !important;
    transition-delay: 0ms !important;
  }
}
`;
