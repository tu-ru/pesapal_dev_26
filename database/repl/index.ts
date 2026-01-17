import { createSession, executeInSession, getLastResult } from '../executor/state-manager';
import { parse } from '../parser';
import readline from 'readline';
import chalk from 'chalk';
import { formatAsTable, formatSimpleTable, formatVerticalTable } from '../executor/utils';

export function startREPL() {
  // Create initial session
  let session = createSession();

  // Create readline interface
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: chalk.blue('> ')
  });

  console.log(chalk.green('=== Simple RDBMS REPL ==='));
  console.log(chalk.gray('Type SQL commands or .help for assistance'));
  console.log('');

  rl.prompt();

  rl.on('line', async (input) => {
    const trimmedInput = input.trim();

    // Handle REPL commands
    if (trimmedInput === '.exit') {
      console.log(chalk.yellow('Goodbye!'));
      rl.close();
      return;
    }

    if (trimmedInput === '.help') {
      showHelp();
      rl.prompt();
      return;
    }

    if (trimmedInput === '.tables') {
      const tables = Array.from(session.db.tables.keys());
      if (tables.length === 0) {
        console.log(chalk.gray('No tables in database'));
      } else {
        console.log(chalk.cyan('Tables:'));
        tables.forEach((tableName) => {
          const table = session.db.tables.get(tableName)!;
          const rowCount = table.rows.length;
          console.log(`  ${chalk.bold(tableName)} (${rowCount} row${rowCount === 1 ? '' : 's'})`);
        });
      }
      console.log('');
      rl.prompt();
      return;
    }

    if (trimmedInput === '.schema') {
      const tables = Array.from(session.db.tables.keys());
      if (tables.length === 0) {
        console.log(chalk.gray('No tables in database'));
      } else {
        console.log(chalk.cyan('Database Schema:'));
        tables.forEach((tableName) => {
          const table = session.db.tables.get(tableName)!;
          console.log(chalk.bold(`\n${tableName}:`));
          table.columns.forEach(
            (col: { constraints: any[]; type: unknown; name: unknown }, index: number) => {
              const constraints =
                col.constraints.length > 0 ? chalk.yellow(` [${col.constraints.join(', ')}]`) : '';
              const type = chalk.green(col.type);
              console.log(`  ${index + 1}. ${chalk.bold(col.name)}: ${type}${constraints}`);
            }
          );
        });
      }
      console.log('');
      rl.prompt();
      return;
    }

    if (trimmedInput === '.reset') {
      session = createSession();
      console.log(chalk.yellow('✓ Database reset to empty state'));
      console.log('');
      rl.prompt();
      return;
    }

    if (trimmedInput === '.history') {
      console.log(chalk.cyan('Command History:'));
      if (session.history.length === 0) {
        console.log(chalk.gray('  No commands yet'));
      } else {
        session.history.forEach((result, index) => {
          const status = result.success ? chalk.green('✓') : chalk.red('✗');
          const summary = result.message || result.error || 'Command executed';
          console.log(`  ${index + 1}. ${status} ${summary}`);
        });
      }
      console.log('');
      rl.prompt();
      return;
    }

    if (trimmedInput === '.stats') {
      const tables = Array.from(session.db.tables.keys());
      console.log(chalk.cyan('Database Statistics:'));
      console.log(`  Tables: ${tables.length}`);

      let totalRows = 0;
      tables.forEach((tableName) => {
        const table = session.db.tables.get(tableName)!;
        totalRows += table.rows.length;
        console.log(`  ${tableName}: ${table.rows.length} rows, ${table.columns.length} columns`);
      });

      console.log(`  Total rows: ${totalRows}`);
      console.log(`  Commands executed: ${session.history.length}`);
      console.log('');
      rl.prompt();
      return;
    }

    // Handle empty input
    if (trimmedInput === '') {
      rl.prompt();
      return;
    }

    // Parse and execute SQL
    try {
      // Parse the SQL statement
      const statement = parse(trimmedInput);

      // Execute it in the current session
      session = executeInSession(session, statement);
      const lastResult = getLastResult(session);

      // Display results
      if (lastResult) {
        displayResult(lastResult);
      }
    } catch (error: any) {
      // Handle parse errors specifically
      if (error.message?.includes('Syntax error') || error.message?.includes('Parse error')) {
        console.error(chalk.red('✗ Parse Error:'), error.message);
      } else {
        console.error(chalk.red('✗ Error:'), error.message || String(error));
      }
    }

    console.log('');
    rl.prompt();
  });

  rl.on('close', () => {
    console.log(chalk.yellow('\nExiting Simple RDBMS'));
    process.exit(0);
  });
}

function showHelp() {
  console.log(chalk.cyan('Available commands:'));
  console.log(chalk.bold('  REPL Commands:'));
  console.log('    .exit      - Exit the REPL');
  console.log('    .help      - Show this help');
  console.log('    .tables    - List all tables');
  console.log('    .schema    - Show schema of current tables');
  console.log('    .reset     - Reset the database');
  console.log('    .history   - Show command history');
  console.log('    .stats     - Show database statistics');
  console.log(chalk.bold('\n  SQL Commands:'));
  console.log('    CREATE TABLE ...');
  console.log('    DROP TABLE ...');
  console.log('    ALTER TABLE ... RENAME TO ...');
  console.log('    INSERT INTO ... VALUES ...');
  console.log('    SELECT ... FROM ...');
  console.log('    UPDATE ... SET ...');
  console.log('    DELETE FROM ...');
  console.log('    SHOW TABLES');
  console.log('    DESCRIBE ...');
  console.log('');
}

function displayResult(result: any) {
  if (result.success) {
    if (result.message) {
      console.log(chalk.green('✓'), result.message);
    }

    // Display data if available
    if (result.data !== undefined) {
      if (Array.isArray(result.data)) {
        if (result.data.length === 0) {
          console.log(chalk.gray('(0 rows)'));
        } else {
          // Check what type of data we have
          const firstItem = result.data[0];

          // Determine if it's table data or schema info
          const isTableData =
            firstItem &&
            typeof firstItem === 'object' &&
            !('Column' in firstItem) &&
            !('column' in firstItem);

          const isSchemaInfo =
            firstItem &&
            typeof firstItem === 'object' &&
            ('Column' in firstItem || 'column' in firstItem || 'type' in firstItem);

          const isSimpleArray = typeof firstItem !== 'object';

          if (isSimpleArray) {
            // Simple array (like table names from SHOW TABLES)
            console.log(formatSimpleTable(result.data.map((item: any) => ({ Name: item }))));
          } else if (isSchemaInfo) {
            // Schema information (from DESCRIBE)
            console.log(formatVerticalTable(result.data, result.tableName));
          } else if (isTableData) {
            // Regular table data (from SELECT)
            console.log(
              formatAsTable(result.data, {
                border: true,
                colors: true,
                maxWidth: 30,
                padding: 1
              })
            );
          } else {
            // Fallback: use simple display
            result.data.forEach((item: any) => console.log(chalk.cyan('•'), item));
          }
        }
      } else if (typeof result.data === 'object') {
        // Single object result
        console.log(formatVerticalTable([result.data]));
      } else {
        // Scalar value
        console.log(chalk.cyan('→'), result.data);
      }
    }
  } else {
    console.error(chalk.red('✗ Execution Error:'), result.error);
  }
}

// Keep your original displayTable function as fallback
function displayTable(rows: any[][]) {
  if (rows.length === 0) return;

  // Determine column widths
  const colWidths = rows[0].map((_, colIndex) => {
    return Math.max(
      ...rows.map((row) => String(row[colIndex] || '').length),
      8 // Minimum width
    );
  });

  // Display header
  console.log(chalk.blue('─'.repeat(colWidths.reduce((a, b) => a + b + 3, 1))));

  // Display rows
  rows.forEach((row, rowIndex) => {
    const formattedRow = row
      .map((cell, colIndex) => {
        const str = String(cell);
        // @ts-ignore
        return str.padEnd(colWidths[colIndex]);
      })
      .join(' | ');

    if (rowIndex === 0 && rows.length > 1) {
      console.log(chalk.bold(formattedRow));
      console.log(chalk.blue('─'.repeat(colWidths.reduce((a, b) => a + b + 3, 1))));
    } else {
      console.log(formattedRow);
    }
  });

  console.log(chalk.blue('─'.repeat(colWidths.reduce((a, b) => a + b + 3, 1))));
  console.log(chalk.gray(`(${rows.length} row${rows.length === 1 ? '' : 's'})`));
}

startREPL();
