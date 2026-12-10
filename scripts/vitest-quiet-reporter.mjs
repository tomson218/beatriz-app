// Minimal Vitest reporter for low-noise runs (`npm run test:quiet`): prints nothing per file,
// only the failed tests with their error and diff, plus a one-line summary.
// Usage: vitest run --reporter=./scripts/vitest-quiet-reporter.mjs

import path from 'node:path';

const stripAnsi = text => text.replace(/\x1b\[[0-9;]*m/g, '');
const relative = filepath => (filepath ? path.relative(process.cwd(), filepath).replaceAll('\\', '/') : '');

const collectTests = task => (task.tasks ? task.tasks.flatMap(collectTests) : [task]);

const fullName = task => {
	const names = [];
	// Walk up through the describe blocks; the file itself (it has `filepath`) is printed separately.
	for (let current = task; current && !current.filepath; current = current.suite) names.unshift(current.name);
	return names.join(' > ');
};

const formatError = error => {
	const lines = [`    ${error?.message ?? String(error)}`];
	if (error?.diff) lines.push(error.diff.replace(/^/gm, '    '));
	const location = error?.stack?.split('\n').find(line => line.includes('.test.'));
	if (location) lines.push(`    ${location.trim().replace(process.cwd(), '.')}`);
	return stripAnsi(lines.join('\n'));
};

export default class QuietReporter {
	onFinished(files = [], errors = []) {
		const tests = files.flatMap(collectTests);
		const failed = tests.filter(test => test.result?.state === 'fail');
		const brokenFiles = files.filter(file => file.result?.state === 'fail' && file.result.errors?.length);
		const out = [];

		for (const file of brokenFiles) {
			out.push(`FAIL ${relative(file.filepath)}`, ...file.result.errors.map(formatError));
		}
		for (const test of failed) {
			out.push(
				`FAIL ${relative(test.file?.filepath)} > ${fullName(test)}`,
				...(test.result.errors ?? []).map(formatError),
			);
		}
		for (const error of errors) {
			out.push('UNHANDLED ERROR', formatError(error));
		}

		const passed = tests.filter(test => test.result?.state === 'pass').length;
		const skipped = tests.filter(test => ['skip', 'todo'].includes(test.mode)).length;
		const summary = [
			`${passed} passed`,
			failed.length && `${failed.length} failed`,
			skipped && `${skipped} skipped`,
		]
			.filter(Boolean)
			.join(', ');
		out.push(
			`${failed.length || brokenFiles.length || errors.length ? 'FAILED' : 'OK'}: ${summary} (${files.length} files)`,
		);

		console.log(out.join('\n'));
	}
}
