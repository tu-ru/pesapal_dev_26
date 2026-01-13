
# Simple RDBMS

## Pesapal Junior Developer Challenge 2026

A small relational database built from scratch.
It supports a basic SQL subset, runs fully in memory like redis, and includes a CLI REPL and a simple web demo.

The goal of this project is to show how core database concepts work under the hood: parsing, storage, constraints, indexing, and query execution.

---

## What This Project Shows

- How SQL can be parsed into an AST
- How tables, rows, and schemas can be modeled in memory
- How basic constraints and indexes are enforced
- How queries move through a simple execution pipeline
- How to ship a complete, testable system with a clear scope

---

## Tech Stack

- **TypeScript** – Strong typing for schemas, ASTs, and execution logic
- **Bun** – Runtime and package manager (fast startup, simple web server)
- **nearley + moo** – SQL lexer and parser
- **Vitest** – Tests for the parser and database operations
- **readline + chalk** – Interactive REPL
- **Express** – Minimal HTTP layer for the web demo
- **In-memory storage** using Maps with a hash index on primary keys

---

## Features

### SQL Support

- **DDL**
  - `CREATE TABLE`
  - Column types: `INTEGER`, `TEXT`, `BOOLEAN`

- **DML**
  - `INSERT` (single and multiple rows)
  - `SELECT`
  - `UPDATE`
  - `DELETE`

### Queries

- Column selection or `SELECT *`
- Single `WHERE` condition
  (`=`, `!=`, `<`, `>`, `<=`, `>=`)
- `ORDER BY column ASC|DESC`
- `LIMIT`

### Constraints & Indexing

- `PRIMARY KEY` (unique + indexed)
- `UNIQUE`
- `NOT NULL`
- Hash index on primary key for fast lookups

### Interfaces

- **REPL**
  - Run SQL commands interactively
  - Helper commands: `.tables`, `.help`, `.exit`

- **Web Demo**
  - Run SQL queries in the browser
  - View results in a simple UI

---

## Project Structure

```

pesapal-db/
├── src/
│   ├── parser/      # SQL grammar, lexer, AST
│   ├── storage/     # Database, tables, indexes
│   ├── executor/    # Query execution logic
│   ├── repl/        # CLI interface
│   └── web/         # Web demo server + UI
├── tests/           # Vitest test suite
├── package.json
├── bunfig.toml
└── README.md

````

---

## Running the Project

**Requirements:** `Bun ≥ 1.1`

```bash
# Install dependencies
bun install

# Compile the SQL grammar
bunx nearleyc src/parser/grammar.ne -o src/parser/grammar.js

# Start the REPL
bun run repl

# Start the web demo
bun run web
# http://localhost:3000
````

---

## Running Tests

```bash
bun test
```

---

## Limitations (By Design)

* In-memory only (no persistence)
* No transactions or concurrency
* WHERE supports only one condition
* No joins or aggregations
* Error handling is helpful but minimal

These trade-offs were intentional to keep the system small, understandable, and correct.

---

## Why Bun?

Bun provides fast startup, a built-in server, and a smooth developer experience.
It keeps the REPL and web demo lightweight and easy to run without extra tooling.

---

## Author

**Samwel Muiruri Waturu**
Nairobi, Kenya

Submission for the Pesapal Junior Developer Challenge 2026
Built in January 2026



---

If you want, next we can:
- Rename the project to something more product-leaning
- Tighten the wording even more for judges
- Add a short **“Design Decisions”** section (very strong for reviews)

