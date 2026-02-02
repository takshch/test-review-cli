import { load } from "ts-dotenv";

export interface EnvType {
  OPENAI_API_KEY: string;
}

export let Env: EnvType;

export function loadEnv(): EnvType {
  Env = load({
    OPENAI_API_KEY: String,
  });
  return Env;
}

export function getEnv(): EnvType {
  return loadEnv();
}
