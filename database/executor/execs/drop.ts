// src/executor/drop-table.ts
import type { DropTableStatement } from '../../parser/types';
import type { ExecuteResult } from '../types';
import type { Database } from '../../storage/types';
import { dropTableFromDatabase, getTable } from '../../storage';
import { checkForForeignKeys } from '../helpers.ts';

export function executeDropTable(statement: DropTableStatement, db: Database): ExecuteResult {
  try {
    const { tableName } = statement;

    if (!tableName) {
      throw new Error('Table name is required for DROP TABLE');
    }

    // Check if table exists
    const table = getTable(db, tableName);
    if (!table) {
      throw new Error(`Table '${tableName}' does not exist`);
    }

    // Check for foreign key references
    checkForForeignKeys(db, tableName);

    // Drop the table
    const updatedDb = dropTableFromDatabase(db, tableName);

    return {
      success: true,
      message: `Table '${tableName}' dropped successfully`,
      db: updatedDb
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
