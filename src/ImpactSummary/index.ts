import ChangeFinderNode from "../ChangeFinder/index.ts";
import type { TestChange } from "../ChangeFinder/schema.ts";

export interface FileContentChange {
  fileName: string;
  previousContent: string;
  currentContent: string;
}

interface TestChangeWithFile extends TestChange {
  filePath: string;
}

function buildSummaryStatement(added: number, removed: number, modified: number): string {
  const parts: string[] = [];

  if (added > 0) {
    parts.push(`adds ${added} new test${added > 1 ? "s" : ""}`);
  }
  if (removed > 0) {
    parts.push(`removes ${removed} test${removed > 1 ? "s" : ""}`);
  }
  if (modified > 0) {
    parts.push(`modifies ${modified} test${modified > 1 ? "s" : ""}`);
  }

  if (parts.length === 0) {
    return "This commit has no test changes.";
  }

  if (parts.length === 1) {
    return `This commit ${parts[0]}.`;
  }

  if (parts.length === 2) {
    return `This commit ${parts[0]} and ${parts[1]}.`;
  }

  const lastPart = parts.pop();
  return `This commit ${parts.join(", ")}, and ${lastPart}.`;
}

function getActionVerb(changeType: "ADDED" | "MODIFIED" | "DELETED"): string {
  switch (changeType) {
    case "ADDED":
      return "added";
    case "MODIFIED":
      return "modified";
    case "DELETED":
      return "deleted";
  }
}

export async function generateImpactSummary(
  fileChanges: FileContentChange[]
): Promise<string> {
  const changeFinder = new ChangeFinderNode();

  const changeInputs = fileChanges.map((fc) => ({
    filePath: fc.fileName,
    previousContent: fc.previousContent,
    currentContent: fc.currentContent,
  }));

  const results = await changeFinder.invoke(changeInputs);

  const allChanges: TestChangeWithFile[] = [];
  for (const result of results) {
    for (const change of result.changes) {
      allChanges.push({
        ...change,
        filePath: result.filePath,
      });
    }
  }

  const addedCount = allChanges.filter((c) => c.change_type === "ADDED").length;
  const removedCount = allChanges.filter((c) => c.change_type === "DELETED").length;
  const modifiedCount = allChanges.filter((c) => c.change_type === "MODIFIED").length;

  const summaryStatement = buildSummaryStatement(addedCount, removedCount, modifiedCount);

  const detailLines: string[] = [];
  for (const change of allChanges) {
    const action = getActionVerb(change.change_type);
    detailLines.push(
      `1 test ${action}: "${change.test_name}" in ${change.filePath}`
    );
  }

  const output = [summaryStatement, ...detailLines].join("\n");

  return output;
}
