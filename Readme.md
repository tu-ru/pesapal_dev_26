# Simple RDBMS with SQL Playground

A simple relational database management system built with TypeScript that supports a subset of SQL operations. Provides both a REPL interface and web-based SQL playground for interactive query execution.

## Architecture

Three-layer design:

1. **Frontend**: LitElement web component for SQL Playground UI
2. **Query Processing**: Parser, Lexer, AST Generator, and Executor
3. **Storage**: In-memory Database and Table management

## Supported SQL Operations

- **Create Table**: Define tables with column specifications
- **Select**: Query data with WHERE, ORDER BY, LIMIT clauses
- **Insert**: Add new rows to tables
- **Update**: Modify existing rows
- **Delete**: Remove rows from tables
- **Join Operations**: INNER JOIN, LEFT JOIN with ON clause support
- **Alter/Drop Table**: Schema modifications
- **Describe/Show Tables**: Schema inspection

**See extensive examples**: `/database/executor/execs/Readme.md` for implementation details of all operations.

## Quick Start

Follow this guide to install [Bun](https://bun.com/docs/installation), if not installed in your system.

- **Install all dependencies** `bun install`
- **Run SQL playground (UI)** `bun run dev`
- **Run REPL via terminal** `bun run repl`

**NB**: When using the terminal version of `REPL` type `.help` to get available commands

## Testing SQL operations
For testing all SQL operations, run this command `bun run vitest`

## Tech Stack

- **Runtime**: Bun
- **Language**: TypeScript
- **Frontend**: LitElement
- **Parsing**: Nearley + Moo
- **Testing**: Vitest
- **Build**: Vite

## Acknowledgments

This project combines AI-powered assistance with human intervention:

### AI Contributions:

- Initial codebase scaffolding
- Grammar rule generation for SQL parser
- TypeScript interface definitions
- Basic CRUD implementation patterns and operations
- Writing sample parser tests

### Human Interventions:

- Architecture design decisions
- Critical debugging of parser edge cases
- Compatibility enhancements 
- Integration logic between components
- Comprehensive testing implementation

---
