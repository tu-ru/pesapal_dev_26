export interface ColumnDefinition {
  name: string;
  type: 'INTEGER' | 'TEXT' | 'BOOLEAN';
  constraints: string[];
  default: any;
  references: any;
}

export interface CreateTableStatement {
  type: 'CREATE_TABLE';
  tableName: string;
  columns: ColumnDefinition[];
}

export interface DropTableStatement {
  type: 'DROP_TABLE';
  tableName: string;
}

export interface ShowTablesStatement {
  type: 'SHOW_TABLES';
}

export interface DescribeStatement {
  type: 'DESCRIBE';
  tableName: string;
}

export interface InsertStatement {
  type: 'INSERT';
  tableName: string;
  values: any[][];
}

export interface JoinCondition {
  left: string;
  operator: string;
  right: string;
}

export interface JoinClause {
  type: 'INNER' | 'LEFT' | 'RIGHT';
  table: string;
  on: JoinCondition;
}

export interface SelectStatement {
  type: 'SELECT';
  columns: string[] | '*';
  tableName: string;
  joins?: JoinClause[];
  where?: WhereCondition;
  orderBy?: OrderByClause;
  limit?: number;
}

export interface WhereCondition {
  column: string;
  operator: '=' | '!=' | '<' | '>' | '<=' | '>=';
  value: any;
}

export interface OrderByClause {
  column: string;
  direction: 'ASC' | 'DESC';
}

export interface UpdateStatement {
  type: 'UPDATE';
  tableName: string;
  assignments: Assignment[];
  where?: WhereCondition;
}

export interface Assignment {
  column: string;
  value: any;
}

export interface DeleteStatement {
  type: 'DELETE';
  tableName: string;
  where?: WhereCondition;
}

export interface AlterTableRename {
  type: 'RENAME';
  newName: string;
}

export interface AlterTableStatement {
  type: 'ALTER_TABLE';
  tableName: string;
  operation: AlterTableRename;
}

export type Statement =
  | CreateTableStatement
  | DropTableStatement
  | AlterTableStatement
  | InsertStatement
  | SelectStatement
  | UpdateStatement
  | DeleteStatement
  | DescribeStatement
  | ShowTablesStatement;
