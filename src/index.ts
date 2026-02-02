import { loadEnv } from "./Common/config/env.ts";
loadEnv();

import { program } from "commander";
import { getCommitDiffsWithContent } from "./Common/utils/github.ts";
import { generateImpactSummary } from "./ImpactSummary/index.ts";
import type { FileContentChange } from "./ImpactSummary/index.ts";

program
  .name("review-agent")
  .description(
    "Review agent: compare tests between a commit and its parent, output impacted tests in list format. Works on local git repositories."
  )
  .requiredOption("--repo <path>", "Path to local git repository (relative or absolute)")
  .requiredOption("--commit <sha>", "Commit SHA to review")
  .action(async (options: { repo: string; commit: string }) => {
    try {
      const diffs = await getCommitDiffsWithContent(options.repo, options.commit);

      const fileChanges: FileContentChange[] = diffs
        .filter((d) => {
          const isTestFile =
            d.filename.includes(".spec.") ||
            d.filename.includes(".test.") ||
            d.filename.startsWith("tests/") ||
            d.filename.includes("/tests/") ||
            d.filename.includes("__tests__");
          return isTestFile && d.previousFileContent && d.currentFileContent;
        })
        .map((d) => ({
          fileName: d.filename,
          previousContent: d.previousFileContent!,
          currentContent: d.currentFileContent!,
        }));

      if (fileChanges.length === 0) {
        console.log("No test file changes found.");
        return;
      }

      const impact = await generateImpactSummary(fileChanges);
      console.log(impact);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Error:", message);
      process.exit(1);
    }
  });

program.parse();
