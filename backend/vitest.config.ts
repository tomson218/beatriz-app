import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname.replace(/^[a-z]:/, drive => drive.toUpperCase());

const testEnv = parseEnv(readFileSync(path.join(root, '.env.test'), 'utf8'));

export default defineConfig({
	root,
	test: {
		environment: 'node',
		include: ['tests/**/*.test.ts'],
		exclude: ['node_modules/**'],
		restoreMocks: true,
		env: testEnv,
		coverage: {
			provider: 'v8',
			include: ['modules/**/*.ts', 'utils/**/*.ts', 'shared/**/*.ts', 'app.ts'],
			exclude: ['**/*.type.ts', 'shared/types/**'],
			reporter: ['text-summary', 'text', 'html', 'lcov'],
			reportsDirectory: 'coverage',
		},
	},
});
