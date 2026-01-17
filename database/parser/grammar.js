// Generated automatically by nearley, version 2.20.1
// http://github.com/Hardmath123/nearley
(function () {
  function id(x) {
    return x[0];
  }

  const lexer = require('./lexer').lexer;
  const { StatementType } = require('./ast');
  var grammar = {
    Lexer: lexer,
    ParserRules: [
      { name: 'main', symbols: ['_', 'statement', '_'], postprocess: (d) => d[1] },
      { name: 'statement', symbols: ['create_table_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['drop_table_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['alter_table_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['insert_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['select_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['update_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['delete_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['describe_stmt'], postprocess: (d) => d[0] },
      { name: 'statement', symbols: ['show_tables_stmt'], postprocess: (d) => d[0] },
      { name: 'create_table_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
      {
        name: 'create_table_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'create_table_stmt',
        symbols: [
          'CREATE',
          '_',
          'TABLE',
          '_',
          'identifier',
          '_',
          'lparen',
          '_',
          'column_def_list',
          '_',
          'rparen',
          '_',
          'create_table_stmt$ebnf$1'
        ],
        postprocess: (d) => ({
          type: StatementType.CREATE_TABLE,
          tableName: d[4].value,
          columns: d[8]
        })
      },
      { name: 'column_def_list', symbols: ['column_def'], postprocess: (d) => [d[0]] },
      {
        name: 'column_def_list',
        symbols: ['column_def', '_', 'comma', '_', 'column_def_list'],
        postprocess: (d) => [d[0], ...d[4]]
      },
      {
        name: 'column_def',
        symbols: ['identifier', '_', 'data_type'],
        postprocess: (d) => ({
          name: d[0].value,
          type: d[2],
          constraints: [],
          default: null,
          references: null
        })
      },
      {
        name: 'column_def',
        symbols: ['identifier', '_', 'data_type', '_', 'column_modifiers'],
        postprocess: (d) => {
          const mods = d[4];
          return {
            name: d[0].value,
            type: d[2],
            constraints: mods.constraints,
            default: mods.hasOwnProperty('default') ? mods.default : null,
            references: mods.references
          };
        }
      },
      {
        name: 'column_modifiers',
        symbols: ['column_modifier'],
        postprocess: (d) => ({
          constraints: d[0].constraints ?? [],
          references: d[0].references ?? null,
          ...(d[0].hasOwnProperty('default') ? { default: d[0].default } : {})
        })
      },
      {
        name: 'column_modifiers',
        symbols: ['column_modifiers', '_', 'column_modifier'],
        postprocess: (d) => {
          const prev = d[0];
          const curr = d[2];

          return {
            constraints: [...(prev.constraints ?? []), ...(curr.constraints ?? [])],
            references: curr.references ?? prev.references,
            ...(curr.hasOwnProperty('default') ? { default: curr.default }
            : prev.hasOwnProperty('default') ? { default: prev.default }
            : {})
          };
        }
      },
      {
        name: 'column_modifier',
        symbols: ['column_constraint'],
        postprocess: (d) => ({ constraints: [d[0]] })
      },
      {
        name: 'column_modifier',
        symbols: ['default_clause'],
        postprocess: (d) => ({ default: d[0] })
      },
      {
        name: 'column_modifier',
        symbols: ['references_clause'],
        postprocess: (d) => ({ references: d[0] })
      },
      {
        name: 'column_constraint',
        symbols: ['PRIMARY', '_', 'KEY'],
        postprocess: () => 'PRIMARY KEY'
      },
      { name: 'column_constraint', symbols: ['NOT', '_', 'NULL'], postprocess: () => 'NOT NULL' },
      { name: 'column_constraint', symbols: ['UNIQUE'], postprocess: () => 'UNIQUE' },
      {
        name: 'column_constraint',
        symbols: ['AUTO_INCREMENT'],
        postprocess: () => 'AUTO_INCREMENT'
      },
      {
        name: 'column_constraint',
        symbols: ['AUTOINCREMENT'],
        postprocess: () => 'AUTO_INCREMENT'
      },
      { name: 'default_clause', symbols: ['DEFAULT', '_', 'value'], postprocess: (d) => d[2] },
      {
        name: 'references_clause',
        symbols: ['REFERENCES', '_', 'identifier', '_', 'lparen', '_', 'identifier', '_', 'rparen'],
        postprocess: (d) => ({
          table: d[2].value,
          column: d[6].value
        })
      },
      { name: 'data_type', symbols: ['INTEGER'], postprocess: () => 'INTEGER' },
      { name: 'data_type', symbols: ['TEXT'], postprocess: () => 'TEXT' },
      { name: 'data_type', symbols: ['BOOLEAN'], postprocess: () => 'BOOLEAN' },
      { name: 'drop_table_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
      {
        name: 'drop_table_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'drop_table_stmt',
        symbols: ['DROP', '_', 'TABLE', '_', 'identifier', '_', 'drop_table_stmt$ebnf$1'],
        postprocess: (d) => ({
          type: StatementType.DROP_TABLE,
          tableName: d[4].value
        })
      },
      { name: 'alter_table_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
      {
        name: 'alter_table_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'alter_table_stmt',
        symbols: [
          'ALTER',
          '_',
          'TABLE',
          '_',
          'identifier',
          '_',
          'rename_table_clause',
          '_',
          'alter_table_stmt$ebnf$1'
        ],
        postprocess: (d) => ({
          type: StatementType.ALTER_TABLE,
          tableName: d[4].value,
          operation: d[6]
        })
      },
      {
        name: 'rename_table_clause',
        symbols: ['RENAME', '_', 'TO', '_', 'identifier'],
        postprocess: (d) => ({
          type: 'RENAME',
          newName: d[4].value
        })
      },
      { name: 'insert_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
      {
        name: 'insert_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'insert_stmt',
        symbols: [
          'INSERT',
          '_',
          'INTO',
          '_',
          'identifier',
          '_',
          'VALUES',
          '_',
          'value_group_list',
          '_',
          'insert_stmt$ebnf$1'
        ],
        postprocess: (d) => ({
          type: StatementType.INSERT,
          tableName: d[4].value,
          values: d[8]
        })
      },
      { name: 'value_group_list', symbols: ['value_group'], postprocess: (d) => [d[0]] },
      {
        name: 'value_group_list',
        symbols: ['value_group', '_', 'comma', '_', 'value_group_list'],
        postprocess: (d) => [d[0], ...d[4]]
      },
      {
        name: 'value_group',
        symbols: ['lparen', '_', 'value_items', '_', 'rparen'],
        postprocess: (d) => d[2]
      },
      { name: 'value_items', symbols: ['value'], postprocess: (d) => [d[0]] },
      {
        name: 'value_items',
        symbols: ['value', '_', 'comma', '_', 'value_items'],
        postprocess: (d) => [d[0], ...d[4]]
      },
      { name: 'value', symbols: ['string'], postprocess: (d) => d[0].value.slice(1, -1) },
      { name: 'value', symbols: ['number'], postprocess: (d) => parseFloat(d[0].value) },
      {
        name: 'value',
        symbols: ['boolean'],
        postprocess: (d) => d[0].value.toLowerCase() === 'true'
      },
      { name: 'value', symbols: ['NULL'], postprocess: () => null },
      { name: 'select_stmt$ebnf$1', symbols: ['join_clause'], postprocess: id },
      {
        name: 'select_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      { name: 'select_stmt$ebnf$2', symbols: ['where_clause'], postprocess: id },
      {
        name: 'select_stmt$ebnf$2',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      { name: 'select_stmt$ebnf$3', symbols: ['order_by_clause'], postprocess: id },
      {
        name: 'select_stmt$ebnf$3',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      { name: 'select_stmt$ebnf$4', symbols: ['limit_clause'], postprocess: id },
      {
        name: 'select_stmt$ebnf$4',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      { name: 'select_stmt$ebnf$5', symbols: ['semicolon'], postprocess: id },
      {
        name: 'select_stmt$ebnf$5',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'select_stmt',
        symbols: [
          'SELECT',
          '_',
          'select_list',
          '_',
          'FROM',
          '_',
          'identifier',
          '_',
          'select_stmt$ebnf$1',
          '_',
          'select_stmt$ebnf$2',
          '_',
          'select_stmt$ebnf$3',
          '_',
          'select_stmt$ebnf$4',
          '_',
          'select_stmt$ebnf$5'
        ],
        postprocess: (d) => ({
          type: StatementType.SELECT,
          columns: d[2],
          tableName: d[6].value,
          joins: d[8] || [],
          where: d[10],
          orderBy: d[12],
          limit: d[14]
        })
      },
      { name: 'select_list', symbols: ['star'], postprocess: () => '*' },
      { name: 'select_list', symbols: ['column_list'], postprocess: (d) => d[0] },
      { name: 'column_list', symbols: ['column_ref'], postprocess: (d) => [d[0]] },
      {
        name: 'column_list',
        symbols: ['column_ref', '_', 'comma', '_', 'column_list'],
        postprocess: (d) => [d[0], ...d[4]]
      },
      {
        name: 'column_ref',
        symbols: ['identifier', '_', 'dot', '_', 'identifier'],
        postprocess: (d) => `${d[0].value}.${d[4].value}`
      },
      { name: 'column_ref', symbols: ['identifier'], postprocess: (d) => d[0].value },
      { name: 'join_clause', symbols: ['join'], postprocess: (d) => [d[0]] },
      {
        name: 'join_clause',
        symbols: ['join', '_', 'join_clause'],
        postprocess: (d) => [d[0], ...d[2]]
      },
      {
        name: 'join',
        symbols: ['join_type', '_', 'JOIN', '_', 'identifier', '_', 'ON', '_', 'join_condition'],
        postprocess: (d) => ({
          type: d[0],
          table: d[4].value,
          on: d[8]
        })
      },
      { name: 'join_type', symbols: ['INNER'], postprocess: () => 'INNER' },
      { name: 'join_type', symbols: ['LEFT'], postprocess: () => 'LEFT' },
      { name: 'join_type', symbols: ['RIGHT'], postprocess: () => 'RIGHT' },
      { name: 'join_type', symbols: [], postprocess: () => 'INNER' },
      {
        name: 'join_condition',
        symbols: ['column_ref', '_', 'equals', '_', 'column_ref'],
        postprocess: (d) => ({
          left: d[0],
          operator: '=',
          right: d[4]
        })
      },
      { name: 'update_stmt$ebnf$1', symbols: ['where_clause'], postprocess: id },
      {
        name: 'update_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      { name: 'update_stmt$ebnf$2', symbols: ['semicolon'], postprocess: id },
      {
        name: 'update_stmt$ebnf$2',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'update_stmt',
        symbols: [
          'UPDATE',
          '_',
          'identifier',
          '_',
          'SET',
          '_',
          'assignment_list',
          '_',
          'update_stmt$ebnf$1',
          '_',
          'update_stmt$ebnf$2'
        ],
        postprocess: (d) => ({
          type: StatementType.UPDATE,
          tableName: d[2].value,
          assignments: d[6],
          where: d[8]
        })
      },
      { name: 'assignment_list', symbols: ['assignment'], postprocess: (d) => [d[0]] },
      {
        name: 'assignment_list',
        symbols: ['assignment', '_', 'comma', '_', 'assignment_list'],
        postprocess: (d) => [d[0], ...d[4]]
      },
      {
        name: 'assignment',
        symbols: ['identifier', '_', 'equals', '_', 'value'],
        postprocess: (d) => ({
          column: d[0].value,
          value: d[4]
        })
      },
      { name: 'delete_stmt$ebnf$1', symbols: ['where_clause'], postprocess: id },
      {
        name: 'delete_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      { name: 'delete_stmt$ebnf$2', symbols: ['semicolon'], postprocess: id },
      {
        name: 'delete_stmt$ebnf$2',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'delete_stmt',
        symbols: [
          'DELETE',
          '_',
          'FROM',
          '_',
          'identifier',
          '_',
          'delete_stmt$ebnf$1',
          '_',
          'delete_stmt$ebnf$2'
        ],
        postprocess: (d) => ({
          type: StatementType.DELETE,
          tableName: d[4].value,
          where: d[6]
        })
      },
      { name: 'describe_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
      {
        name: 'describe_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'describe_stmt',
        symbols: ['DESCRIBE', '_', 'identifier', '_', 'describe_stmt$ebnf$1'],
        postprocess: (d) => ({
          type: StatementType.DESCRIBE,
          tableName: d[2].value
        })
      },
      { name: 'show_tables_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
      {
        name: 'show_tables_stmt$ebnf$1',
        symbols: [],
        postprocess: function (d) {
          return null;
        }
      },
      {
        name: 'show_tables_stmt',
        symbols: ['SHOW', '_', 'TABLES', '_', 'show_tables_stmt$ebnf$1'],
        postprocess: () => ({ type: StatementType.SHOW_TABLES })
      },
      { name: 'where_clause', symbols: ['WHERE', '_', 'condition'], postprocess: (d) => d[2] },
      {
        name: 'condition',
        symbols: ['column_ref', '_', 'operator', '_', 'value'],
        postprocess: (d) => ({
          column: d[0],
          operator: d[2].value,
          value: d[4]
        })
      },
      {
        name: 'order_by_clause',
        symbols: ['ORDER', '_', 'BY', '_', 'column_ref', '_', 'direction'],
        postprocess: (d) => ({
          column: d[4],
          direction: d[6]
        })
      },
      { name: 'direction', symbols: ['ASC'], postprocess: () => 'ASC' },
      { name: 'direction', symbols: ['DESC'], postprocess: () => 'DESC' },
      {
        name: 'limit_clause',
        symbols: ['LIMIT', '_', 'number'],
        postprocess: (d) => parseInt(d[2].value)
      },
      {
        name: 'identifier',
        symbols: [lexer.has('identifier') ? { type: 'identifier' } : identifier],
        postprocess: (d) => d[0]
      },
      {
        name: 'string',
        symbols: [lexer.has('string') ? { type: 'string' } : string],
        postprocess: (d) => d[0]
      },
      {
        name: 'number',
        symbols: [lexer.has('number') ? { type: 'number' } : number],
        postprocess: (d) => d[0]
      },
      {
        name: 'boolean',
        symbols: [lexer.has('boolean') ? { type: 'boolean' } : boolean],
        postprocess: (d) => d[0]
      },
      {
        name: 'star',
        symbols: [lexer.has('star') ? { type: 'star' } : star],
        postprocess: (d) => d[0]
      },
      {
        name: 'lparen',
        symbols: [lexer.has('lparen') ? { type: 'lparen' } : lparen],
        postprocess: () => null
      },
      {
        name: 'rparen',
        symbols: [lexer.has('rparen') ? { type: 'rparen' } : rparen],
        postprocess: () => null
      },
      {
        name: 'comma',
        symbols: [lexer.has('comma') ? { type: 'comma' } : comma],
        postprocess: () => null
      },
      {
        name: 'semicolon',
        symbols: [lexer.has('semicolon') ? { type: 'semicolon' } : semicolon],
        postprocess: () => null
      },
      { name: 'dot', symbols: [lexer.has('dot') ? { type: 'dot' } : dot], postprocess: () => null },
      {
        name: 'equals',
        symbols: [lexer.has('operator') ? { type: 'operator' } : operator],
        postprocess: (d) => d[0]
      },
      {
        name: 'operator',
        symbols: [lexer.has('operator') ? { type: 'operator' } : operator],
        postprocess: (d) => d[0]
      },
      { name: 'CREATE', symbols: [lexer.has('CREATE') ? { type: 'CREATE' } : CREATE] },
      { name: 'TABLE', symbols: [lexer.has('TABLE') ? { type: 'TABLE' } : TABLE] },
      { name: 'DROP', symbols: [lexer.has('DROP') ? { type: 'DROP' } : DROP] },
      { name: 'INSERT', symbols: [lexer.has('INSERT') ? { type: 'INSERT' } : INSERT] },
      { name: 'INTO', symbols: [lexer.has('INTO') ? { type: 'INTO' } : INTO] },
      { name: 'VALUES', symbols: [lexer.has('VALUES') ? { type: 'VALUES' } : VALUES] },
      { name: 'SELECT', symbols: [lexer.has('SELECT') ? { type: 'SELECT' } : SELECT] },
      { name: 'FROM', symbols: [lexer.has('FROM') ? { type: 'FROM' } : FROM] },
      { name: 'WHERE', symbols: [lexer.has('WHERE') ? { type: 'WHERE' } : WHERE] },
      { name: 'UPDATE', symbols: [lexer.has('UPDATE') ? { type: 'UPDATE' } : UPDATE] },
      { name: 'SET', symbols: [lexer.has('SET') ? { type: 'SET' } : SET] },
      { name: 'DELETE', symbols: [lexer.has('DELETE') ? { type: 'DELETE' } : DELETE] },
      { name: 'ORDER', symbols: [lexer.has('ORDER') ? { type: 'ORDER' } : ORDER] },
      { name: 'BY', symbols: [lexer.has('BY') ? { type: 'BY' } : BY] },
      { name: 'ASC', symbols: [lexer.has('ASC') ? { type: 'ASC' } : ASC] },
      { name: 'DESC', symbols: [lexer.has('DESC') ? { type: 'DESC' } : DESC] },
      { name: 'LIMIT', symbols: [lexer.has('LIMIT') ? { type: 'LIMIT' } : LIMIT] },
      { name: 'ALTER', symbols: [lexer.has('ALTER') ? { type: 'ALTER' } : ALTER] },
      { name: 'RENAME', symbols: [lexer.has('RENAME') ? { type: 'RENAME' } : RENAME] },
      { name: 'TO', symbols: [lexer.has('TO') ? { type: 'TO' } : TO] },
      { name: 'INTEGER', symbols: [lexer.has('INTEGER') ? { type: 'INTEGER' } : INTEGER] },
      { name: 'TEXT', symbols: [lexer.has('TEXT') ? { type: 'TEXT' } : TEXT] },
      { name: 'BOOLEAN', symbols: [lexer.has('BOOLEAN') ? { type: 'BOOLEAN' } : BOOLEAN] },
      { name: 'PRIMARY', symbols: [lexer.has('PRIMARY') ? { type: 'PRIMARY' } : PRIMARY] },
      { name: 'KEY', symbols: [lexer.has('KEY') ? { type: 'KEY' } : KEY] },
      { name: 'NOT', symbols: [lexer.has('NOT') ? { type: 'NOT' } : NOT] },
      { name: 'NULL', symbols: [lexer.has('NULL') ? { type: 'NULL' } : NULL] },
      { name: 'UNIQUE', symbols: [lexer.has('UNIQUE') ? { type: 'UNIQUE' } : UNIQUE] },
      {
        name: 'AUTO_INCREMENT',
        symbols: [lexer.has('AUTO_INCREMENT') ? { type: 'AUTO_INCREMENT' } : AUTO_INCREMENT]
      },
      {
        name: 'AUTOINCREMENT',
        symbols: [lexer.has('AUTOINCREMENT') ? { type: 'AUTOINCREMENT' } : AUTOINCREMENT]
      },
      { name: 'DEFAULT', symbols: [lexer.has('DEFAULT') ? { type: 'DEFAULT' } : DEFAULT] },
      {
        name: 'REFERENCES',
        symbols: [lexer.has('REFERENCES') ? { type: 'REFERENCES' } : REFERENCES]
      },
      { name: 'DESCRIBE', symbols: [lexer.has('DESCRIBE') ? { type: 'DESCRIBE' } : DESCRIBE] },
      { name: 'SHOW', symbols: [lexer.has('SHOW') ? { type: 'SHOW' } : SHOW] },
      { name: 'TABLES', symbols: [lexer.has('TABLES') ? { type: 'TABLES' } : TABLES] },
      { name: 'JOIN', symbols: [lexer.has('JOIN') ? { type: 'JOIN' } : JOIN] },
      { name: 'ON', symbols: [lexer.has('ON') ? { type: 'ON' } : ON] },
      { name: 'INNER', symbols: [lexer.has('INNER') ? { type: 'INNER' } : INNER] },
      { name: 'LEFT', symbols: [lexer.has('LEFT') ? { type: 'LEFT' } : LEFT] },
      { name: 'RIGHT', symbols: [lexer.has('RIGHT') ? { type: 'RIGHT' } : RIGHT] },
      { name: '_', symbols: [] },
      { name: '_', symbols: [lexer.has('ws') ? { type: 'ws' } : ws, '_'] }
    ],
    ParserStart: 'main'
  };
  if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
    module.exports = grammar;
  } else {
    window.grammar = grammar;
  }
})();
