import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { createSession, executeInSession, getLastResult } from '../database/executor/state-manager';
import { parse } from '../database/parser';

interface TableData {
  name: string;
  rows: any[];
  columns: string[];
  schema?: any[];
}

@customElement('sql-playground')
export class SqlPlayground extends LitElement {
  @state()
  private session = createSession();

  @state()
  private tables: TableData[] = [];

  @state()
  private selectedTable: string | null = null;

  @state()
  private sqlQuery = `SELECT * FROM employees LIMIT 5`;

  @state()
  private output: { type: 'success' | 'error' | 'info'; message: string; data?: any }[] = [];

  @state()
  private isLoading = false;

  @state()
  private selectedQuery: string = '';

  private queryExamples = [
    { name: 'Employees by Salary', sql: 'SELECT * FROM employees ORDER BY salary DESC' },
    { name: 'Active Employees', sql: 'SELECT * FROM employees WHERE active = true' },
    {
      name: 'Department Stats',
      sql: 'SELECT department, COUNT(*) as count FROM employees GROUP BY department'
    },
    {
      name: 'Joins Example',
      sql: 'SELECT e.name, e.department, d.location FROM employees e JOIN departments d ON e.department_id = d.id'
    },
    { name: 'Show Tables', sql: 'SHOW TABLES' },
    { name: 'Describe Table', sql: 'DESCRIBE employees' }
  ];

  private dummyDataScripts = {
    basic: `
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT,
  salary INTEGER,
  active BOOLEAN DEFAULT true
);

INSERT INTO employees VALUES 
(1, 'Alice Johnson', 'Engineering', 85000, true),
(2, 'Bob Smith', 'Sales', 65000, true),
(3, 'Charlie Davis', 'Marketing', 72000, false),
(4, 'Diana Miller', 'Engineering', 92000, true),
(5, 'Eve Wilson', 'Sales', 58000, true);
    `,
    advanced: `
CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT
);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department_id INTEGER,
  salary INTEGER,
  hire_date TEXT
);

CREATE TABLE projects (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  budget INTEGER,
  department_id INTEGER
);

INSERT INTO departments VALUES 
(1, 'Engineering', 'New York'),
(2, 'Sales', 'Chicago'),
(3, 'Marketing', 'San Francisco');

INSERT INTO employees VALUES 
(1, 'Alice Johnson', 1, 85000, '2022-01-15'),
(2, 'Bob Smith', 2, 65000, '2022-03-20'),
(3, 'Charlie Davis', 3, 72000, '2021-11-05'),
(4, 'Diana Miller', 1, 92000, '2020-09-12'),
(5, 'Eve Wilson', 2, 58000, '2023-02-28');

INSERT INTO projects VALUES 
(1, 'Project Alpha', 100000, 1),
(2, 'Project Beta', 75000, 2),
(3, 'Project Gamma', 150000, 1),
(4, 'Project Delta', 50000, 3);
    `,
    ecommerce: `
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  country TEXT
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  price REAL,
  category TEXT,
  stock INTEGER
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER,
  product_id INTEGER,
  quantity INTEGER,
  order_date TEXT
);

INSERT INTO customers VALUES 
(1, 'John Doe', 'john@example.com', 'USA'),
(2, 'Jane Smith', 'jane@example.com', 'Canada'),
(3, 'Mike Johnson', 'mike@example.com', 'UK'),
(4, 'Sarah Wilson', 'sarah@example.com', 'Australia');

INSERT INTO products VALUES 
(1, 'Laptop Pro', 1299.99, 'Electronics', 50),
(2, 'Desk Chair', 299.99, 'Furniture', 100),
(3, 'Wireless Mouse', 49.99, 'Electronics', 200),
(4, 'Notebook Set', 24.99, 'Stationery', 300);

INSERT INTO orders VALUES 
(1, 1, 1, 1, '2024-01-15'),
(2, 1, 3, 2, '2024-01-15'),
(3, 2, 2, 1, '2024-01-16'),
(4, 3, 4, 5, '2024-01-17'),
(5, 4, 1, 2, '2024-01-18');
    `
  };

  connectedCallback() {
    super.connectedCallback();
    this.addOutput('info', 'SQL Playground ready. Load sample data or start creating tables.');
  }

  private async loadTables() {
    try {
      const result = await this.executeSQL('SHOW TABLES');
      if (result?.data && Array.isArray(result.data)) {
        const tableNames = result.data
          .map((row: any) => {
            if (row && typeof row === 'object') {
              return row.Name || row.name || Object.values(row)[0];
            }
            return String(row);
          })
          .filter(Boolean);

        const tables: TableData[] = [];

        for (const tableName of tableNames) {
          try {
            const dataResult = await this.executeSQL(`SELECT * FROM ${tableName} LIMIT 10`);
            const columns = dataResult?.data?.[0] ? Object.keys(dataResult.data[0]) : [];

            tables.push({
              name: String(tableName),
              rows: dataResult?.data || [],
              columns: columns
            });
          } catch (error) {
            tables.push({
              name: String(tableName),
              rows: [],
              columns: []
            });
          }
        }

        this.tables = tables;
        if (tableNames.length > 0 && !this.selectedTable) {
          this.selectedTable = String(tableNames[0]);
        }
      } else {
        this.tables = [];
      }
    } catch (error) {
      this.tables = [];
    }
  }

  private async executeSQL(sql: string) {
    try {
      const statement = parse(sql);
      this.session = executeInSession(this.session, statement);
      const result = getLastResult(this.session);
      return result;
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  private async executeQuery() {
    const query = this.sqlQuery.trim();
    if (!query) return;

    this.isLoading = true;
    this.addOutput('info', `> ${query}`);

    try {
      const result = await this.executeSQL(query);

      if (result?.success) {
        if (result.data) {
          this.addOutput(
            'success',
            `✓ Query executed (${result.data.length} row${result.data.length !== 1 ? 's' : ''})`,
            result.data
          );
        } else if (result.message) {
          this.addOutput('success', `✓ ${result.message}`);
        } else {
          this.addOutput('success', '✓ Command executed successfully');
        }

        // Reload tables if query affected database structure
        const lowerQuery = query.toLowerCase();
        if (
          lowerQuery.includes('create') ||
          lowerQuery.includes('drop') ||
          lowerQuery.includes('insert') ||
          lowerQuery.includes('delete') ||
          lowerQuery.includes('update') ||
          lowerQuery.includes('alter')
        ) {
          await this.loadTables();
        }
      } else {
        this.addOutput('error', `✗ ${result?.error || 'Unknown error'}`);
      }
    } catch (error: any) {
      this.addOutput('error', `✗ ${error.message}`);
    } finally {
      this.isLoading = false;
    }
  }

  private async loadSampleData(type: 'basic' | 'advanced' | 'ecommerce') {
    this.isLoading = true;
    this.addOutput('info', `Loading ${type} sample data...`);

    try {
      // Clear existing state
      this.session = createSession();
      this.tables = [];
      this.selectedTable = null;
      this.output = [];
      this.sqlQuery = `SELECT * FROM employees LIMIT 5`;

      // Get the script
      const script = this.dummyDataScripts[type];

      // Execute each statement
      const statements = script
        .split(';')
        .map((stmt) => stmt.trim())
        .filter((stmt) => stmt.length > 0);

      for (const stmt of statements) {
        if (stmt) {
          await this.executeSQL(stmt);
        }
      }

      // Load the created tables
      await this.loadTables();
      this.addOutput('success', `✓ ${type} sample data loaded successfully`);
    } catch (error: any) {
      this.addOutput('error', `✗ Failed to load sample data: ${error.message}`);
    } finally {
      this.isLoading = false;
    }
  }

  private async clearDatabase() {
    if (!confirm('Clear all tables and data?')) return;

    try {
      // Get all tables
      const result = await this.executeSQL('SHOW TABLES');
      if (result?.data) {
        const tables = result.data.map((row: any) => {
          if (row && typeof row === 'object') {
            return row.Name || row.name || Object.values(row)[0];
          }
          return String(row);
        });

        // Drop all tables
        for (const table of tables) {
          await this.executeSQL(`DROP TABLE ${table}`);
        }
      }

      this.session = createSession();
      this.tables = [];
      this.selectedTable = null;
      this.output = [];
      this.addOutput('success', '✓ Database cleared');
    } catch (error: any) {
      this.addOutput('error', `✗ ${error.message}`);
    }
  }

  private addOutput(type: 'success' | 'error' | 'info', message: string, data?: any) {
    this.output = [...this.output, { type, message, data }];
    // Keep only last 20 outputs
    if (this.output.length > 20) {
      this.output = this.output.slice(-20);
    }
  }

  private clearOutput() {
    this.output = [];
  }

  private formatValue(value: any): string {
    if (value === null) return 'NULL';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  render() {
    return html`
      <div class="playground">
        <!-- Header -->
        <header class="header">
          <div class="header-left">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="currentColor" />
              <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2" />
              <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2" />
            </svg>
            <h1>SQL Playground</h1>
          </div>
          <div class="header-actions">
            <button class="btn-secondary" @click=${this.clearDatabase} ?disabled=${this.isLoading}>
              Clear DB
            </button>
            <button class="btn-secondary" @click=${this.clearOutput} ?disabled=${this.isLoading}>
              Clear Output
            </button>
          </div>
        </header>

        <div class="main-content">
          <!-- Left Panel - Tables -->
          <div class="left-panel">
            <div class="tables-section">
              <div class="section-header">
                <h2>Tables</h2>
                <span class="table-count"
                  >${this.tables.length} table${this.tables.length !== 1 ? 's' : ''}</span
                >
              </div>

              ${this.tables.length === 0 ?
                html`
                  <div class="empty-state">
                    <p>No tables in database</p>
                    <div class="sample-buttons">
                      <button
                        class="btn-primary"
                        @click=${() => this.loadSampleData('basic')}
                        ?disabled=${this.isLoading}>
                        Load Basic Example
                      </button>
                      <button
                        class="btn-secondary"
                        @click=${() => this.loadSampleData('advanced')}
                        ?disabled=${this.isLoading}>
                        Load Advanced
                      </button>
                      <button
                        class="btn-secondary"
                        @click=${() => this.loadSampleData('ecommerce')}
                        ?disabled=${this.isLoading}>
                        Load E-commerce
                      </button>
                    </div>
                  </div>
                `
              : html`
                  <div class="tables-list">
                    ${this.tables.map(
                      (table) => html`
                        <div
                          class="table-card ${this.selectedTable === table.name ? 'selected' : ''}"
                          @click=${() => (this.selectedTable = table.name)}>
                          <div class="table-header">
                            <h3>${table.name}</h3>
                            <span class="row-count"
                              >${table.rows.length} row${table.rows.length !== 1 ? 's' : ''}</span
                            >
                          </div>
                          <div class="table-columns">
                            ${table.columns
                              .slice(0, 3)
                              .map((col) => html` <span class="column-tag">${col}</span> `)}
                            ${table.columns.length > 3 ?
                              html`
                                <span class="column-tag">+${table.columns.length - 3} more</span>
                              `
                            : ''}
                          </div>
                          <div class="table-actions">
                            <button
                              class="btn-icon"
                              @click=${(e: Event) => {
                                e.stopPropagation();
                                this.sqlQuery = `SELECT * FROM ${table.name}`;
                              }}
                              title="Select all">
                              SELECT
                            </button>
                            <button
                              class="btn-icon"
                              @click=${(e: Event) => {
                                e.stopPropagation();
                                this.sqlQuery = `DESCRIBE ${table.name}`;
                              }}
                              title="Show schema">
                              SCHEMA
                            </button>
                          </div>
                        </div>
                      `
                    )}
                  </div>
                  
                `}
            </div>

            <div class="output-section">
              <div class="section-header">
                <h2>Output</h2>
                <span class="output-count"
                  >${this.output.length} message${this.output.length !== 1 ? 's' : ''}</span
                >
              </div>
              <div class="output-container">
                ${this.output.length === 0 ?
                  html`
                    <div class="empty-output">No output yet. Execute a query to see results.</div>
                  `
                : html`
                    ${this.output.map(
                      (item, index) => html`
                        <div class="output-item ${item.type}">
                          <span class="output-icon">
                            ${item.type === 'success' ? '✓'
                            : item.type === 'error' ? '✗'
                            : 'ℹ'}
                          </span>
                          <span class="output-message">${item.message}</span>
                          ${item.data ?
                            html` <div class="output-data"> ${this.renderData(item.data)} </div> `
                          : ''}
                        </div>
                      `
                    )}
                  `}
                ${this.isLoading ?
                  html`
                    <div class="loading-output">
                      <div class="spinner"></div>
                      <span>Executing query...</span>
                    </div>
                  `
                : ''}
              </div>
            </div>
          </div>

          <!-- Right Panel - SQL Editor -->
          <div class="right-panel">
            <div class="editor-section">
              <div class="section-header">
                <h2>SQL Editor</h2>
                <div class="editor-actions">
                  <button
                    class="btn-secondary"
                    @click=${() => (this.sqlQuery = '')}
                    ?disabled=${this.isLoading}>
                    Clear
                  </button>
                  <button
                    class="btn-primary"
                    @click=${this.executeQuery}
                    ?disabled=${!this.sqlQuery.trim() || this.isLoading}>
                    ${this.isLoading ? 'Executing...' : 'Execute (Ctrl+Enter)'}
                  </button>
                </div>
              </div>

              <div class="sql-editor-container">
                <textarea
                  class="sql-editor"
                  .value=${this.sqlQuery}
                  @input=${(e: Event) => {
                    this.sqlQuery = (e.target as HTMLTextAreaElement).value;
                  }}
                  @keydown=${(e: KeyboardEvent) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      this.executeQuery();
                    }
                  }}
                  placeholder="Enter SQL query..."
                  ?disabled=${this.isLoading}></textarea>
              </div>

              <div class="query-examples">
                <h3>Example Queries</h3>
                <div class="examples-grid">
                  ${this.queryExamples.map(
                    (example) => html`
                      <button
                        class="example-btn ${this.selectedQuery === example.sql ? 'selected' : ''}"
                        @click=${() => {
                          this.selectedQuery = example.sql;
                          this.sqlQuery = example.sql;
                        }}>
                        <span class="example-name">${example.name}</span>
                        <span class="example-sql">${example.sql}</span>
                      </button>
                    `
                  )}
                </div>
              </div>

              <div class="quick-actions">
                <h3>Quick Actions</h3>
                <div class="actions-grid">
                  <button class="action-btn" @click=${() => (this.sqlQuery = 'SHOW TABLES')}>
                    Show Tables
                  </button>
                  <button
                    class="action-btn"
                    @click=${() =>
                      (this.sqlQuery =
                        'CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, email TEXT)')}>
                    Create Table
                  </button>
                  <button
                    class="action-btn"
                    @click=${() => {
                      if (this.selectedTable) {
                        this.sqlQuery = `INSERT INTO ${this.selectedTable} VALUES (...)`;
                      } else {
                        this.sqlQuery = 'INSERT INTO users VALUES (1, "test", "test@example.com")';
                      }
                    }}>
                    Insert Data
                  </button>
                  <button
                    class="action-btn"
                    @click=${() => {
                      if (this.selectedTable) {
                        this.sqlQuery = `DROP TABLE ${this.selectedTable}`;
                      } else {
                        this.sqlQuery = 'DROP TABLE users';
                      }
                    }}>
                    Drop Table
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderData(data: any) {
    if (!Array.isArray(data) || data.length === 0) {
      return html`<div class="no-data">No data returned</div>`;
    }

    const keys = Object.keys(data[0]);

    return html`
      <table class="data-table">
        <thead>
          <tr>${keys.map((key) => html`<th>${key}</th>`)}</tr>
        </thead>
        <tbody>
          ${data
            .slice(0, 10)
            .map(
              (row) => html`
                <tr>${keys.map((key) => html`<td>${this.formatValue(row[key])}</td>`)}</tr>
              `
            )}
        </tbody>
      </table>
      ${data.length > 10 ?
        html` <div class="data-footer">Showing 10 of ${data.length} rows</div> `
      : ''}
    `;
  }

  static styles = css`
    :host {
      display: block;
      width: 100%;
      height: 100vh;
      background: #ffffff;
      color: #000000;
      font-family:
        -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      --border-color: #e5e5e5;
      --primary-color: #000000;
      --secondary-color: #666666;
      --accent-color: #0070f3;
      --success-color: #0070f3;
      --error-color: #e00;
      --info-color: #666;
      --hover-color: #f5f5f5;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    .playground {
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 24px;
      height: 64px;
      background: #ffffff;
      border-bottom: 1px solid var(--border-color);
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .header-left svg {
      color: var(--accent-color);
    }

    .header h1 {
      font-size: 18px;
      font-weight: 600;
      color: var(--primary-color);
    }

    .header-actions {
      display: flex;
      gap: 8px;
    }

    /* Main Content */
    .main-content {
      display: flex;
      flex: 1;
      overflow: hidden;
    }

    /* Left Panel */
    .left-panel {
      width: 800px;
      display: flex;
      flex-direction: column;
      border-right: 1px solid var(--border-color);
      min-width: 0;
      flex-shrink: 0;
      overflow: hidden;
    }

    /* Right Panel - Takes remaining width */
    .right-panel {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #fafafa;
      overflow: hidden;
    }

    /* Sections */
    .tables-section {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }

    .output-section {
      height: 396px;
      display: flex;
      flex-direction: column;
      border-top: 1px solid var(--border-color);
      flex-shrink: 0;
    }

    .tables-section {
      border-bottom: 1px solid var(--border-color);
    }

    .editor-section {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
    }

    /* Section Headers */
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 24px;
      background: #ffffff;
      border-bottom: 1px solid var(--border-color);
      flex-shrink: 0;
    }

    .section-header h2 {
      font-size: 14px;
      font-weight: 600;
      color: var(--primary-color);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .table-count,
    .output-count {
      font-size: 12px;
      color: var(--secondary-color);
    }

    /* Empty States */
    .empty-state {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px 24px;
      color: var(--secondary-color);
    }

    .empty-state p {
      margin-bottom: 24px;
      font-size: 14px;
    }

    .sample-buttons {
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 200px;
    }

    /* Tables List */
    .tables-list {
      flex: 1;
      padding: 16px 24px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-height: 0;
    }

    .table-card {
      padding: 16px;
      border: 1px solid var(--border-color);
      background: #ffffff;
      cursor: pointer;
      transition: all 0.2s;
      flex-shrink: 0;
    }

    .table-card:hover {
      background: var(--hover-color);
      border-color: var(--accent-color);
    }

    .table-card.selected {
      border-color: var(--accent-color);
      background: #f0f7ff;
    }

    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .table-header h3 {
      font-size: 14px;
      font-weight: 600;
      color: var(--primary-color);
    }

    .row-count {
      font-size: 12px;
      color: var(--secondary-color);
    }

    .table-columns {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }

    .column-tag {
      padding: 4px 8px;
      background: #f5f5f5;
      color: var(--secondary-color);
      font-size: 11px;
      font-family: 'Menlo', monospace;
    }

    .table-actions {
      display: flex;
      gap: 8px;
    }
   
    /* Output */
    .output-container {
      flex: 1;
      padding: 16px 24px;
      overflow-y: auto;
      background: #ffffff;
      min-height: 0;
    }

    .output-item {
      padding: 12px;
      margin-bottom: 8px;
      border: 1px solid var(--border-color);
      font-family: 'Menlo', monospace;
      font-size: 12px;
    }

    .output-item.success {
      border-left: 3px solid var(--success-color);
    }

    .output-item.error {
      border-left: 3px solid var(--error-color);
    }

    .output-item.info {
      border-left: 3px solid var(--info-color);
    }

    .output-icon {
      margin-right: 8px;
      font-weight: bold;
    }

    .success .output-icon {
      color: var(--success-color);
    }

    .error .output-icon {
      color: var(--error-color);
    }

    .info .output-icon {
      color: var(--info-color);
    }

    .output-message {
      color: var(--primary-color);
    }

    .output-data {
      margin-top: 12px;
      overflow-x: auto;
    }

    .empty-output {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--secondary-color);
      font-size: 13px;
    }

    .loading-output {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px;
      color: var(--secondary-color);
      font-size: 12px;
    }

    .spinner {
      width: 12px;
      height: 12px;
      border: 2px solid var(--border-color);
      border-top-color: var(--accent-color);
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }

    /* SQL Editor Container */
    .sql-editor-container {
      flex: 1;
      padding: 24px;
      background: #ffffff;
      overflow: hidden;
      min-height: 0;
    }

    .sql-editor {
      width: 100%;
      height: 100%;
      padding: 16px;
      border: 1px solid var(--border-color);
      background: #ffffff;
      font-family: 'Menlo', monospace;
      font-size: 13px;
      line-height: 1.5;
      resize: none;
      outline: none;
      box-sizing: border-box;
    }

    .sql-editor:focus {
      border-color: var(--accent-color);
    }

    .sql-editor:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    /* Query Examples and Quick Actions */
    .query-examples,
    .quick-actions {
      padding: 24px;
      border-top: 1px solid var(--border-color);
      background: #ffffff;
      flex-shrink: 0;
    }

    .query-examples h3,
    .quick-actions h3 {
      font-size: 13px;
      font-weight: 600;
      color: var(--primary-color);
      margin-bottom: 16px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .examples-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 12px;
    }

    .example-btn {
      padding: 12px;
      border: 1px solid var(--border-color);
      background: #ffffff;
      text-align: left;
      cursor: pointer;
      transition: all 0.2s;
    }

    .example-btn:hover {
      border-color: var(--accent-color);
      background: var(--hover-color);
    }

    .example-btn.selected {
      border-color: var(--accent-color);
      background: #f0f7ff;
    }

    .example-name {
      display: block;
      font-size: 12px;
      font-weight: 500;
      color: var(--primary-color);
      margin-bottom: 4px;
    }

    .example-sql {
      display: block;
      font-family: 'Menlo', monospace;
      font-size: 11px;
      color: var(--secondary-color);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .actions-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }

    .action-btn {
      padding: 12px 16px;
      border: 1px solid var(--border-color);
      background: #ffffff;
      font-size: 12px;
      font-family: 'Menlo', monospace;
      cursor: pointer;
      transition: all 0.2s;
    }

    .action-btn:hover {
      border-color: var(--accent-color);
      background: var(--hover-color);
    }

    /* Data Table */
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }

    .data-table th {
      padding: 8px;
      text-align: left;
      font-weight: 600;
      color: var(--secondary-color);
      background: #fafafa;
      border-bottom: 1px solid var(--border-color);
    }

    .data-table td {
      padding: 8px;
      border-bottom: 1px solid var(--border-color);
      color: var(--primary-color);
    }

    .data-table tr:hover td {
      background: var(--hover-color);
    }

    .data-footer {
      padding: 8px;
      text-align: center;
      color: var(--secondary-color);
      font-size: 11px;
      border-top: 1px solid var(--border-color);
    }

    .no-data {
      padding: 16px;
      text-align: center;
      color: var(--secondary-color);
      font-size: 12px;
    }

    /* Buttons */
    button {
      font-family: inherit;
      border: none;
      cursor: pointer;
      transition: all 0.2s;
    }

    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-primary {
      padding: 8px 16px;
      background: var(--accent-color);
      color: white;
      font-size: 12px;
      font-weight: 500;
    }

    .btn-primary:hover:not(:disabled) {
      background: #0051cc;
    }

    .btn-secondary {
      padding: 8px 16px;
      background: #ffffff;
      color: var(--primary-color);
      font-size: 12px;
      font-weight: 500;
      border: 1px solid var(--border-color);
    }

    .btn-secondary:hover:not(:disabled) {
      background: var(--hover-color);
      border-color: var(--accent-color);
    }

    .btn-icon {
      padding: 6px 12px;
      background: #ffffff;
      color: var(--secondary-color);
      font-size: 11px;
      font-family: 'Menlo', monospace;
      border: 1px solid var(--border-color);
    }

    .btn-icon:hover:not(:disabled) {
      background: var(--hover-color);
      border-color: var(--accent-color);
      color: var(--accent-color);
    }

    /* Scrollbar */
    .tables-list::-webkit-scrollbar,
    .output-container::-webkit-scrollbar {
      width: 6px;
    }

    .tables-list::-webkit-scrollbar-track,
    .output-container::-webkit-scrollbar-track {
      background: #ffffff;
    }

    .tables-list::-webkit-scrollbar-thumb,
    .output-container::-webkit-scrollbar-thumb {
      background: var(--border-color);
    }

    .tables-list::-webkit-scrollbar-thumb:hover,
    .output-container::-webkit-scrollbar-thumb:hover {
      background: var(--secondary-color);
    }

    /* Responsive */
    @media (max-width: 1200px) {
      .main-content {
        flex-direction: column;
      }

      .left-panel {
        width: 100%;
        height: 400px;
        border-right: none;
        border-bottom: 1px solid var(--border-color);
      }

      .right-panel {
        flex: 1;
      }

      .examples-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 768px) {
      .header {
        padding: 0 16px;
      }

      .section-header {
        padding: 12px 16px;
      }

      .tables-list,
      .output-container,
      .sql-editor-container,
      .query-examples,
      .quick-actions {
        padding: 12px 16px;
      }

      .header h1 {
        font-size: 16px;
      }

      .actions-grid {
        grid-template-columns: 1fr;
      }
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'sql-playground': SqlPlayground;
  }
}
