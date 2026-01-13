import nearley from 'nearley';
import { lexer } from './lexer.js';
import grammar from './grammar.js';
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

// Optional: Create a more robust parser with recovery
export function parseWithFallback(sql: string): Statement | null {
  try {
    return parse(sql);
  } catch {
    return null;
  }
}

// Helper to check if SQL looks valid without parsing
export function looksLikeSQL(input: string): boolean {
  const trimmed = input.trim().toUpperCase();
  const sqlKeywords = [
    'SELECT',
    'INSERT',
    'UPDATE',
    'DELETE',
    'CREATE',
    'DROP',
    'ALTER',
    'SHOW',
    'DESCRIBE',
    'EXPLAIN'
  ];

  return sqlKeywords.some((keyword) => trimmed.startsWith(keyword));
}
/**
 * Parse SQL string into AST
 * @param {string} sql - SQL query string
 * @returns {object} AST (Abstract Syntax Tree)
 */
function parseSQL(sql: string): object {
  // Handle empty input
  if (!sql || sql.trim().length === 0) {
    throw new Error('SQL query cannot be empty');
  }

  const parser = new nearley.Parser(nearley.Grammar.fromCompiled(grammar));

  try {
    parser.feed(sql);
    const results = parser.finish();

    if (results.length === 0) {
      throw new Error('Invalid SQL syntax: unable to parse query');
    }

    if (results.length > 1) {
      // Silently use first result - this is normal for optional elements
    }

    return results[0];
  } catch (error) {
    // Re-throw with cleaner error message
    if (error.token) {
      const { line, col, type, value } = error.token;
      throw new Error(`Syntax error at line ${line}, column ${col}: unexpected ${type} "${value}"`);
    }

    // For other errors, re-throw as-is
    throw error;
  }
}

/**
 * Tokenize SQL string (useful for debugging)
 * @param {string} sql - SQL query string
 * @returns {Array} Array of tokens
 */
function tokenizeSQL(sql: string | undefined): Array<any> {
  lexer.reset(sql);
  const tokens = Array.from(lexer);
  // Filter out whitespace and comments for cleaner output
  return tokens.filter((token) => token.type !== 'ws' && token.type !== 'comment');
}

/**
 * Parse and log AST for debugging
 * @param {string} sql - SQL query string
 * @returns {object} AST (Abstract Syntax Tree)
 */
function parseAndLog(sql: string | undefined) {
  console.log('\n' + '='.repeat(60));
  console.log('SQL PARSER DEBUG');
  console.log('='.repeat(60));
  console.log('Input SQL:', sql);
  console.log('='.repeat(60));

  // Tokenization phase
  console.log('\nTOKENIZATION PHASE');
  console.log('-'.repeat(60));
  try {
    const tokens = tokenizeSQL(sql);
    console.log(`Total tokens: ${tokens.length}\n`);
    tokens.forEach((token, i) => {
      console.log(`  ${String(i).padStart(2, '0')}: ${token.type.padEnd(12)} = "${token.value}"`);
    });
  } catch (error) {
    console.log('Tokenization failed:', error.message);
    throw error;
  }

  // Parsing phase
  console.log('\nPARSING PHASE');
  console.log('-'.repeat(60));
  try {
    const ast = parseSQL(sql);
    console.log('Parse successful!\n');
    console.log('ABSTRACT SYNTAX TREE (AST)');
    console.log('-'.repeat(60));
    console.log(JSON.stringify(ast, null, 2));

    console.log('\n' + '='.repeat(60));
    console.log(`Statement Type: ${ast.type}`);
    console.log('='.repeat(60) + '\n');

    return ast;
  } catch (error) {
    console.log('Parsing failed!');
    console.log('-'.repeat(60));
    console.log('Error:', error.message);
    console.log('='.repeat(60) + '\n');
    throw error;
  }
}

/**
 * Validate AST structure (useful before execution)
 * @param {object} ast - Abstract Syntax Tree
 * @returns {boolean} True if valid
 */
function validateAST(ast: {
  type: string;
  tableName: any;
  columns: any;
  values: any;
  assignments: any;
}) {
  if (!ast || typeof ast !== 'object') {
    throw new Error('Invalid AST: must be an object');
  }

  if (!ast.type) {
    throw new Error('Invalid AST: missing statement type');
  }

  const validTypes = ['CREATE_TABLE', 'INSERT', 'SELECT', 'UPDATE', 'DELETE'];
  if (!validTypes.includes(ast.type)) {
    throw new Error(`Invalid AST: unknown statement type "${ast.type}"`);
  }

  // Type-specific validation
  switch (ast.type) {
    case 'CREATE_TABLE':
      if (!ast.tableName) throw new Error('CREATE_TABLE: missing tableName');
      if (!Array.isArray(ast.columns)) throw new Error('CREATE_TABLE: missing columns array');
      break;

    case 'INSERT':
      if (!ast.tableName) throw new Error('INSERT: missing tableName');
      if (!Array.isArray(ast.values)) throw new Error('INSERT: missing values array');
      break;

    case 'SELECT':
      if (!ast.tableName) throw new Error('SELECT: missing tableName');
      if (!ast.columns) throw new Error('SELECT: missing columns');
      break;

    case 'UPDATE':
      if (!ast.tableName) throw new Error('UPDATE: missing tableName');
      if (!Array.isArray(ast.assignments)) throw new Error('UPDATE: missing assignments array');
      break;

    case 'DELETE':
      if (!ast.tableName) throw new Error('DELETE: missing tableName');
      break;
  }

  return true;
}

export { parseSQL, tokenizeSQL, parseAndLog, validateAST };
