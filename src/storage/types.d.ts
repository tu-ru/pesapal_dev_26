import type { Statement } from '../parser/types';
import type { ExecuteResult } from '../executor/types';

export interface Table {
  name: string;
  columns: ColumnDefinition[];
  rows: any[][];
  columnIndexMap: Map<string, number>;
  primaryKeyColumn?: string;
  notNullColumns: Set<string>;
  uniqueColumns: Set<string>;
}


export interface Database {
  tables: Map<string, Table>;
}

export type ExecutorFunction = (
  statement: Statement,
  db: Database
) => ExecuteResult;