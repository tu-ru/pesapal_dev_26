// src/executor/show-tables.ts
import type { ShowTablesStatement } from '../../parser/types';
import type { ExecuteResult } from '../types';
import type { Database } from '../../storage/types';
import { listTables } from '../../storage';

export function executeShowTables(statement: ShowTablesStatement, db: Database): ExecuteResult {
  try {
    const tables = listTables(db);

    return {
      success: true,
      data: tables,
      message:
        tables.length > 0 ?
          `Tables (${tables.length}): ${tables.join(', ')}`
        : 'No tables in database',
      db
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
