// src/executor/alter-table.ts
import type { AlterTableStatement } from '../../parser/types';
import type { ExecuteResult } from '../types';
import type { Database } from '../../storage/types';
import { getTable, hasTable } from '../../storage';

export function executeAlterTable(
  statement: AlterTableStatement,
  db: Database
): ExecuteResult {
  try {
    const { tableName, operation } = statement;

    if (operation.type === 'RENAME') {
      return renameTable(db, tableName, operation.newName);
    }

    throw new Error(`Unsupported ALTER TABLE operation: ${operation.type}`);

  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

function renameTable(db: Database, oldName: string, newName: string): ExecuteResult {
  // Check if old table exists
  const oldTable = getTable(db, oldName);
  if (!oldTable) {
    throw new Error(`Table '${oldName}' does not exist`);
  }

  // Check if new name already exists
  if (hasTable(db, newName)) {
    throw new Error(`Table '${newName}' already exists`);
  }

  // Check if any tables have foreign keys referencing the old table
  checkForForeignKeysToTable(db, oldName);

  // Create new table with updated name
  const newTable = {
    ...oldTable,
    name: newName
  };

  // Update the database: remove old, add new
  const newTables = new Map(db.tables);
  newTables.delete(oldName);
  newTables.set(newName, newTable);

  // Update foreign keys in other tables that reference the old table
  const updatedDb = updateForeignKeysReferences(db, oldName, newName, newTables);

  return {
    success: true,
    message: `Table '${oldName}' renamed to '${newName}'`,
    db: updatedDb
  };
}

/**
 * Check if any tables have foreign keys referencing the table being renamed
 */
function checkForForeignKeysToTable(db: Database, tableName: string): void {
  const referencingTables: string[] = [];

  for (const [otherTableName, otherTable] of db.tables) {
    if (otherTableName === tableName) continue;

    const hasReference = otherTable.columns.some((col: any) =>
      col.references && col.references.table === tableName
    );

    if (hasReference) {
      referencingTables.push(otherTableName);
    }
  }

  if (referencingTables.length > 0) {
    throw new Error(
      `Cannot rename table '${tableName}' because it is referenced by ` +
      `foreign key(s) in: ${referencingTables.join(', ')}. ` +
      `Consider updating foreign keys first.`
    );
  }
}

/**
 * Update foreign key references in all tables when a table is renamed
 */
function updateForeignKeysReferences(
  db: Database,
  oldTableName: string,
  newTableName: string,
  newTables: Map<string, any>
): Database {
  // We need to update the actual Database object with the new tables map
  return {
    ...db,
    tables: newTables
  };

  // Note: In a more complete implementation, we would also need to update
  // foreign key references in other tables. But since we're checking that
  // no foreign keys reference the table being renamed, we don't need to.
  // If we allowed renaming with existing references, we'd update them here.
}