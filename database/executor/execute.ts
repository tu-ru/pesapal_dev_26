// src/executor/execute.ts
import type { Statement } from '../parser/types';
import type { Database } from '../storage/types';
import { executeCreateTable } from './execs/create.ts';
import type { ExecuteResult } from './types';
import { executeInsert } from './execs/insert.ts';
import { executeShowTables } from './execs/show-tables.ts';
import { executeSelect } from './execs/select.ts';
import { executeUpdate } from './execs/update.ts';
import { executeDelete } from './execs/delete.ts';
import { executeDescribe } from './execs/describe.ts';
import { executeDropTable } from './execs/drop.ts';
import { executeAlterTable } from './execs/alter.ts';

export function execute(statement: Statement, db: Database): ExecuteResult {
  try {
    switch (statement.type) {
      case 'CREATE_TABLE':
        return executeCreateTable(statement, db);
      case 'DROP_TABLE':
        return executeDropTable(statement, db);
      case 'ALTER_TABLE':
        return executeAlterTable(statement, db);
      case 'SHOW_TABLES':
        return executeShowTables(statement, db);
      case 'INSERT':
        return executeInsert(statement, db);
      case 'SELECT':
        return executeSelect(statement, db);
      case 'UPDATE':
        return executeUpdate(statement, db);
      case 'DELETE':
        return executeDelete(statement, db);
      case 'DESCRIBE':
        return executeDescribe(statement, db);
      default:
        // TypeScript should catch this, but just in case
        const _exhaustiveCheck: Statement = statement;
        return {
          success: false,
          error: `Unsupported statement type: ${(statement as any).type}`
        };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
