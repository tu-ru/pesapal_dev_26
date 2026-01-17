import type { SelectStatement, JoinClause } from '../../parser/types';
import type { ExecuteResult } from '../types';
import type { Database, Table } from '../../storage/types';
import { getTable } from '../../storage';
import { findRows } from '../../storage';
import { createWherePredicate, selectColumns, sortRows } from '../helpers.ts';

export function executeSelect(statement: SelectStatement, db: Database): ExecuteResult {
  try {
    const { tableName, joins } = statement;
    const mainTable = getTable(db, tableName);
    if (!mainTable) {
      throw new Error(`Table '${tableName}' not found`);
    }
    if (!joins || joins.length === 0) {
      return executeSimpleSelect(statement, db);
    }
    return executeJoinSelect(statement, db);
  } catch (error) {
    console.error('Error in executeSelect:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
      db
    };
  }
}

// Simple single-table select
function executeSimpleSelect(statement: SelectStatement, db: Database): ExecuteResult {
  const { tableName, columns, where, orderBy, limit } = statement;

  const table = getTable(db, tableName);
  if (!table) {
    throw new Error(`Table '${tableName}' not found`);
  }

  let filteredRows = table.rows;

  if (where) {
    const predicate = createWherePredicate(where, table);
    filteredRows = findRows(table, predicate);
  }

  if (orderBy) {
    filteredRows = sortRows(filteredRows, orderBy, table);
  }

  if (limit !== undefined && limit !== null) {
    filteredRows = filteredRows.slice(0, limit);
  }

  const selectedData = selectColumns(filteredRows, columns, table);

  return {
    success: true,
    data: selectedData,
    message: `(${filteredRows.length} row${filteredRows.length === 1 ? '' : 's'})`,
    db
  };
}

// JOIN select execution
function executeJoinSelect(statement: SelectStatement, db: Database): ExecuteResult {
  const { tableName, columns, joins = [], where, orderBy, limit } = statement;

  // Get the main table
  const mainTable = getTable(db, tableName);
  if (!mainTable) {
    throw new Error(`Table '${tableName}' not found`);
  }

  // Start with main table rows
  let resultRows: any[][] = mainTable.rows.map((row) => [...row]);
  let currentColumnCount = mainTable.columns.length;

  // Process each JOIN
  for (const join of joins) {
    const joinTable = getTable(db, join.table);
    if (!joinTable) {
      throw new Error(`Table '${join.table}' not found`);
    }

    // Parse ON condition: "employees.department_id = departments.id"
    const { left, right } = join.on;

    // Extract column names (remove table prefixes)
    const leftParts = left.split('.');
    const rightParts = right.split('.');

    const leftColName = leftParts.length > 1 ? leftParts[1] : leftParts[0];
    const rightColName = rightParts.length > 1 ? rightParts[1] : rightParts[0];

    // Find column indices
    // For left: check if it's from main table or previous joins
    let leftColIndex = -1;

    // First, check if it's from the main table
    leftColIndex = mainTable.columns.findIndex((col) => col.name === leftColName);

    // If not found in main table, check if it has a table prefix
    if (leftColIndex === -1 && leftParts.length > 1) {
    }

    const rightColIndex = joinTable.columns.findIndex((col) => col.name === rightColName);

    if (leftColIndex === -1) {
      throw new Error(`Column '${left}' not found for JOIN condition`);
    }
    if (rightColIndex === -1) {
      throw new Error(`Column '${right}' not found in table '${join.table}'`);
    }

    // Perform the JOIN
    resultRows = performJoin(
      resultRows,
      joinTable,
      leftColIndex,
      rightColIndex,
      join.type,
      currentColumnCount
    );

    // Update column count for next JOIN
    currentColumnCount += joinTable.columns.length;
  }

  // Apply WHERE clause if present
  if (where) {
    const { column, operator, value } = where;

    // Parse table.column format
    let tableName: string, colName: string;
    if (column.includes('.')) {
      [tableName, colName] = column.split('.');
    } else {
      // Assume it's from the main table if no prefix
      tableName = mainTable.name;
      colName = column;
    }

    // Find the right table and column index
    let colIndex = -1;
    let rowOffset = 0;

    if (tableName === mainTable.name) {
      colIndex = mainTable.columns.findIndex((col) => col.name === colName);
    } else {
      // Look in joins
      let currentOffset = mainTable.columns.length;
      for (const join of joins) {
        if (join.table === tableName) {
          const joinTable = getTable(db, tableName);
          if (joinTable) {
            colIndex = joinTable.columns.findIndex((col) => col.name === colName);
            rowOffset = currentOffset;
            break;
          }
        }
        currentOffset += getTable(db, join.table)?.columns.length || 0;
      }
    }

    if (colIndex === -1) {
      throw new Error(`Column '${column}' not found`);
    }

    const finalColIndex = rowOffset + colIndex;

    resultRows = resultRows.filter((row) => {
      return evaluateCondition(row[finalColIndex], operator, value);
    });
  }

  // Apply ORDER BY if present (simplified - only works on main table)
  if (orderBy) {
    const orderColIndex = mainTable.columns.findIndex((col) => col.name === orderBy.column);
    if (orderColIndex !== -1) {
      resultRows.sort((a, b) => {
        const aVal = a[orderColIndex];
        const bVal = b[orderColIndex];

        if (orderBy.direction === 'ASC') {
          return (
            aVal < bVal ? -1
            : aVal > bVal ? 1
            : 0
          );
        } else {
          return (
            aVal > bVal ? -1
            : aVal < bVal ? 1
            : 0
          );
        }
      });
    }
  }

  // Apply LIMIT if present
  if (limit !== undefined && limit !== null) {
    resultRows = resultRows.slice(0, limit);
  }

  // Select columns for display
  const displayData = selectColumnsForJoin(resultRows, columns, mainTable, joins, db);

  return {
    success: true,
    data: displayData,
    message: `(${resultRows.length} row${resultRows.length === 1 ? '' : 's'})`,
    db
  };
}

function performJoin(
  leftRows: any[][],
  rightTable: Table,
  leftJoinColIndex: number,
  rightJoinColIndex: number,
  joinType: 'INNER' | 'LEFT' | 'RIGHT',
  currentColumnCount: number
): any[][] {
  const result: any[][] = [];

  for (const leftRow of leftRows) {
    let matched = false;

    for (const rightRow of rightTable.rows) {
      if (leftRow[leftJoinColIndex] === rightRow[rightJoinColIndex]) {
        matched = true;
        // Combine rows
        result.push([...leftRow, ...rightRow]);
      }
    }

    // For LEFT JOIN, include unmatched rows
    if (!matched && joinType === 'LEFT') {
      const nullRow = new Array(rightTable.columns.length).fill(null);
      result.push([...leftRow, ...nullRow]);
    }
  }

  // Note: RIGHT JOIN would need different logic
  // For simplicity, we'll only support INNER and LEFT for now
  if (joinType === 'RIGHT') {
    console.warn('RIGHT JOIN not fully implemented, using INNER JOIN logic');
  }

  return result;
}

function evaluateCondition(value: any, operator: string, expected: any): boolean {
  switch (operator) {
    case '=':
      return value === expected;
    case '!=':
      return value !== expected;
    case '<':
      return value < expected;
    case '>':
      return value > expected;
    case '<=':
      return value <= expected;
    case '>=':
      return value >= expected;
    default:
      return false;
  }
}

function selectColumnsForJoin(
  rows: any[][],
  columns: string[] | '*',
  mainTable: Table,
  joins: JoinClause[],
  db: Database
): any[] {
  if (columns === '*') {
    // Return all columns
    return rows.map((row) => {
      const obj: any = {};
      let colIndex = 0;

      // Main table columns
      mainTable.columns.forEach((col) => {
        obj[col.name] = row[colIndex];
        colIndex++;
      });

      // Joined table columns
      joins.forEach((join) => {
        const joinTable = getTable(db, join.table);
        if (joinTable) {
          joinTable.columns.forEach((col) => {
            // Use table.column format to avoid ambiguity
            obj[`${join.table}.${col.name}`] = row[colIndex];
            colIndex++;
          });
        }
      });

      return obj;
    });
  }

  // Select specific columns
  return rows.map((row) => {
    const obj: any = {};

    for (const colSpec of columns as string[]) {
      let value = null;

      if (colSpec.includes('.')) {
        // Column with table prefix: "table.column"
        const [tableName, colName] = colSpec.split('.');

        if (tableName === mainTable.name) {
          const colIndex = mainTable.columns.findIndex((col) => col.name === colName);
          if (colIndex !== -1) {
            value = row[colIndex];
          }
        } else {
          // Look in joins
          let currentColIndex = mainTable.columns.length;
          let found = false;

          for (const join of joins) {
            if (join.table === tableName) {
              const joinTable = getTable(db, tableName);
              if (joinTable) {
                const colIndex = joinTable.columns.findIndex((col) => col.name === colName);
                if (colIndex !== -1) {
                  value = row[currentColIndex + colIndex];
                  found = true;
                  break;
                }
              }
            }
            currentColIndex += getTable(db, join.table)?.columns.length || 0;
          }

          if (!found) {
            throw new Error(`Column '${colSpec}' not found`);
          }
        }
      } else {
        // Column without prefix - try main table first
        const colIndex = mainTable.columns.findIndex((col) => col.name === colSpec);
        if (colIndex !== -1) {
          value = row[colIndex];
        } else {
          // Try joined tables (warning: ambiguous if multiple tables have same column name)
          throw new Error(`Column '${colSpec}' is ambiguous without table prefix`);
        }
      }

      obj[colSpec] = value;
    }

    return obj;
  });
}
