import type { DeleteStatement } from '../../parser/types';
import type { ExecuteResult } from '../types.d.ts';
import type { Database } from '../../storage/types';
import { withTableUpdate, getTable } from '../../storage';
import {
  checkRowForReferences,
  createWherePredicate,
  hasReferencingForeignKeys
} from '../helpers.ts';
export function executeDelete(statement: DeleteStatement, db: Database): ExecuteResult {
  try {
    const { tableName, where } = statement;

    if (!tableName) {
      throw new Error('Table name is required');
    }

    // Check if any tables have foreign keys referencing this table
    if (hasReferencingForeignKeys(db, tableName)) {
      // Get rows that would be deleted
      const table = getTable(db, tableName);
      if (!table) {
        throw new Error(`Table '${tableName}' not found`);
      }

      const rowsToDelete =
        where ?
          table.rows.filter((row, index) => createWherePredicate(where, table)(row, index))
        : table.rows;

      // Check each row for references
      rowsToDelete.forEach((row, rowIndex) => {
        checkRowForReferences(db, tableName, row, rowIndex);
      });
    }

    let rowsDeleted = 0;
    const [updatedDb] = withTableUpdate(db, tableName, (table) => {
      // If no WHERE clause, delete all rows
      if (!where) {
        rowsDeleted = table.rows.length;
        return { ...table, rows: [] };
      }

      // Create predicate to identify rows to DELETE (matching WHERE)
      const shouldDeletePredicate = createWherePredicate(where, table);

      // Filter: KEEP rows that do NOT match WHERE (should NOT be deleted)
      const newRows = table.rows.filter((row, index) => {
        const shouldDelete = shouldDeletePredicate(row, index);
        if (shouldDelete) {
          rowsDeleted++;
          return false; // Don't keep this row (delete it)
        }
        return true; // Keep this row
      });

      return { ...table, rows: newRows };
    });

    return {
      success: true,
      message: `(${rowsDeleted} row${rowsDeleted === 1 ? '' : 's'} deleted)`,
      db: updatedDb
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
