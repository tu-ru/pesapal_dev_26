import type { WhereCondition } from '../parser/types';
import { getColumnIndex, getTable, rowToObject } from '../storage';
import type { Database, Table } from '../storage/types';

export function rowMatchesWhere(row: any[], where: WhereCondition, table: Table): boolean {
  const { column, operator, value } = where;
  const columnIndex = getColumnIndex(table, column);
  const rowValue = row[columnIndex];

  // Handle NULL comparisons
  if (value === null) {
    switch (operator) {
      case '=':
        return rowValue === null;
      case '!=':
        return rowValue !== null;
      default:
        throw new Error(`Operator '${operator}' not supported for NULL comparison`);
    }
  }

  if (rowValue === null) {
    return operator === '!=';
  }

  switch (operator) {
    case '=':
      return rowValue === value;
    case '!=':
      return rowValue !== value;
    case '<':
      return rowValue < value;
    case '>':
      return rowValue > value;
    case '<=':
      return rowValue <= value;
    case '>=':
      return rowValue >= value;
    default:
      throw new Error(`Unknown operator: ${operator}`);
  }
}
export function createWherePredicate(where: WhereCondition, table: any) {
  const { column, operator, value } = where;
  const columnIndex = getColumnIndex(table, column);

  return (row: any[]) => {
    const rowValue = row[columnIndex];

    // Handle NULL comparisons
    if (value === null) {
      switch (operator) {
        case '=':
          return rowValue === null;
        case '!=':
          return rowValue !== null;
        default:
          throw new Error(`Operator '${operator}' not supported for NULL comparison`);
      }
    }

    if (rowValue === null) {
      // NULL compared to non-NULL is always false (except !=)
      return operator === '!=';
    }

    // Non-NULL comparisons
    switch (operator) {
      case '=':
        return rowValue === value;
      case '!=':
        return rowValue !== value;
      case '<':
        return rowValue < value;
      case '>':
        return rowValue > value;
      case '<=':
        return rowValue <= value;
      case '>=':
        return rowValue >= value;
      default:
        throw new Error(`Unknown operator: ${operator}`);
    }
  };
}
export function validateUpdatedRow(
  updatedRow: any[],
  originalRow: any[],
  table: Table,
  rowIndex: number
): void {
  // Check primary key uniqueness (if changed)
  if (table.primaryKeyColumn) {
    const pkIndex = getColumnIndex(table, table.primaryKeyColumn);
    const originalPk = originalRow[pkIndex];
    const updatedPk = updatedRow[pkIndex];

    if (originalPk !== updatedPk) {
      // Check if new PK value already exists in other rows
      const pkExists = table.rows.some(
        (row, index) => index !== rowIndex && row[pkIndex] === updatedPk
      );
      if (pkExists) {
        throw new Error(`Primary key violation: value '${updatedPk}' already exists`);
      }
    }
  }

  // Check unique constraints (if changed)
  table.uniqueColumns.forEach((columnName) => {
    const colIndex = getColumnIndex(table, columnName);
    const originalValue = originalRow[colIndex];
    const updatedValue = updatedRow[colIndex];

    if (originalValue !== updatedValue && updatedValue !== null) {
      const valueExists = table.rows.some(
        (row, index) => index !== rowIndex && row[colIndex] === updatedValue
      );
      if (valueExists) {
        throw new Error(
          `Unique constraint violation: column '${columnName}' value '${updatedValue}' already exists`
        );
      }
    }
  });
}

export function sortRows(rows: any[][], orderBy: any, table: any) {
  const { column, direction } = orderBy;
  const columnIndex = getColumnIndex(table, column);

  // Create a copy to avoid mutating the original
  const sorted = [...rows];

  sorted.sort((a, b) => {
    const aVal = a[columnIndex];
    const bVal = b[columnIndex];

    // Handle NULL values (NULLs first for ASC, last for DESC)
    if (aVal === null && bVal === null) return 0;
    if (aVal === null) return direction === 'ASC' ? -1 : 1;
    if (bVal === null) return direction === 'ASC' ? 1 : -1;

    // Compare non-null values
    if (aVal < bVal) return direction === 'ASC' ? -1 : 1;
    if (aVal > bVal) return direction === 'ASC' ? 1 : -1;
    return 0;
  });

  return sorted;
}

export function selectColumns(rows: any[][], columns: string[] | '*', table: any) {
  if (columns === '*') {
    // Return all rows as objects for easy display
    return rows.map((row) => rowToObject(table, row));
  }

  // Select specific columns
  return rows.map((row) => {
    const result: Record<string, any> = {};
    columns.forEach((columnName) => {
      const columnIndex = getColumnIndex(table, columnName);
      result[columnName] = row[columnIndex];
    });
    return result;
  });
}

export function validateForeignKeys(table: Table, row: any[], db: Database): void {
  table.columns.forEach((col, index) => {
    if (col.references) {
      const fkValue = row[index];

      // Skip NULL values (NULL is allowed in foreign keys)
      if (fkValue === null) return;

      const { table: refTableName, column: refColumnName } = col.references;

      // Get referenced table
      const refTable = getTable(db, refTableName);
      if (!refTable) {
        throw new Error(`Referenced table '${refTableName}' not found`);
      }

      // Find the referenced column index
      const refColumnIndex = refTable.columns.findIndex((c) => c.name === refColumnName);
      if (refColumnIndex === -1) {
        throw new Error(
          `Referenced column '${refColumnName}' not found in table '${refTableName}'`
        );
      }

      // Check if value exists in referenced table
      const valueExists = refTable.rows.some((refRow) => refRow[refColumnIndex] === fkValue);

      if (!valueExists) {
        throw new Error(
          `Foreign key violation: value '${fkValue}' not found in ` +
            `table '${refTableName}' column '${refColumnName}'`
        );
      }
    }
  });
}

// In executeUpdate, before updating rows:
export function validateUpdatedRowForForeignKeys(
  updatedRow: any[],
  table: Table,
  db: Database
): void {
  table.columns.forEach((col, index) => {
    if (col.references) {
      const fkValue = updatedRow[index];
      if (fkValue === null) return;

      const refTable = getTable(db, col.references.table);
      if (!refTable) {
        throw new Error(`Referenced table '${col.references.table}' not found`);
      }

      const refColumnIndex = refTable.columns.findIndex((c) => c.name === col.references.column);

      const valueExists = refTable.rows.some((row) => row[refColumnIndex] === fkValue);

      if (!valueExists) {
        throw new Error(
          `Foreign key violation: value '${fkValue}' not found in ` +
            `table '${col.references.table}' column '${col.references.column}'`
        );
      }
    }
  });
}

/**
 * Check if any tables have foreign keys referencing the given table
 */
export function hasReferencingForeignKeys(db: Database, tableName: string): boolean {
  for (const [otherTableName, otherTable] of db.tables) {
    if (otherTableName === tableName) continue; // Skip self

    const hasReference = otherTable.columns.some(
      (col: any) => col.references && col.references.table === tableName
    );

    if (hasReference) return true;
  }
  return false;
}

/**
 * Check if a specific row is referenced by any foreign keys
 */
export function checkRowForReferences(
  db: Database,
  sourceTableName: string,
  sourceRow: any[],
  sourceRowIndex: number
): void {
  const sourceTable = getTable(db, sourceTableName)!;

  // Find primary key column(s) - for simplicity, assume single column PK
  const pkColumn = sourceTable.columns.find((col: any) => col.constraints.includes('PRIMARY KEY'));

  if (!pkColumn) return; // No PK, no foreign key references possible

  const pkColumnIndex = sourceTable.columns.findIndex((col: any) => col.name === pkColumn.name);
  const pkValue = sourceRow[pkColumnIndex];

  // Check all other tables for foreign keys referencing this table
  for (const [otherTableName, otherTable] of db.tables) {
    if (otherTableName === sourceTableName) continue;

    otherTable.columns.forEach((col: any, colIndex: number) => {
      if (col.references && col.references.table === sourceTableName) {
        // This column references our table
        // Check if any rows in this table reference the value we're deleting
        const referencingRows = otherTable.rows.filter((row: any[]) => row[colIndex] === pkValue);

        if (referencingRows.length > 0) {
          throw new Error(
            `Cannot delete row from '${sourceTableName}' (${pkColumn.name}=${pkValue}) ` +
              `because it is referenced by ${referencingRows.length} row(s) in '${otherTableName}'`
          );
        }
      }
    });
  }
}

/**
 * Check if any tables have foreign keys referencing the given table
 */
export function checkForForeignKeys(db: Database, tableName: string): void {
  const referencingTables: string[] = [];

  // Check all tables for foreign keys referencing this table
  for (const [otherTableName, otherTable] of db.tables) {
    if (otherTableName === tableName) continue;

    const hasReference = otherTable.columns.some(
      (col: any) => col.references && col.references.table === tableName
    );

    if (hasReference) {
      referencingTables.push(otherTableName);
    }
  }

  if (referencingTables.length > 0) {
    throw new Error(
      `Cannot drop table '${tableName}' because it is referenced by ` +
        `foreign key(s) in: ${referencingTables.join(', ')}`
    );
  }
}
