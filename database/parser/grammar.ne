@{%
const lexer = require('./lexer').lexer;
const { StatementType } = require('./ast');
%}

@lexer lexer

# ── Main entry point ──────────────────────────────────────────────
main -> _ statement _ {% (d) => d[1] %}

statement
  -> create_table_stmt  {% (d) => d[0] %}
  |  drop_table_stmt    {% (d) => d[0] %}
  |  alter_table_stmt   {% (d) => d[0] %}
  |  insert_stmt        {% (d) => d[0] %}
  |  select_stmt        {% (d) => d[0] %}
  |  update_stmt        {% (d) => d[0] %}
  |  delete_stmt        {% (d) => d[0] %}
  |  describe_stmt      {% (d) => d[0] %}
  |  show_tables_stmt   {% (d) => d[0] %}

# ── CREATE TABLE ──────────────────────────────────────────────────
create_table_stmt ->
  CREATE _ TABLE _ identifier _ lparen _ column_def_list _ rparen _ semicolon:?
    {% (d) => ({
      type: StatementType.CREATE_TABLE,
      tableName: d[4].value,
      columns: d[8]
    }) %}

column_def_list
  -> column_def                                {% (d) => [d[0]] %}
  |  column_def _ comma _ column_def_list      {% (d) => [d[0], ...d[4]] %}

column_def
  -> identifier _ data_type {% (d) => ({
    name: d[0].value,
    type: d[2],
    constraints: [],
    default: null,
    references: null
  }) %}
  |  identifier _ data_type _ column_modifiers {% (d) => {
    const mods = d[4];
    return {
      name: d[0].value,
      type: d[2],
      constraints: mods.constraints,
      default: mods.hasOwnProperty('default') ? mods.default : null,
      references: mods.references
    };
  } %}

# ── Column modifiers (order-independent, safe merging) ───────────
column_modifiers
  -> column_modifier {% (d) => ({
      constraints: d[0].constraints ?? [],
      references: d[0].references ?? null,
      ...(d[0].hasOwnProperty('default') ? { default: d[0].default } : {})
    }) %}
  |  column_modifiers _ column_modifier {% (d) => {
      const prev = d[0];
      const curr = d[2];

      return {
        constraints: [
          ...(prev.constraints ?? []),
          ...(curr.constraints ?? [])
        ],
        references: curr.references ?? prev.references,
        ...(curr.hasOwnProperty('default')
          ? { default: curr.default }
          : prev.hasOwnProperty('default')
            ? { default: prev.default }
            : {})
      };
    } %}

column_modifier
  -> column_constraint {% (d) => ({ constraints: [d[0]] }) %}
  |  default_clause    {% (d) => ({ default: d[0] }) %}
  |  references_clause {% (d) => ({ references: d[0] }) %}

column_constraint
  -> PRIMARY _ KEY       {% () => 'PRIMARY KEY' %}
  |  NOT _ NULL          {% () => 'NOT NULL' %}
  |  UNIQUE              {% () => 'UNIQUE' %}
  |  AUTO_INCREMENT      {% () => 'AUTO_INCREMENT' %}
  |  AUTOINCREMENT       {% () => 'AUTO_INCREMENT' %}

default_clause
  -> DEFAULT _ value     {% (d) => d[2] %}

references_clause
  -> REFERENCES _ identifier _ lparen _ identifier _ rparen {% (d) => ({
    table: d[2].value,
    column: d[6].value
  }) %}

data_type
  -> INTEGER   {% () => 'INTEGER' %}
  |  TEXT      {% () => 'TEXT' %}
  |  BOOLEAN   {% () => 'BOOLEAN' %}

# ── DROP TABLE ────────────────────────────────────────────────────
drop_table_stmt ->
  DROP _ TABLE _ identifier _ semicolon:?
    {% (d) => ({
      type: StatementType.DROP_TABLE,
      tableName: d[4].value
    }) %}

# ── ALTER TABLE ───────────────────────────────────────────────────
alter_table_stmt ->
  ALTER _ TABLE _ identifier _ rename_table_clause _ semicolon:?
    {% (d) => ({
      type: StatementType.ALTER_TABLE,
      tableName: d[4].value,
      operation: d[6]
    }) %}

rename_table_clause ->
  RENAME _ TO _ identifier  {% (d) => ({
    type: 'RENAME',
    newName: d[4].value
  }) %}

# ── INSERT (multi-row support) ────────────────────────────────────
insert_stmt ->
  INSERT _ INTO _ identifier _ VALUES _ value_group_list _ semicolon:?
    {% (d) => ({
      type: StatementType.INSERT,
      tableName: d[4].value,
      values: d[8]
    }) %}

value_group_list
  -> value_group                                 {% (d) => [d[0]] %}
  |  value_group _ comma _ value_group_list      {% (d) => [d[0], ...d[4]] %}

value_group
  -> lparen _ value_items _ rparen               {% (d) => d[2] %}

value_items
  -> value                                 {% (d) => [d[0]] %}
  |  value _ comma _ value_items           {% (d) => [d[0], ...d[4]] %}

value
  -> string                               {% (d) => d[0].value.slice(1, -1) %}
  |  number                               {% (d) => parseFloat(d[0].value) %}
  |  boolean                              {% (d) => d[0].value.toLowerCase() === 'true' %}
  |  NULL                                 {% () => null %}

# ── SELECT (with JOIN support) ────────────────────────────────────
select_stmt ->
  SELECT _ select_list _ FROM _ identifier _ join_clause:? _ where_clause:? _ order_by_clause:? _ limit_clause:? _ semicolon:?
    {% (d) => ({
      type: StatementType.SELECT,
      columns: d[2],
      tableName: d[6].value,
      joins: d[8] || [],
      where: d[10],
      orderBy: d[12],
      limit: d[14]
    }) %}

select_list
  -> star                                 {% () => '*' %}
  |  column_list                          {% (d) => d[0] %}

column_list
  -> column_ref                                  {% (d) => [d[0]] %}
  |  column_ref _ comma _ column_list            {% (d) => [d[0], ...d[4]] %}

# Column reference can be "column" or "table.column"
column_ref
  -> identifier _ dot _ identifier               {% (d) => `${d[0].value}.${d[4].value}` %}
  |  identifier                                  {% (d) => d[0].value %}

# JOIN clause (can have multiple joins)
join_clause
  -> join                                        {% (d) => [d[0]] %}
  |  join _ join_clause                          {% (d) => [d[0], ...d[2]] %}

join
  -> join_type _ JOIN _ identifier _ ON _ join_condition {% (d) => ({
    type: d[0],
    table: d[4].value,
    on: d[8]
  }) %}

join_type
  -> INNER                                       {% () => 'INNER' %}
  |  LEFT                                        {% () => 'LEFT' %}
  |  RIGHT                                       {% () => 'RIGHT' %}
  |  null                                        {% () => 'INNER' %}

join_condition
  -> column_ref _ equals _ column_ref            {% (d) => ({
    left: d[0],
    operator: '=',
    right: d[4]
  }) %}

# ── UPDATE ───────────────────────────────────────────────────────
update_stmt ->
  UPDATE _ identifier _ SET _ assignment_list _ where_clause:? _ semicolon:?
    {% (d) => ({
      type: StatementType.UPDATE,
      tableName: d[2].value,
      assignments: d[6],
      where: d[8]
    }) %}

assignment_list
  -> assignment                                {% (d) => [d[0]] %}
  |  assignment _ comma _ assignment_list      {% (d) => [d[0], ...d[4]] %}

assignment
  -> identifier _ equals _ value               {% (d) => ({
    column: d[0].value,
    value: d[4]
  }) %}

# ── DELETE ───────────────────────────────────────────────────────
delete_stmt ->
  DELETE _ FROM _ identifier _ where_clause:? _ semicolon:?
    {% (d) => ({
      type: StatementType.DELETE,
      tableName: d[4].value,
      where: d[6]
    }) %}

# ── DESCRIBE ─────────────────────────────────────────────────────
describe_stmt ->
  DESCRIBE _ identifier _ semicolon:?
    {% (d) => ({
      type: StatementType.DESCRIBE,
      tableName: d[2].value
    }) %}

# ── SHOW TABLES ──────────────────────────────────────────────────
show_tables_stmt ->
  SHOW _ TABLES _ semicolon:?
    {% () => ({ type: StatementType.SHOW_TABLES }) %}

# ── WHERE / ORDER / LIMIT ────────────────────────────────────────
where_clause ->
  WHERE _ condition                       {% (d) => d[2] %}

condition ->
  column_ref _ operator _ value           {% (d) => ({
    column: d[0],
    operator: d[2].value,
    value: d[4]
  }) %}

order_by_clause ->
  ORDER _ BY _ column_ref _ direction     {% (d) => ({
    column: d[4],
    direction: d[6]
  }) %}

direction
  -> ASC                                  {% () => 'ASC' %}
  |  DESC                                 {% () => 'DESC' %}

limit_clause ->
  LIMIT _ number                          {% (d) => parseInt(d[2].value) %}

# ── Terminals ────────────────────────────────────────────────────
identifier -> %identifier {% (d) => d[0] %}
string -> %string {% (d) => d[0] %}
number -> %number {% (d) => d[0] %}
boolean -> %boolean {% (d) => d[0] %}
star -> %star {% (d) => d[0] %}
lparen -> %lparen {% () => null %}
rparen -> %rparen {% () => null %}
comma -> %comma {% () => null %}
semicolon -> %semicolon {% () => null %}
dot -> %dot {% () => null %}
equals -> %operator {% (d) => d[0] %}
operator -> %operator {% (d) => d[0] %}

# Keywords
CREATE -> %CREATE
TABLE -> %TABLE
DROP -> %DROP
INSERT -> %INSERT
INTO -> %INTO
VALUES -> %VALUES
SELECT -> %SELECT
FROM -> %FROM
WHERE -> %WHERE
UPDATE -> %UPDATE
SET -> %SET
DELETE -> %DELETE
ORDER -> %ORDER
BY -> %BY
ASC -> %ASC
DESC -> %DESC
LIMIT -> %LIMIT
ALTER -> %ALTER
RENAME -> %RENAME
TO -> %TO
INTEGER -> %INTEGER
TEXT -> %TEXT
BOOLEAN -> %BOOLEAN
PRIMARY -> %PRIMARY
KEY -> %KEY
NOT -> %NOT
NULL -> %NULL
UNIQUE -> %UNIQUE
AUTO_INCREMENT -> %AUTO_INCREMENT
AUTOINCREMENT -> %AUTOINCREMENT
DEFAULT -> %DEFAULT
REFERENCES -> %REFERENCES
DESCRIBE -> %DESCRIBE
SHOW -> %SHOW
TABLES -> %TABLES
JOIN -> %JOIN
ON -> %ON
INNER -> %INNER
LEFT -> %LEFT
RIGHT -> %RIGHT

# Optional whitespace
_ -> null
   | %ws _