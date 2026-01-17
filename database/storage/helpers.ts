// src/storage/helpers.ts
import type { Database } from './database';

// Helper to create an immutable copy of a database
export function cloneDatabase(db: Database): Database {
  return {
    tables: new Map(db.tables)
  };
}

// Helper to batch multiple database operations
export function batchOperations(
  db: Database,
  operations: ((db: Database) => Database)[]
): Database {
  return operations.reduce((currentDb, operation) => operation(currentDb), db);
}

// Helper to check if two databases are equal (for testing)
export function databasesEqual(db1: Database, db2: Database): boolean {
  if (db1.tables.size !== db2.tables.size) return false;

  for (const [tableName, table1] of db1.tables) {
    const table2 = db2.tables.get(tableName);
    if (!table2) return false;

    // Compare tables (simplified - in reality you'd want deeper comparison)
    if (table1.name !== table2.name) return false;
    if (table1.rows.length !== table2.rows.length) return false;
  }

  return true;
}

// Transaction-like helper (simplified - no rollback)
export function withTransaction(
  db: Database,
  operations: ((db: Database) => Database)[]
): Database {
  console.log('Starting transaction...');
  const result = batchOperations(db, operations);
  console.log('Transaction completed.');
  return result;
}
