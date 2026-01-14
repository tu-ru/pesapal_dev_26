# Guide map

### Phase 1 – Foundation & Parser Basics

**Expected**:

- Project setup with `bun init` ✔
- **Lexer** + **grammar** that reliably parses: • `CREATE TABLE` (with column name + type: INTEGER/TEXT/BOOLEAN) • `INSERT INTO` … VALUES (single & multi-row) • `SELECT` \* `FROM` table
- `AST` output is clean and typed **How**: Use `nearley/moo` combo. Start with minimal grammar, test heavily with vitest. Compile grammar to JS. Keep parser simple — and easy to maintain.

### Phase 2 – Storage & Basic CRUD Execution

**Expected**:

- In-memory Database + Table classes
- Full CRUD working via AST: CREATE → INSERT → SELECT (basic) → UPDATE → DELETE
- Simple type checking on insert/update
- Basic WHERE clause support (col = value, col > value, etc. — single condition) **How**: Represent rows as arrays (fixed order per schema). Implement executor as switch on AST type. Use simple loop + predicate function for WHERE. Add basic error messages.

### Phase 3 – Constraints & Hash-based Primary Key Index

**Expected**:

- Support for PRIMARY KEY (uniqueness + fast lookup)
- NOT NULL and UNIQUE constraints enforced on INSERT/UPDATE
- Hash index (Map) on PK column → used to accelerate SELECT WHERE pk = ? **How**: Scan columns on table creation to detect PK. Maintain Map<pkValue, rowIndex> in Table. Check uniqueness + existence before insert/update. Use index in executor when condition matches PK equality.

### Phase 4 – Query Polish (ORDER, LIMIT, simple projection)

**Expected**:

- SELECT col1, col2 (instead of only \*)
- ORDER BY col [ASC|DESC]
- LIMIT n **How**: Add grammar rules for column list, ORDER BY, LIMIT. Implement sort after filtering (simple JS array.sort). Slice result array for LIMIT.

### Phase 5 – REPL Interface

**Expected**:

- Interactive command-line REPL (readline)
- Nice UX: prompt, error printing, basic table output formatting
- Meta commands: .tables, .exit, .help **How**: Use readline + chalk. Parse each line → execute → pretty-print results or errors. Keep formatting simple (pipe-separated columns).

### Phase 6 – Minimal Web Demo + Tests

**Expected**:

- Trivial web app that demonstrates CRUD (Express + basic HTML form or htmx)
- Executes real SQL against your engine and shows results
- Solid test coverage for parser + core operations (20–35 good tests) **How**: Expose simple POST /query endpoint. Use minimal HTML + fetch. Focus tests on happy paths + important edge cases (duplicate PK, type error, missing table).

### Phase 7 – Final Polish & Submission Package

**Expected**:

- Excellent README (architecture, features, limitations, run instructions)
- Clear trade-off explanations
- 2–3 minute demo video (REPL + web)
- Clean code, consistent style, no major bugs **How**: Write README first (helps clarify thinking). Refactor for readability. Record demo. Submit with confidence.
