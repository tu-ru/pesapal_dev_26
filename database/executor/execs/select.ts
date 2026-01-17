// src/executor/select.ts
import type { SelectStatement, WhereCondition } from '../../parser/types';
import type { ExecuteResult } from '../types';
import type { Database } from '../../storage/types';
import { getTable } from '../../storage';
import { findRows } from '../../storage';
import { createWherePredicate, selectColumns, sortRows } from '../helpers.ts';

export function executeSelect(statement: SelectStatement, db: Database): ExecuteResult {
  try {
    const { tableName, columns, where, orderBy, limit } = statement;

    // Get the table
    const table = getTable(db, tableName);
    if (!table) {
      throw new Error(`Table '${tableName}' not found`);
    }
    // Filter rows based on WHERE clause
    let filteredRows = table.rows;
    if (where) {
      const predicate = createWherePredicate(where, table);
      filteredRows = findRows(table, predicate);
    }

    if (orderBy) {
      filteredRows = sortRows(filteredRows, orderBy, table);
    }

    // Apply LIMIT if specified
    if (limit !== undefined && limit !== null) {
      filteredRows = filteredRows.slice(0, limit);
    }

    // Select columns
    const selectedData = selectColumns(filteredRows, columns, table);

    return {
      success: true,
      data: selectedData,
      message: `(${filteredRows.length} row${filteredRows.length === 1 ? '' : 's'})`,
      db // SELECT doesn't modify the database
    };
  } catch (error) {
    console.log('Error:', error.message);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
