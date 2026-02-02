import type { CompareFile, TestDiffSummary } from "./types.ts";

/** Path predicates that indicate a test file. */
const TEST_PATTERNS: Array<(path: string) => boolean> = [
  (path) => path.includes(".spec."),
  (path) => path.includes(".test."),
  (path) => path.startsWith("tests/"),
  (path) => path.includes("/tests/"),
  (path) => path.includes("__tests__"),
];

function isTestFile(filename: string): boolean {
  return TEST_PATTERNS.some((fn) => fn(filename));
}

export function filterTestFiles(files: CompareFile[]): CompareFile[] {
  return files.filter((f) => isTestFile(f.filename));
}

export function buildTestDiffSummary(testFiles: CompareFile[]): TestDiffSummary {
  const added: string[] = [];
  const removed: string[] = [];
  const modified: Array<{ filename: string; patch: string }> = [];

  for (const f of testFiles) {
    if (f.status === "added") {
      added.push(f.filename);
    } else if (f.status === "removed") {
      removed.push(f.filename);
    } else if (f.status === "modified" && f.patch) {
      modified.push({ filename: f.filename, patch: f.patch });
    } else if (f.status === "modified") {
      modified.push({ filename: f.filename, patch: "(no patch)" });
    }
  }

  return { added, removed, modified };
}
