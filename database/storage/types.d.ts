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
