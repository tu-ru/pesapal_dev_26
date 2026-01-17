import moo from 'moo';

export const lexer = moo.compile({
  ws: { match: /\s+/, lineBreaks: true },
  comment: { match: /--.*$/, lineBreaks: true },

  // Keywords - must come before identifier
  CREATE: /CREATE\b/,
  TABLE: /TABLE\b/,
  DROP: /DROP\b/,
  INSERT: /INSERT\b/,
  INTO: /INTO\b/,
  VALUES: /VALUES\b/,
  SELECT: /SELECT\b/,
  FROM: /FROM\b/,
  WHERE: /WHERE\b/,
  UPDATE: /UPDATE\b/,
  SET: /SET\b/,
  DELETE: /DELETE\b/,
  ORDER: /ORDER\b/,
  BY: /BY\b/,
  ASC: /ASC\b/,
  DESC: /DESC\b/,
  LIMIT: /LIMIT\b/,
  ALTER: /ALTER\b/,
  RENAME: /RENAME\b/,
  TO: /TO\b/,

  // Data types
  INTEGER: /INTEGER\b/,
  TEXT: /TEXT\b/,
  BOOLEAN: /BOOLEAN\b/,

  // Constraints
  PRIMARY: /PRIMARY\b/,
  KEY: /KEY\b/,
  NOT: /NOT\b/,
  NULL: /NULL\b/,
  UNIQUE: /UNIQUE\b/,
  AUTO_INCREMENT: /AUTO_INCREMENT\b/,
  AUTOINCREMENT: /AUTOINCREMENT\b/,

  // Schema features
  DEFAULT: /DEFAULT\b/,
  REFERENCES: /REFERENCES\b/,

  // Introspection commands
  DESCRIBE: /DESCRIBE\b/,
  SHOW: /SHOW\b/,
  TABLES: /TABLES\b/,

  // Boolean literals
  boolean: /true|false/,

  // Identifier must come AFTER all keywords
  identifier: /[a-zA-Z_][a-zA-Z0-9_]*/,

  string: /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/,
  number: /[+-]?(?:\d+\.?\d*|\.\d+)/,
  operator: ['=', '!=', '<', '>', '<=', '>='],
  star: '*',
  lparen: '(',
  rparen: ')',
  comma: ',',
  semicolon: ';',
  invalid: moo.error
});
