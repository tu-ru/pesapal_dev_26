const ColumnType = {
  INTEGER: 'INTEGER',
  TEXT: 'TEXT',
  BOOLEAN: 'BOOLEAN'
};

// Constraint constants
const ConstraintType = {
  PRIMARY_KEY: 'PRIMARY KEY',
  NOT_NULL: 'NOT NULL',
  UNIQUE: 'UNIQUE',
  AUTO_INCREMENT: 'AUTO_INCREMENT'
};

// Where operator constants
const OperatorType = {
  EQUAL: '=',
  NOT_EQUAL: '!=',
  LESS_THAN: '<',
  GREATER_THAN: '>',
  LESS_THAN_OR_EQUAL: '<=',
  GREATER_THAN_OR_EQUAL: '>='
};

// Statement type constants
const StatementType = {
  CREATE_TABLE: 'CREATE_TABLE',
  DROP_TABLE: 'DROP_TABLE',
  ALTER_TABLE: 'ALTER_TABLE',
  INSERT: 'INSERT',
  SELECT: 'SELECT',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  DESCRIBE: 'DESCRIBE',
  SHOW_TABLES: 'SHOW_TABLES'
};

// Order direction constants
const OrderDirection = {
  ASC: 'ASC',
  DESC: 'DESC'
};

// Join type constants
const JoinType = {
  INNER: 'INNER',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT'
};

export { ColumnType, ConstraintType, OperatorType, StatementType, OrderDirection, JoinType };
