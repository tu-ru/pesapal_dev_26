import type { CreateTableStatement } from '../../parser/types';

import type { Database } from '../../storage/types';
import { createTableInDatabase } from '../../storage';
import type { ExecuteResult } from '../types';

export function executeCreateTable(
  statement: CreateTableStatement,
  db: Database
): ExecuteResult {
  try {
    const updatedDb = createTableInDatabase(
      db,
      statement.tableName,
      statement.columns
    );

    return {
      success: true,
      message: `Table '${statement.tableName}' created successfully`,
      db: updatedDb
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}