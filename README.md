# Test Review Agent

CLI (TypeScript/Node.js) that takes a **local git repository path** and **commit SHA**, compares tests between that commit and its parent, and outputs an LLM-generated list of impacted tests using **LangChain workflow**. Works on **local git repositories**.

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

- `GROQ_API_KEY` — required for LLM summary (Groq).

## Usage

```bash
# Full review (local repo path + commit SHA) — uses LLM
node dist/index.js <repo-path> <commit-sha>

# Examples
node dist/index.js . 75cdcc5
node dist/index.js ./my-project abc123f
node dist/index.js /home/user/repos/myapp HEAD~1

# Raw test-file diff only (no LLM, no GROQ_API_KEY)
node dist/index.js . 75cdcc5 --no-llm
```

Or via npm (after `npm run build`):

```bash
npm run review -- . 75cdcc5
```

## Test file detection

The agent treats these as test files:

- Paths containing `.spec.` or `.test.`
- Paths under `tests/` or containing `/tests/` or `__tests__`

Only changes in these files are included in the diff sent to the LLM.

## Architecture

The project uses **LangChain** for the review workflow:

- **Prompt Templates**: Structured prompts with placeholders for commit message and test changes
- **LLM Chain**: Groq-powered LLM with structured output support
- **Output**: Formatted impact summary in exact list format

Key modules:
- `src/utils/github.ts` - Local git operations (uses git CLI)
- `src/testDiff.ts` - Test file detection and diff building
- `src/llm.ts` - LangChain workflow (prompt → LLM → parser)
- `src/utils/llm.ts` - Generic LLM wrapper with retry logic
- `src/nodes/ChangeFinder/` - Test change detection with structured output
- `src/index.ts` - CLI entry point

## Requirements

- Node.js 18+
- Git installed and accessible in PATH
- Local git repository with commit history
- Groq API key (for LLM summary, unless `--no-llm` is used)
