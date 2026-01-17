#### REPL TEST COMMANDS

##### Basic level commands

```sql
CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, active BOOLEAN);
INSERT INTO users VALUES (1, 'Samuel', true), (2, 'Steven', false), (3, 'Zedd', true), (4, 'Filyne', false);
-- Single insert
INSERT INTO users VALUES (1, 'Kamau', false)
DELETE FROM users WHERE id = 1;
SELECT * FROM users;

DELETE FROM users WHERE active = false;
SELECT * FROM users;

DELETE FROM users;
SELECT * FROM users;

DELETE FROM nonexistent; -- Should fail
DELETE FROM users WHERE nonexistent = 1; -- Should fail

DROP TABLE users;
```

---

##### Intermediate level commands

`SHOW TABLES` use this before `DESCRIBE EMPLOYEES` to fetch available tables

```sql
-- Complete workflow test
CREATE TABLE employees ( id INTEGER PRIMARY KEY, name TEXT NOT NULL, department TEXT, salary INTEGER, active BOOLEAN DEFAULT true);

INSERT INTO employees VALUES (1, 'Kamau', 'Engineering', 80000, true), (2, 'Njoroge', 'Sales', 60000, true), (3, 'Wangui', 'Engineering', 90000, false), (4, 'Ndungu', 'Marketing', 75000, true);

DESCRIBE employees;

SELECT * FROM employees;
SELECT name, department FROM employees WHERE active = true;
SELECT * FROM employees WHERE salary > 70000 ORDER BY salary DESC;
SELECT * FROM employees WHERE department = 'Engineering' LIMIT 2;

UPDATE employees SET salary = 85000 WHERE id = 1;
UPDATE employees SET active = false WHERE department = 'Sales';

DELETE FROM employees WHERE active = false;
DELETE FROM employees WHERE id = 4;

SELECT * FROM employees;
```

---

##### Pro level 3 commands (With relationships)

```sql
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER REFERENCES departments(id));

INSERT INTO departments VALUES (1, 'Accounting');
INSERT INTO departments VALUES (2, 'Cook');

-- Should work:
INSERT INTO employees VALUES (1, 'Njoroge', 1);
UPDATE employees SET department_id = 1 WHERE id = 1;

-- Should fail:
INSERT INTO employees VALUES (2, 'Waturu', 99);  -- department 99 doesn't exist
UPDATE employees SET department_id = 99 WHERE id = 1;  -- department 99 doesn't exist

-- Should work (NULL allowed):
INSERT INTO employees VALUES (3, 'Consultant', NULL);
UPDATE employees SET department_id = NULL WHERE id = 1;
```

---

##### Advanced level 4 commands (Referential integrity)

```sql
-- Setup
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER REFERENCES departments(id));

INSERT INTO departments VALUES (1, 'Accounting');
INSERT INTO departments VALUES (2, 'Engineering');

INSERT INTO employees VALUES (1, 'Alice', 1);  -- References Accounting
INSERT INTO employees VALUES (2, 'Bob', 2);    -- References Engineering

-- Try to delete department 1 (has employees referencing it)
DELETE FROM departments WHERE id = 1;
-- Expected error: Cannot delete row from 'departments' (id=1) because it is referenced by 1 row(s) in 'employees'

-- Try to delete department 2 (also has references)
DELETE FROM departments WHERE id = 2;
-- Expected error: Cannot delete row from 'departments' (id=2) because it is referenced by 1 row(s) in 'employees'

-- First delete the referencing employee
DELETE FROM employees WHERE department_id = 1;

-- Now should be able to delete department 1
DELETE FROM departments WHERE id = 1;
-- Should succeed

-- Test delete all from departments (should fail if any employees exist)
DELETE FROM departments;
-- Expected error if any employees reference any departments

```

_Testing drop with referential integrity_

```sql
-- Create tables with foreign key
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER REFERENCES departments(id));

-- Try to drop with foreign key reference (should fail)
DROP TABLE departments;
-- Expected: Cannot drop table 'departments' because it is referenced by foreign key(s) in: employees

-- Drop the referencing table first
DROP TABLE employees;

-- Now should work
DROP TABLE departments;

-- Verify
SHOW TABLES;
-- Should show no tables

-- Test error cases
DROP TABLE nonexistent;
-- Expected: Table 'nonexistent' does not exist

DROP TABLE;
-- Expected: Table name is required for DROP TABLE
```

---

_testing joins (new_update)_

```sql
-- Create tables
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);

CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER REFERENCES departments(id));

-- Insert test data
INSERT INTO departments VALUES (1, 'Engineering'), (2, 'Sales'), (3, 'HR');
INSERT INTO employees VALUES (1, 'Alice', 1), (2, 'Bob', 1), (3, 'Carol', 2), (4, 'Dave', NULL);

-- JOIN Test Queries

-- 1. INNER JOIN - Get employees with their departments
SELECT employees.name, departments.name  FROM employees INNER JOIN departments ON employees.department_id = departments.id;

-- 2. LEFT JOIN - Get all employees including those without departments
SELECT employees.name, departments.name FROM employees LEFT JOIN departments ON employees.department_id = departments.id;

-- 4. JOIN with WHERE clause
SELECT employees.name, departments.name FROM employees JOIN departments ON employees.department_id = departments.id WHERE departments.name = 'Engineering';

-- 5. JOIN with ORDER BY
SELECT employees.name, departments.name FROM employees LEFT JOIN departments ON employees.department_id = departments.id ORDER BY departments.name ASC;
```

---
