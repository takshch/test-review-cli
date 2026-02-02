import { getChangeFinderPrompt } from './prompt.ts';
import { TestFileChangesSchema } from './schema.ts';
import type { TestChange, TestFileChangesOutput } from './schema.ts';
import LLM from '../Common/utils/llm.ts';

type FileChanges = {
	filePath: string;
	previousContent: string;
	currentContent: string;
}

type FileChangesOutput = {
	filePath: string;
	changes: TestChange[];
}

class ChangeFinderNode {
	private llm: LLM<TestFileChangesOutput>;

	constructor() {
		this.llm = new LLM<TestFileChangesOutput>('gpt-4o-mini', 0, TestFileChangesSchema);
	}	

	async invoke(changes: FileChanges[]): Promise<FileChangesOutput[]> {
		const results: FileChangesOutput[] = [];
		for (const change of changes) {
			const response = await this.findChange(change.previousContent, change.currentContent);
			results.push({ filePath: change.filePath, changes: response.changes });
		}
		return results;
	}

	async findChange(prevContent: string, currentContent: string): Promise<TestFileChangesOutput> {
		const prompt = getChangeFinderPrompt(prevContent, currentContent);
		const response = await this.llm.invokeWithRetry(prompt);
		return response;
	}
}

export default ChangeFinderNode;
