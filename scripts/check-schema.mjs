// Read-only contract comparison. Never imports or executes sibling application code.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const root = process.argv[2];
if (!root) throw new Error('Usage: node scripts/check-schema.mjs <Admin schema directory>');
function tables(file) {
	const source = ts.createSourceFile(
		file,
		fs.readFileSync(file, 'utf8'),
		ts.ScriptTarget.Latest,
		true
	);
	const result = new Map();
	function visit(node) {
		if (
			ts.isCallExpression(node) &&
			node.expression.getText(source) === 'pgTable' &&
			ts.isStringLiteral(node.arguments[0]) &&
			ts.isObjectLiteralExpression(node.arguments[1])
		) {
			const columns = new Set();
			for (const property of node.arguments[1].properties) {
				if (!ts.isPropertyAssignment(property)) continue;
				let expression = property.initializer;
				while (
					ts.isCallExpression(expression) &&
					ts.isPropertyAccessExpression(expression.expression)
				)
					expression = expression.expression.expression;
				if (ts.isCallExpression(expression)) {
					if (expression.expression.getText(source) === 'id') columns.add('id');
					else if (expression.arguments[0] && ts.isStringLiteral(expression.arguments[0]))
						columns.add(expression.arguments[0].text);
				}
			}
			result.set(node.arguments[0].text, columns);
		}
		ts.forEachChild(node, visit);
	}
	visit(source);
	return result;
}
const canonical = new Map();
for (const file of fs.readdirSync(root).filter((name) => name.endsWith('.ts')))
	for (const [name, columns] of tables(path.join(root, file))) canonical.set(name, columns);
const local = tables('src/lib/server/db/schema.ts');
const missing = [];
for (const [name, columns] of local)
	for (const column of columns)
		if (!canonical.get(name)?.has(column)) missing.push(`${name}.${column}`);
if (missing.length) throw new Error(`Canonical columns not found: ${missing.join(', ')}`);
console.log(
	`Read-only schema check passed: ${local.size} table projections match canonical column names. Types, constraints, migration state, and behavior require staging integration tests.`
);
