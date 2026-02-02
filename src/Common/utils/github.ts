import { execSync } from "child_process";
import { resolve, isAbsolute } from "path";
import { existsSync, statSync } from "fs";
import type { CommitAndParent, CompareFile, FileContentDiff } from "../../types.ts";

/**
 * Resolve and validate local git repository path.
 * @param repoPath - Relative or absolute path to git repository
 * @returns Absolute path to the repository
 */
export function resolveRepoPath(repoPath: string): string {
  const absolutePath = isAbsolute(repoPath) ? repoPath : resolve(process.cwd(), repoPath);

  if (!existsSync(absolutePath)) {
    throw new Error(`Repository path does not exist: ${absolutePath}`);
  }

  if (!statSync(absolutePath).isDirectory()) {
    throw new Error(`Repository path is not a directory: ${absolutePath}`);
  }

  const gitDir = resolve(absolutePath, ".git");
  if (!existsSync(gitDir)) {
    throw new Error(`Not a git repository: ${absolutePath}`);
  }

  return absolutePath;
}

/**
 * Execute git command in repository.
 * @param repoPath - Absolute path to repository
 * @param command - Git command to execute
 * @returns Command output as string
 */
function execGit(repoPath: string, command: string): string {
  try {
    return execSync(command, {
      cwd: repoPath,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch (error: any) {
    throw new Error(
      `Git command failed: ${command}\n${error.stderr || error.message}`
    );
  }
}

/**
 * Fetch commit and its parent SHA for a local repository.
 * @param repoPath - Relative or absolute path to git repository
 * @param sha - Commit SHA
 * @returns Commit information with parent SHA
 */
export async function getCommitAndParent(
  repoPath: string,
  sha: string
): Promise<CommitAndParent> {
  const absolutePath = resolveRepoPath(repoPath);

  // Get commit info: SHA, parent SHA, and message
  const commitSha = execGit(absolutePath, `git rev-parse ${sha}`);
  const parentSha = execGit(absolutePath, `git rev-parse ${sha}^`);
  const message = execGit(absolutePath, `git log -1 --format=%B ${sha}`);

  if (!parentSha) {
    throw new Error(`Commit ${sha} has no parent (initial commit).`);
  }

  return {
    sha: commitSha,
    parentSha,
    message,
  };
}

/**
 * Compare two commits and return list of changed files with patch (diff).
 * @param repoPath - Relative or absolute path to git repository
 * @param baseSha - Base commit (e.g. parent)
 * @param headSha - Head commit
 * @returns Array of changed files with patches
 */
export async function getCompare(
  repoPath: string,
  baseSha: string,
  headSha: string
): Promise<CompareFile[]> {
  const absolutePath = resolveRepoPath(repoPath);

  // Get list of changed files with status
  const statusOutput = execGit(
    absolutePath,
    `git diff --name-status ${baseSha} ${headSha}`
  );

  if (!statusOutput) {
    return [];
  }

  const files: CompareFile[] = [];
  const lines = statusOutput.split("\n");

  for (const line of lines) {
    if (!line.trim()) continue;

    const parts = line.split("\t");
    const statusCode = parts[0];
    const filename = parts[1];

    // Map git status codes to our status format
    let status: string;
    if (statusCode === "A") {
      status = "added";
    } else if (statusCode === "D") {
      status = "removed";
    } else if (statusCode.startsWith("M")) {
      status = "modified";
    } else if (statusCode.startsWith("R")) {
      status = "renamed";
    } else {
      status = "modified";
    }

    // Get patch for this file
    let patch: string | undefined;
    try {
      if (status !== "removed") {
        patch = execGit(
          absolutePath,
          `git diff ${baseSha} ${headSha} -- "${filename}"`
        );
      }
    } catch (error) {
      // If patch fails, continue without it
      patch = undefined;
    }

    files.push({
      filename,
      status,
      patch: patch || undefined,
    });
  }

  return files;
}

/**
 * Fetch raw file content at a given ref.
 * @param repoPath - Relative or absolute path to git repository
 * @param ref - Commit SHA or branch
 * @param filePath - File path in repo
 * @returns File contents as string
 */
export async function getFileContent(
  repoPath: string,
  ref: string,
  filePath: string
): Promise<string> {
  const absolutePath = resolveRepoPath(repoPath);

  try {
    const content = execGit(absolutePath, `git show ${ref}:"${filePath}"`);
    return content;
  } catch (error: any) {
    throw new Error(
      `Failed to get content for ${filePath} at ${ref}: ${error.message}`
    );
  }
}

/**
 * Get file content at a specific commit, returns null if file doesn't exist.
 * @param repoPath - Absolute path to repository
 * @param ref - Commit SHA or branch
 * @param filePath - File path in repo
 * @returns File contents as string or null if doesn't exist
 */
async function getFileContentOrNull(
  repoPath: string,
  ref: string,
  filePath: string
): Promise<string | null> {
  try {
    const content = execGit(repoPath, `git show ${ref}:"${filePath}"`);
    return content;
  } catch (error) {
    // File doesn't exist at this ref
    return null;
  }
}

/**
 * Get differences between two commits with full file contents.
 * Given a commit SHA (X2), finds its parent (X1) and returns file contents at both commits.
 * @param repoPath - Relative or absolute path to git repository
 * @param commitSha - The commit SHA (X2) to analyze
 * @returns Array of file content differences between parent (X1) and commit (X2)
 */
export async function getCommitDiffsWithContent(
  repoPath: string,
  commitSha: string
): Promise<FileContentDiff[]> {
  const absolutePath = resolveRepoPath(repoPath);

  // Get commit and its parent
  const { sha: x2, parentSha: x1 } = await getCommitAndParent(repoPath, commitSha);

  // Get list of changed files
  const statusOutput = execGit(
    absolutePath,
    `git diff --name-status ${x1} ${x2}`
  );

  if (!statusOutput) {
    return [];
  }

  const results: FileContentDiff[] = [];
  const lines = statusOutput.split("\n");

  for (const line of lines) {
    if (!line.trim()) continue;

    const parts = line.split("\t");
    const statusCode = parts[0];
    const filename = parts[1];

    // Map git status codes to our status format
    let status: string;
    if (statusCode === "A") {
      status = "added";
    } else if (statusCode === "D") {
      status = "removed";
    } else if (statusCode.startsWith("M")) {
      status = "modified";
    } else if (statusCode.startsWith("R")) {
      status = "renamed";
    } else {
      status = "modified";
    }

    // Get file content at both commits
    const previousFileContent = await getFileContentOrNull(absolutePath, x1, filename);
    const currentFileContent = await getFileContentOrNull(absolutePath, x2, filename);

    results.push({
      filename,
      status,
      previousFileContent,
      currentFileContent,
    });
  }

  return results;
}
