// src/storage/table.ts
import type { ColumnDefinition } from '../parser/types';
import type { Table } from './types';

// ============== FACTORY FUNCTION ==============
export function createTable(name: string, columns: ColumnDefinition[]): Table {
  const columnIndexMap = new Map<string, number>();
  const notNullColumns = new Set<string>();
  const uniqueColumns = new Set<string>();
  let primaryKeyColumn: string | undefined;

  // Build column index map and track constraints
  columns.forEach((col, index) => {
    columnIndexMap.set(col.name, index);

    if (col.constraints.includes('NOT NULL')) {
      notNullColumns.add(col.name);
    }

    if (col.constraints.includes('UNIQUE')) {
      uniqueColumns.add(col.name);
    }

    if (col.constraints.includes('PRIMARY KEY')) {
      if (primaryKeyColumn) {
        throw new Error('Only one primary key allowed per table');
      }
      primaryKeyColumn = col.name;
    }
  });

  return {
    name,
    columns,
    rows: [],
    columnIndexMap,
    primaryKeyColumn,
    notNullColumns,
    uniqueColumns
  };
}

// ============== TABLE OPERATIONS ==============

export function getColumnIndex(table: Table, columnName: string): number {
  const index = table.columnIndexMap.get(columnName);
  if (index === undefined) {
    throw new Error(`Column '${columnName}' not found in table '${table.name}'`);
  }
  return index;
}

export function validateValue(table: Table, columnName: string, value: any): void {
  const columnIndex = getColumnIndex(table, columnName);
  const columnDef = table.columns[columnIndex];

  // NOT NULL constraint
  if (value === null && table.notNullColumns.has(columnName)) {
    throw new Error(`Column '${columnName}' cannot be NULL`);
  }

  // Type-specific validation (after conversion)
  if (value !== null) {
    switch (columnDef.type) {
      case 'INTEGER':
        if (!Number.isInteger(value)) {
          throw new Error(`Column '${columnName}' expects INTEGER, got ${typeof value} (${value})`);
        }
        break;
      case 'BOOLEAN':
        if (typeof value !== 'boolean') {
          throw new Error(`Column '${columnName}' expects BOOLEAN, got ${typeof value} (${value})`);
        }
        break;
      case 'TEXT':
        // TEXT accepts any string (already converted)
        if (typeof value !== 'string') {
          throw new Error(`Column '${columnName}' expects TEXT, got ${typeof value} (${value})`);
        }
        break;
      default:
        throw new Error(`Unknown column type: ${columnDef.type}`);
    }
  }
}

// ============== ROW OPERATIONS ==============

// In src/storage/table.ts, update the addRow function:

export function addRow(table: Table, row: any[]): Table {
  // Validate row length
  if (row.length !== table.columns.length) {
    throw new Error(
      `Row has ${row.length} values, but table '${table.name}' expects ${table.columns.length} columns`
    );
  }

  // Convert values to proper types and validate
  const convertedRow = row.map((value, index) => {
    const columnDef = table.columns[index];
    return convertValueToColumnType(value, columnDef.type);
  });

  // Validate each value
  table.columns.forEach((col, index) => {
    validateValue(table, col.name, convertedRow[index]);
  });

  // Check primary key uniqueness
  if (table.primaryKeyColumn) {
    const pkIndex = getColumnIndex(table, table.primaryKeyColumn);
    const pkValue = convertedRow[pkIndex];

    const pkExists = table.rows.some((existingRow) => existingRow[pkIndex] === pkValue);
    if (pkExists) {
      throw new Error(`Primary key violation: value '${pkValue}' already exists`);
    }
  }

  // Check unique constraints
  table.uniqueColumns.forEach((columnName) => {
    const colIndex = getColumnIndex(table, columnName);
    const value = convertedRow[colIndex];

    if (value !== null) {
      const valueExists = table.rows.some((existingRow) => existingRow[colIndex] === value);
      if (valueExists) {
        throw new Error(
          `Unique constraint violation: column '${columnName}' value '${value}' already exists`
        );
      }
    }
  });

  // Return new table with added row (immutable update)
  return {
    ...table,
    rows: [...table.rows, convertedRow]
  };
}

export function updateRow(table: Table, rowIndex: number, updates: Record<string, any>): Table {
  if (rowIndex < 0 || rowIndex >= table.rows.length) {
    throw new Error(`Row index ${rowIndex} out of bounds`);
  }

  const oldRow = table.rows[rowIndex];
  //@ts-ignore
  const newRow = [...oldRow];

  // Apply updates
  Object.entries(updates).forEach(([columnName, value]) => {
    const colIndex = getColumnIndex(table, columnName);
    validateValue(table, columnName, value);
    newRow[colIndex] = value;
  });

  // Check constraints against new row
  // (We'll handle this in a separate function for clarity)
  // @ts-ignore
  const updatedTable = validateRowForUpdate(table, oldRow, newRow, rowIndex);

  // Return new table with updated row
  const newRows = [...table.rows];
  newRows[rowIndex] = newRow;

  return {
    ...updatedTable,
    rows: newRows
  };
}

function validateRowForUpdate(
  table: Table,
  oldRow: any[],
  newRow: any[],
  updatedRowIndex: number
): Table {
  // Check primary key uniqueness (if changed)
  if (table.primaryKeyColumn) {
    const pkIndex = getColumnIndex(table, table.primaryKeyColumn);
    const oldPkValue = oldRow[pkIndex];
    const newPkValue = newRow[pkIndex];

    if (oldPkValue !== newPkValue) {
      const pkExists = table.rows.some(
        (row, index) => index !== updatedRowIndex && row[pkIndex] === newPkValue
      );
      if (pkExists) {
        throw new Error(`Primary key violation: value '${newPkValue}' already exists`);
      }
    }
  }

  // Check unique constraints (if changed)
  table.uniqueColumns.forEach((columnName) => {
    const colIndex = getColumnIndex(table, columnName);
    const oldValue = oldRow[colIndex];
    const newValue = newRow[colIndex];

    if (oldValue !== newValue && newValue !== null) {
      const valueExists = table.rows.some(
        (row, index) => index !== updatedRowIndex && row[colIndex] === newValue
      );
      if (valueExists) {
        throw new Error(
          `Unique constraint violation: column '${columnName}' value '${newValue}' already exists`
        );
      }
    }
  });

  return table;
}

// ============== UTILITY FUNCTIONS ==============

export function rowToObject(table: Table, row: any[]): Record<string, any> {
  const obj: Record<string, any> = {};
  table.columns.forEach((col, index) => {
    obj[col.name] = row[index];
  });
  return obj;
}

export function getAllRowsAsObjects(table: Table): Record<string, any>[] {
  return table.rows.map((row) => rowToObject(table, row));
}

export function getRowCount(table: Table): number {
  return table.rows.length;
}

export function clearTable(table: Table): Table {
  return {
    ...table,
    rows: []
  };
}

// ============== QUERY HELPERS ==============

// Add this function to table.ts
export function convertValueToColumnType(value: any, columnType: string): any {
  if (value === null) return null;

  switch (columnType) {
    case 'INTEGER':
      if (typeof value === 'string') {
        const parsed = parseInt(value, 10);
        if (isNaN(parsed)) {
          throw new Error(`Cannot convert '${value}' to INTEGER`);
        }
        return parsed;
      }
      if (typeof value === 'number') {
        if (!Number.isInteger(value)) {
          throw new Error(`Value ${value} is not an integer`);
        }
        return value;
      }
      throw new Error(`Cannot convert ${typeof value} to INTEGER`);

    case 'BOOLEAN':
      if (typeof value === 'boolean') return value;
      if (typeof value === 'string') {
        const lower = value.toLowerCase();
        if (lower === 'true') return true;
        if (lower === 'false') return false;
        if (lower === '1') return true;
        if (lower === '0') return false;
      }
      if (typeof value === 'number') {
        return value !== 0;
      }
      throw new Error(`Cannot convert ${typeof value} to BOOLEAN`);

    case 'TEXT':
      // Convert everything to string for TEXT columns
      return String(value);

    default:
      throw new Error(`Unknown column type: ${columnType}`);
  }
}

// Update findRows to include indices
export function findRows(
  table: Table,
  predicate: (row: any[], table: Table) => boolean
): any[][] {
  return table.rows.filter(row => predicate(row, table));
}

// Add this new function for UPDATE that needs indices
export function findRowsWithIndices(
  table: Table,
  predicate: (row: any[], index: number) => boolean
): Array<{ row: any[]; index: number }> {
  return table.rows
    .map((row, index) => ({ row, index }))
    .filter(({ row, index }) => predicate(row, index));
}
// Also add this helper for ORDER BY comparisons:
export function compareValues(a: any, b: any, direction: 'ASC' | 'DESC' = 'ASC'): number {
  if (a === null && b === null) return 0;
  if (a === null) return direction === 'ASC' ? -1 : 1;
  if (b === null) return direction === 'ASC' ? 1 : -1;

  if (a < b) return direction === 'ASC' ? -1 : 1;
  if (a > b) return direction === 'ASC' ? 1 : -1;
  return 0;
}
export function getColumnValues(table: Table, columnName: string): any[] {
  const colIndex = getColumnIndex(table, columnName);
  return table.rows.map((row) => row[colIndex]);
}



