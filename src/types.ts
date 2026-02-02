/** Parsed GitHub repository owner and name. */
export interface RepoInfo {
  owner: string;
  repo: string;
}

/** Commit and its parent SHA. */
export interface CommitAndParent {
  sha: string;
  parentSha: string;
  message: string;
}

/** Single file from GitHub compare API. */
export interface CompareFile {
  filename: string;
  status: string;
  patch?: string;
}

/** File content at two different commits. */
export interface FileContentDiff {
  filename: string;
  status: string;
  previousFileContent: string | null;
  currentFileContent: string | null;
}

/** Structured test diff for LLM. */
export interface TestDiffSummary {
  added: string[];
  removed: string[];
  modified: Array<{ filename: string; patch: string }>;
}

/** Options for generating impact summary. */
export interface ImpactSummaryOptions {
  added: string[];
  removed: string[];
  modified: Array<{ filename: string; patch: string }>;
  commitMessage?: string;
}
