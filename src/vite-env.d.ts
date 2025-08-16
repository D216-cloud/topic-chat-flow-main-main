/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_DEFAULT_OPENROUTER_KEY?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
