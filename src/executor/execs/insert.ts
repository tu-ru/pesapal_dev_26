// src/executor/insert.ts
import type { InsertStatement } from '../../parser/types';
import type { Database, Table } from '../../storage/types';
import type { ExecuteResult } from '../types';
import { addRow, withTableUpdate } from '../../storage';
import { validateForeignKeys } from '../helpers.ts';

export function executeInsert(
  statement: InsertStatement,
  db: Database
): ExecuteResult {
  try {
    const { tableName, values } = statement;

    let updatedDb = db;
    let insertedRows = 0;

    for (const rowValues of values) {
      [updatedDb] = withTableUpdate(updatedDb, tableName, (table) => {
        // Validate foreign keys before adding
        validateForeignKeys(table, rowValues, db);
        return addRow(table, rowValues);
      });
      insertedRows++;
    }

    return {
      success: true,
      message: `(${insertedRows} row${insertedRows === 1 ? '' : 's'} inserted)`,
      db: updatedDb
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

