import { ChatOpenAI } from "@langchain/openai";
import { Env } from "../config/env.ts";
import { sleep } from "./common.ts";

export interface RetryOptions {
	maxRetries?: number;
	timeoutMs?: number;
}

class LLM<T = string> {
	private model: ChatOpenAI;
	private structuredModel: any;
	private hasStructuredOutput: boolean;

	constructor(
		modelName: string,
		temperature: number,
		outputSchema?: Record<string, any>
	) {
		this.hasStructuredOutput = !!outputSchema;

		this.model = new ChatOpenAI({
			modelName,
			temperature,
			apiKey: Env.OPENAI_API_KEY,
			streaming: false,
			maxTokens: 8192,
		});

		if (outputSchema) {
			this.structuredModel = this.model.withStructuredOutput(outputSchema);
		}
	}

	async invoke(input: string): Promise<T> {
		if (this.hasStructuredOutput && this.structuredModel) {
			const response = await this.structuredModel.invoke(input);
			return response as T;
		}

		const response = await this.model.invoke(input);
		return (typeof response.content === "string"
			? response.content
			: JSON.stringify(response.content)) as T;
	}

	async invokeWithRetry(
		input: string,
		options: RetryOptions = {}
	): Promise<T> {
		const { maxRetries = 3, timeoutMs = 1000 } = options;
		let lastError: Error | undefined;

		for (let attempt = 0; attempt <= maxRetries; attempt++) {
			try {
				return await this.invoke(input);
			} catch (error) {
				lastError = error instanceof Error ? error : new Error(String(error));

				if (attempt < maxRetries) {
					const delay = timeoutMs * Math.pow(2, attempt);
					console.warn(
						`LLM invocation failed (attempt ${attempt + 1}/${maxRetries + 1}). Retrying in ${delay}ms...`
					);
					await sleep(delay);
				}
			}
		}

		throw new Error(
			`LLM invocation failed after ${maxRetries + 1} attempts: ${lastError?.message}`
		);
	}
}

export default LLM;
