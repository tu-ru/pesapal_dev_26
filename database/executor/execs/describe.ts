// src/executor/describe.ts
import type { DescribeStatement } from '../../parser/types';
import type { Database } from '../../storage/types';
import { getTable } from '../../storage';
import type { ExecuteResult } from '../types';

export function executeDescribe(statement: DescribeStatement, db: Database): ExecuteResult {
  try {
    const table = getTable(db, statement.tableName);
    if (!table) {
      throw new Error(`Table '${statement.tableName}' not found`);
    }

    // Format schema information
    // In executeDescribe function:
    const schemaInfo = table.columns.map((col) => ({
      column: col.name,
      type: col.type,
      constraints:
        [
          ...col.constraints,
          ...(col.references ?
            [`REFERENCES ${col.references.table}(${col.references.column})`]
          : [])
        ].join(', ') || 'none',
      nullable: !col.constraints.includes('NOT NULL'),
      default: col.default === null ? 'NULL' : String(col.default)
    }));

    return {
      success: true,
      data: schemaInfo,
      message: `Schema for table '${statement.tableName}'`,
      db
    };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
