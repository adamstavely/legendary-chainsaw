"use client";

export {
  BranchSwitcher,
  ChatHistory,
  ConsolePanel,
  DiffViewer,
  FileTree,
  PreviewFrame,
  ProblemList,
  ProcessList,
  PullRequest,
  SearchResults,
  SegmentedControl,
  SessionPanel,
  SubagentList,
  Terminal,
  fileTreeFromPaths,
  type BranchItem,
  type ChatConversation,
  type ConsoleEntry,
  type DiffFile,
  type DiffViewerProps,
  type FileTreeNode,
  type FileTreeProps,
  type ProblemItem,
  type ProcessItem,
  type SearchResultsFile,
  type SegmentOption,
  type SessionPanelLabels,
  type SessionPanelProps,
  type SessionPanelSection,
  type SessionPanelSectionOpen,
  type SessionPanelSectionsChange,
  type SessionPanelSubagentChange,
  type Subagent,
  type TerminalProps,
} from "@adamstavely/trenchcoat/react";

/*
 * Session Panel – the side panel of a working session: tools, where it runs, how full its context is, its connectors,
 * outputs, the subagents it started (a SubagentList) and its background tasks, and the changes it has made. The block is the <tc-session-panel> element through
 * `@adamstavely/trenchcoat/react`, with the views its tool buttons can open: ChatHistory (grouped by status), Terminal, DiffViewer, PreviewFrame,
 * FileTree, SearchResults, ProblemList, ProcessList, PullRequest and BranchSwitcher, plus a ConsolePanel under the
 * preview. The look follows the nearest
 * <LookProvider>, or the `look` prop.
 */
