# Test Review CLI

CLI (TypeScript/Node.js) that takes a **local git repository path** and **commit SHA**, compares tests between that commit and its parent, and outputs an LLM-generated list of impacted tests. Works on **local git repositories**.

## Input

- Repository Path: Local path to git repository (relative or absolute, e.g., `.`, `./my-project`, `/home/user/project`)
- Commit SHA: the commit to review (e.g. `75cdcc5` or full SHA)

## Output
A short impact summary in list format, for example:

- **Tests added:** "1 test added: \"safeBash tool execution to get commit SHA\" in tests/tool-execution/session.spec.ts"
- **Tests modified:** "1 test modified: \"Subscribe to session and verify in Subscribed sessions list\" in tests/sessions.spec.ts"
- **Tests removed:** "1 test removed: \"Sort sessions by title\" in tests/sessions.spec.ts"

## Setup

```bash
npm install
npm run build
```

Create a `.env` file (see `.env.example`):

- `OPENAI_API_KEY` — required for LLM summary (OpenAI).

## Usage

```bash
# Template
npm run start -- --repo <repo-path> --commit <commit-sha>

# Examples
npm run start -- --repo ../flash-tests --commit 75cdcc58e6ce9a27222e75f62f13757defa3f15


## Test file detection

The command treats these as test files:

- Paths containing `.spec.` or `.test.`
- Paths under `tests/` or containing `/tests/` or `__tests__`

Only changes in these files are included in the diff sent to the LLM.

## Requirements

- Node.js 18+
- Git installed and accessible in PATH
- Local git repository with commit history
- OpenAI API key (for LLM summary)
