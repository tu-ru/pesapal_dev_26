import { describe, it, expect } from 'vitest';
import { parseSQL } from '../database/parser';

describe('SQL Parser - Extended Features', () => {
  describe('AUTO_INCREMENT', () => {
    it('parses AUTO_INCREMENT constraint', () => {
      const ast = parseSQL('CREATE TABLE users (id INTEGER AUTO_INCREMENT)', true);

      expect(ast.columns[0].constraints).toContain('AUTO_INCREMENT');
    });

    it('parses AUTOINCREMENT (SQLite style)', () => {
      const ast = parseSQL('CREATE TABLE users (id INTEGER AUTOINCREMENT)', true);

      expect(ast.columns[0].constraints).toContain('AUTO_INCREMENT');
    });

    it('combines AUTO_INCREMENT with PRIMARY KEY', () => {
      const ast = parseSQL('CREATE TABLE users (id INTEGER PRIMARY KEY AUTO_INCREMENT)', true);

      expect(ast.columns[0].constraints).toContain('PRIMARY KEY');
      expect(ast.columns[0].constraints).toContain('AUTO_INCREMENT');
    });

    it('combines AUTO_INCREMENT with NOT NULL', () => {
      const ast = parseSQL('CREATE TABLE users (id INTEGER AUTO_INCREMENT NOT NULL)', true);

      expect(ast.columns[0].constraints).toContain('AUTO_INCREMENT');
      expect(ast.columns[0].constraints).toContain('NOT NULL');
    });
  });

  describe('DEFAULT Values', () => {
    it('parses DEFAULT with integer', () => {
      const ast = parseSQL('CREATE TABLE users (age INTEGER DEFAULT 18)', true);

      expect(ast.columns[0].default).toBe(18);
    });

    it('parses DEFAULT with string', () => {
      const ast = parseSQL("CREATE TABLE users (status TEXT DEFAULT 'active')", true);

      expect(ast.columns[0].default).toBe('active');
    });

    it('parses DEFAULT with boolean', () => {
      const ast = parseSQL('CREATE TABLE users (active BOOLEAN DEFAULT true)', true);

      expect(ast.columns[0].default).toBe(true);
    });

    it('parses DEFAULT with NULL', () => {
      const ast = parseSQL('CREATE TABLE users (bio TEXT DEFAULT NULL)', true);

      expect(ast.columns[0].default).toBe(null);
    });

    it('combines DEFAULT with NOT NULL', () => {
      const ast = parseSQL('CREATE TABLE users (age INTEGER DEFAULT 18 NOT NULL)', true);

      expect(ast.columns[0].default).toBe(18);
      expect(ast.columns[0].constraints).toContain('NOT NULL');
    });

    it('handles multiple columns with different defaults', () => {
      const ast = parseSQL(
        `
        CREATE TABLE users (
          age INTEGER DEFAULT 18,
          status TEXT DEFAULT 'pending',
          active BOOLEAN DEFAULT false
        )
      `,
        true
      );

      expect(ast.columns[0].default).toBe(18);
      expect(ast.columns[1].default).toBe('pending');
      expect(ast.columns[2].default).toBe(false);
    });
  });

  describe('REFERENCES (Foreign Keys)', () => {
    it('parses REFERENCES clause', () => {
      const ast = parseSQL('CREATE TABLE posts (user_id INTEGER REFERENCES users(id))', true);

      expect(ast.columns[0].references).toEqual({
        table: 'users',
        column: 'id'
      });
    });

    it('combines REFERENCES with NOT NULL', () => {
      const ast = parseSQL(
        'CREATE TABLE posts (user_id INTEGER NOT NULL REFERENCES users(id))',
        true
      );

      expect(ast.columns[0].constraints).toContain('NOT NULL');
      expect(ast.columns[0].references).toEqual({
        table: 'users',
        column: 'id'
      });
    });

    it('handles multiple foreign keys in one table', () => {
      const ast = parseSQL(
        `
        CREATE TABLE comments (
          post_id INTEGER REFERENCES posts(id),
          user_id INTEGER REFERENCES users(id)
        )
      `,
        true
      );

      expect(ast.columns[0].references).toEqual({
        table: 'posts',
        column: 'id'
      });
      expect(ast.columns[1].references).toEqual({
        table: 'users',
        column: 'id'
      });
    });
  });

  describe('Complex Column Definitions', () => {
    it('parses column with all features combined', () => {
      const ast = parseSQL(
        `
        CREATE TABLE users (
          id INTEGER PRIMARY KEY AUTO_INCREMENT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          age INTEGER DEFAULT 18 NOT NULL,
          status TEXT DEFAULT 'active'
        )
      `,
        true
      );

      // id column
      expect(ast.columns[0].constraints).toContain('PRIMARY KEY');
      expect(ast.columns[0].constraints).toContain('AUTO_INCREMENT');
      expect(ast.columns[0].constraints).toContain('NOT NULL');

      // email column
      expect(ast.columns[1].constraints).toContain('UNIQUE');
      expect(ast.columns[1].constraints).toContain('NOT NULL');

      // age column
      expect(ast.columns[2].default).toBe(18);
      expect(ast.columns[2].constraints).toContain('NOT NULL');

      // status column
      expect(ast.columns[3].default).toBe('active');
    });

    it('parses relational schema with foreign keys', () => {
      const ast = parseSQL(
        `
        CREATE TABLE posts (
          id INTEGER PRIMARY KEY AUTO_INCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id),
          title TEXT NOT NULL,
          status TEXT DEFAULT 'draft',
          views INTEGER DEFAULT 0
        )
      `,
        true
      );

      expect(ast.tableName).toBe('posts');
      expect(ast.columns).toHaveLength(5);

      // user_id with foreign key
      expect(ast.columns[1].references).toEqual({
        table: 'users',
        column: 'id'
      });
      expect(ast.columns[1].constraints).toContain('NOT NULL');
    });
  });

  describe('DESCRIBE Statement', () => {
    it('parses DESCRIBE command', () => {
      const ast = parseSQL('DESCRIBE users', true);

      expect(ast).toEqual({
        type: 'DESCRIBE',
        tableName: 'users'
      });
    });

    it('parses DESCRIBE with semicolon', () => {
      const ast = parseSQL('DESCRIBE users;', true);

      expect(ast.type).toBe('DESCRIBE');
      expect(ast.tableName).toBe('users');
    });

    it('parses DESCRIBE with different table names', () => {
      const tables = ['users', 'posts', 'comments', 'user_profiles'];

      tables.forEach((table) => {
        const ast = parseSQL(`DESCRIBE ${table}`, true);
        expect(ast.tableName).toBe(table);
      });
    });
  });

  describe('SHOW TABLES Statement', () => {
    it('parses SHOW TABLES command', () => {
      const ast = parseSQL('SHOW TABLES', true);

      expect(ast).toEqual({
        type: 'SHOW_TABLES'
      });
    });

    it('parses SHOW TABLES with semicolon', () => {
      const ast = parseSQL('SHOW TABLES;', true);

      expect(ast.type).toBe('SHOW_TABLES');
    });
  });

  describe('NULL Values in INSERT', () => {
    it('parses NULL in INSERT VALUES', () => {
      const ast = parseSQL('INSERT INTO users VALUES (1, NULL, true)', true);

      expect(ast.values[0]).toEqual([1, null, true]);
    });

    it('handles multiple NULL values', () => {
      const ast = parseSQL('INSERT INTO users VALUES (NULL, NULL, NULL)', true);

      expect(ast.values[0]).toEqual([null, null, null]);
    });

    it('mixes NULL with other value types', () => {
      const ast = parseSQL(`INSERT INTO users VALUES (1, 'Alice', NULL, 25, NULL)`, true);

      expect(ast.values[0]).toEqual([1, 'Alice', null, 25, null]);
    });
  });

  describe('Real-World RDBMS Schemas', () => {
    it('creates a complete user authentication table', () => {
      const ast = parseSQL(
        `
        CREATE TABLE users (
          id INTEGER PRIMARY KEY AUTO_INCREMENT,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT true,
          login_count INTEGER DEFAULT 0
        )
      `,
        true
      );

      expect(ast.tableName).toBe('users');
      expect(ast.columns[0].constraints).toContain('PRIMARY KEY');
      expect(ast.columns[0].constraints).toContain('AUTO_INCREMENT');
      expect(ast.columns[1].constraints).toContain('UNIQUE');
      expect(ast.columns[3].default).toBe(0);
      expect(ast.columns[4].default).toBe(true);
    });

    it('creates a relational blog schema', () => {
      const ast = parseSQL(
        `
        CREATE TABLE comments (
          id INTEGER PRIMARY KEY AUTO_INCREMENT,
          post_id INTEGER NOT NULL REFERENCES posts(id),
          user_id INTEGER NOT NULL REFERENCES users(id),
          content TEXT NOT NULL,
          created_at INTEGER DEFAULT 0,
          is_deleted BOOLEAN DEFAULT false
        )
      `,
        true
      );

      expect(ast.columns[1].references).toEqual({ table: 'posts', column: 'id' });
      expect(ast.columns[2].references).toEqual({ table: 'users', column: 'id' });
      expect(ast.columns[4].default).toBe(0);
      expect(ast.columns[5].default).toBe(false);
    });

    it('creates an e-commerce order table', () => {
      const ast = parseSQL(
        `
        CREATE TABLE orders (
          id INTEGER PRIMARY KEY AUTO_INCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id),
          total_amount INTEGER NOT NULL,
          status TEXT DEFAULT 'pending',
          created_at INTEGER DEFAULT 0,
          is_paid BOOLEAN DEFAULT false
        )
      `,
        true
      );

      expect(ast.columns).toHaveLength(6);
      expect(ast.columns[1].references.table).toBe('users');
      expect(ast.columns[3].default).toBe('pending');
      expect(ast.columns[5].default).toBe(false);
    });
  });

  describe('Backwards Compatibility', () => {
    it('still parses tables without new features', () => {
      const ast = parseSQL('CREATE TABLE simple (id INTEGER, name TEXT)', true);

      expect(ast.columns[0].default).toBe(null);
      expect(ast.columns[0].references).toBe(null);
      expect(ast.columns[0].constraints).toEqual([]);
    });

    it('handles mix of old and new syntax', () => {
      const ast = parseSQL(
        `
        CREATE TABLE mixed (
          old_id INTEGER,
          new_id INTEGER PRIMARY KEY AUTO_INCREMENT,
          old_name TEXT,
          new_email TEXT UNIQUE NOT NULL DEFAULT 'none'
        )
      `,
        true
      );

      // Old style columns
      expect(ast.columns[0].constraints).toEqual([]);
      expect(ast.columns[0].default).toBe(null);

      // New style columns
      expect(ast.columns[1].constraints).toContain('AUTO_INCREMENT');
      expect(ast.columns[3].default).toBe('none');
    });
  });
});
