import nearley from 'nearley';
import grammar from './grammar.js';
import grammarEsm from './grammar-esm.js';
import type { Statement } from './types';

export function parse(sql: string): Statement {
  const trimmed = sql.trim();

  if (trimmed.length === 0) {
    throw new Error('SQL query cannot be empty');
  }

  // Initialize parser
  const parser = new nearley.Parser(
    // @ts-ignore
    nearley.Grammar.fromCompiled(grammar)
  );

  try {
    // Feed the SQL to the parser
    parser.feed(trimmed);

    // Get all possible parse trees
    const results = parser.finish();

    if (results.length === 0) {
      throw new Error('Invalid SQL syntax: unable to parse query');
    }

    // If there are multiple parse results (due to grammar ambiguity),
    // take the first one - this is usually fine for our grammar
    const ast = results[0];

    // Basic AST validation
    if (!ast || typeof ast !== 'object') {
      throw new Error('Parser returned invalid AST');
    }

    if (!ast.type) {
      throw new Error('AST missing type property');
    }

    return ast as Statement;
  } catch (error: any) {
    // Enhanced error handling
    if (error.token) {
      const { line, col, type, value } = error.token;
      const message =
        `Syntax error at line ${line}, column ${col}: ` + `unexpected ${type} "${value}"`;
      throw new Error(message);
    }

    if (error.message?.includes('invalid syntax')) {
      throw new Error(`Invalid SQL syntax: ${trimmed}`);
    }

    // Re-throw with original message
    throw new Error(`Parse error: ${error.message || String(error)}`);
  }
}
function parseSQL(sql: string, test: boolean = false): object {
  if (!sql || sql.trim().length === 0) {
    throw new Error('SQL query cannot be empty');
  }

  const grammarToUse = test ? grammarEsm : grammar;

  const parser = new nearley.Parser(nearley.Grammar.fromCompiled(grammarToUse));

  try {
    parser.feed(sql);
    const results = parser.finish();

    if (results.length === 0) {
      throw new Error('Invalid SQL syntax: unable to parse query');
    }

    return results[0];
  } catch (error) {
    if (error.token) {
      const { line, col, type, value } = error.token;
      throw new Error(`Syntax error at line ${line}, column ${col}: unexpected ${type} "${value}"`);
    }

    // For other errors, re-throw as-is
    throw error;
  }
}

export { parseSQL };
