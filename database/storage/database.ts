import type { Database, Table } from './types';
import type { ColumnDefinition } from '../parser/types';
import { createTable } from './table';

// ============== FACTORY FUNCTION ==============
export function createDatabase(): Database {
  return {
    tables: new Map<string, Table>()
  };
}

// ============== DATABASE OPERATIONS ==============

export function createTableInDatabase(
  db: Database,
  name: string,
  columns: ColumnDefinition[]
): Database {
  if (db.tables.has(name)) {
    throw new Error(`Table '${name}' already exists`);
  }

  const table = createTable(name, columns);
  const newTables = new Map(db.tables);
  newTables.set(name, table);

  return {
    ...db,
    tables: newTables
  };
}

export function getTable(db: Database, name: string): Table | undefined {
  return db.tables.get(name);
}

export function updateTableInDatabase(db: Database, name: string, updatedTable: Table): Database {
  if (!db.tables.has(name)) {
    throw new Error(`Table '${name}' not found`);
  }

  const newTables = new Map(db.tables);
  newTables.set(name, updatedTable);

  return {
    ...db,
    tables: newTables
  };
}

export function hasTable(db: Database, name: string): boolean {
  return db.tables.has(name);
}

export function dropTableFromDatabase(db: Database, name: string): Database {
  if (!db.tables.has(name)) {
    throw new Error(`Table '${name}' not found`);
  }

  const newTables = new Map(db.tables);
  newTables.delete(name);

  return {
    ...db,
    tables: newTables
  };
}

export function listTables(db: Database): string[] {
  return Array.from(db.tables.keys());
}

export function withTableUpdate(
  db: Database,
  name: string,
  updater: (table: Table) => Table
): [Database, Table] {
  const table = getTable(db, name);
  if (!table) {
    throw new Error(`Table '${name}' not found`);
  }

  const updatedTable = updater(table);
  const updatedDb = updateTableInDatabase(db, name, updatedTable);

  return [updatedDb, updatedTable];
}

export function renameTableInDatabase(
  db: Database,
  oldName: string,
  newName: string
): Database {
  const table = getTable(db, oldName);
  if (!table) {
    throw new Error(`Table '${oldName}' not found`);
  }

  if (hasTable(db, newName)) {
    throw new Error(`Table '${newName}' already exists`);
  }

  const newTables = new Map(db.tables);
  newTables.delete(oldName);
  newTables.set(newName, { ...table, name: newName });

  return {
    ...db,
    tables: newTables
  };
}