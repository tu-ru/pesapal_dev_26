import type { UpdateStatement } from '../../parser/types';
import type { ExecuteResult } from '../types';
import type { Database } from '../../storage/types';
import {
  withTableUpdate,
  getColumnIndex,
  getTable,
  validateValue,
  convertValueToColumnType
} from '../../storage';
import {
  rowMatchesWhere,
  validateUpdatedRow,
  validateUpdatedRowForForeignKeys
} from '../helpers.ts';

export function executeUpdate(statement: UpdateStatement, db: Database): ExecuteResult {
  try {
    const { tableName, assignments, where } = statement;

    const [updatedDb] = withTableUpdate(db, tableName, (table) => {
      // Create new rows array
      const newRows = table.rows.map((row, rowIndex) => {
        // Check if this row matches WHERE clause
        if (where && !rowMatchesWhere(row, where, table)) {
          return row; // Keep original row
        }
        // Apply assignments to matching row
        const updatedRow = [...row];
        assignments.forEach(({ column, value }) => {
          const colIndex = getColumnIndex(table, column);
          const columnDef = table.columns[colIndex];
          const convertedValue = convertValueToColumnType(value, columnDef.type);

          // Validate before updating
          validateValue(table, column, convertedValue);
          updatedRow[colIndex] = convertedValue;
        });

        validateUpdatedRowForForeignKeys(updatedRow, table, db);
        // Validate constraints for updated row
        validateUpdatedRow(updatedRow, row, table, rowIndex);

        return updatedRow;
      });

      return { ...table, rows: newRows };
    });

    // Count how many rows were actually updated
    const table = getTable(updatedDb, tableName)!;
    const originalTable = getTable(db, tableName)!;
    let rowsUpdated = 0;

    for (let i = 0; i < table.rows.length; i++) {
      if (JSON.stringify(table.rows[i]) !== JSON.stringify(originalTable.rows[i])) {
        rowsUpdated++;
      }
    }

    return {
      success: true,
      message: `(${rowsUpdated} row${rowsUpdated === 1 ? '' : 's'} updated)`,
      db: updatedDb
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
