import { LitElement, css, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { createSession, executeInSession, getLastResult } from '../database/executor/state-manager';
import { parse } from '../database/parser';

interface OutputLine {
  type: 'input' | 'success' | 'error' | 'info' | 'table';
  content: string;
  data?: any;
  timestamp: Date;
}

@customElement('sql-repl')
export class SqlReplElement extends LitElement {
  @state()
  private session = createSession();

  @state()
  private output: OutputLine[] = [];

  @state()
  private currentInput = '';

  @state()
  private commandHistory: string[] = [];

  @state()
  private historyIndex = -1;

  private inputRef?: HTMLTextAreaElement;

  connectedCallback() {
    super.connectedCallback();
    this.addOutput('info', '=== Simple RDBMS Web REPL ===');
    this.addOutput('info', 'Type SQL commands or .help for assistance\n');
  }

  render() {
    return html`
      <div class="repl-container">
        <!-- Header -->
        <div class="header">
          <h1>Simple RDBMS</h1>
          <div class="header-actions">
            <button @click=${this.showHelp} class="btn-secondary">Help</button>
            <button @click=${this.showStats} class="btn-secondary">Stats</button>
            <button @click=${this.resetDatabase} class="btn-danger">Reset DB</button>
          </div>
        </div>

        <!-- Output Area -->
        <div class="output-container" id="output">
          ${this.output.map((line) => this.renderOutputLine(line))}
        </div>

        <!-- Input Area -->
        <div class="input-container">
          <div class="prompt">></div>
          <textarea
            class="input"
            .value=${this.currentInput}
            @input=${this.handleInput}
            @keydown=${this.handleKeyDown}
            placeholder="Enter SQL command..."
            rows="1"></textarea>
          <button @click=${this.executeCommand} class="btn-primary">Execute</button>
        </div>

        <!-- Quick Commands -->
        <div class="quick-commands">
          <button @click=${() => this.insertQuickCommand('.tables')} class="quick-btn">
            .tables
          </button>
          <button @click=${() => this.insertQuickCommand('.schema')} class="quick-btn">
            .schema
          </button>
          <button @click=${() => this.insertQuickCommand('SHOW TABLES;')} class="quick-btn">
            SHOW TABLES
          </button>
          <button @click=${() => this.insertQuickCommand('SELECT * FROM ')} class="quick-btn">
            SELECT *
          </button>
        </div>
      </div>
    `;
  }

  private renderOutputLine(line: OutputLine) {
    const timeStr = line.timestamp.toLocaleTimeString();

    switch (line.type) {
      case 'input':
        return html`
          <div class="output-line input-line">
            <span class="timestamp">${timeStr}</span>
            <span class="prompt-symbol">></span>
            <span class="content">${line.content}</span>
          </div>
        `;
      case 'success':
        return html`
          <div class="output-line success-line">
            <span class="timestamp">${timeStr}</span>
            <span class="icon">✓</span>
            <span class="content">${line.content}</span>
            ${line.data ? this.renderData(line.data) : ''}
          </div>
        `;
      case 'error':
        return html`
          <div class="output-line error-line">
            <span class="timestamp">${timeStr}</span>
            <span class="icon">✗</span>
            <span class="content">${line.content}</span>
          </div>
        `;
      case 'info':
        return html`
          <div class="output-line info-line">
            <span class="content">${line.content}</span>
          </div>
        `;
      case 'table':
        return html`
          <div class="output-line table-line"> ${this.renderTableData(line.data)} </div>
        `;
      default:
        return html`<div class="output-line">${line.content}</div>`;
    }
  }

  private renderData(data: any) {
    if (Array.isArray(data) && data.length > 0) {
      return html`<div class="data-container">${this.renderTableData(data)}</div>`;
    }
    return '';
  }

  private renderTableData(data: any[]) {
    if (!data || data.length === 0) {
      return html`<div class="empty-result">(0 rows)</div>`;
    }

    const keys = Object.keys(data[0]);

    return html`
      <table class="result-table">
        <thead>
          <tr> ${keys.map((key) => html`<th>${key}</th>`)} </tr>
        </thead>
        <tbody>
          ${data.map(
            (row) => html`
              <tr> ${keys.map((key) => html`<td>${this.formatValue(row[key])}</td>`)} </tr>
            `
          )}
        </tbody>
      </table>
      <div class="row-count">(${data.length} row${data.length === 1 ? '' : 's'})</div>
    `;
  }

  private formatValue(value: any): string {
    if (value === null) return 'NULL';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  private handleInput(e: Event) {
    const target = e.target as HTMLTextAreaElement;
    this.currentInput = target.value;

    // Auto-resize textarea
    target.style.height = 'auto';
    target.style.height = target.scrollHeight + 'px';
  }

  private handleKeyDown(e: KeyboardEvent) {
    // Execute on Ctrl+Enter or Cmd+Enter
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      this.executeCommand();
      return;
    }

    // Command history navigation
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (this.historyIndex < this.commandHistory.length - 1) {
        this.historyIndex++;
        this.currentInput = this.commandHistory[this.commandHistory.length - 1 - this.historyIndex];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.historyIndex > 0) {
        this.historyIndex--;
        this.currentInput = this.commandHistory[this.commandHistory.length - 1 - this.historyIndex];
      } else if (this.historyIndex === 0) {
        this.historyIndex = -1;
        this.currentInput = '';
      }
    }
  }

  private insertQuickCommand(command: string) {
    this.currentInput = command;
    this.requestUpdate();
  }

  private async executeCommand() {
    const input = this.currentInput.trim();
    if (!input) return;

    // Add to output
    this.addOutput('input', input);

    // Add to history
    this.commandHistory.push(input);
    this.historyIndex = -1;

    // Clear input
    this.currentInput = '';

    // Handle REPL commands
    if (input.startsWith('.')) {
      this.handleReplCommand(input);
      this.scrollToBottom();
      return;
    }

    // Parse and execute SQL
    try {
      const statement = parse(input);
      this.session = executeInSession(this.session, statement);
      const result = getLastResult(this.session);

      if (result) {
        if (result.success) {
          if (result.message) {
            this.addOutput('success', result.message, result.data);
          } else if (result.data) {
            this.addOutput('table', '', result.data);
          }
        } else {
          this.addOutput('error', result.error || 'Unknown error');
        }
      }
    } catch (error: any) {
      this.addOutput('error', error.message || String(error));
    }

    this.scrollToBottom();
  }

  private handleReplCommand(command: string) {
    switch (command) {
      case '.help':
        this.showHelp();
        break;
      case '.tables':
        this.showTables();
        break;
      case '.schema':
        this.showSchema();
        break;
      case '.reset':
        this.resetDatabase();
        break;
      case '.history':
        this.showHistory();
        break;
      case '.stats':
        this.showStats();
        break;
      case '.clear':
        this.output = [];
        break;
      default:
        this.addOutput('error', `Unknown command: ${command}`);
    }
  }

  private showHelp() {
    this.addOutput('info', 'Available commands:');
    this.addOutput('info', '\nREPL Commands:');
    this.addOutput('info', '  .help      - Show this help');
    this.addOutput('info', '  .tables    - List all tables');
    this.addOutput('info', '  .schema    - Show schema of all tables');
    this.addOutput('info', '  .reset     - Reset the database');
    this.addOutput('info', '  .history   - Show command history');
    this.addOutput('info', '  .stats     - Show database statistics');
    this.addOutput('info', '  .clear     - Clear output');
    this.addOutput('info', '\nSQL Commands:');
    this.addOutput('info', '  CREATE TABLE, INSERT INTO, SELECT, UPDATE, DELETE');
    this.addOutput('info', '  SHOW TABLES, DESCRIBE <table>');
    this.addOutput('info', '\nTip: Use Ctrl+Enter (or Cmd+Enter) to execute\n');
  }

  private showTables() {
    const tables = Array.from(this.session.db.tables.keys());
    if (tables.length === 0) {
      this.addOutput('info', 'No tables in database');
    } else {
      this.addOutput('info', 'Tables:');
      tables.forEach((tableName) => {
        const table = this.session.db.tables.get(tableName)!;
        const rowCount = table.rows.length;
        this.addOutput('info', `  ${tableName} (${rowCount} row${rowCount === 1 ? '' : 's'})`);
      });
    }
  }

  private showSchema() {
    const tables = Array.from(this.session.db.tables.keys());
    if (tables.length === 0) {
      this.addOutput('info', 'No tables in database');
    } else {
      this.addOutput('info', 'Database Schema:');
      tables.forEach((tableName) => {
        const table = this.session.db.tables.get(tableName)!;
        this.addOutput('info', `\n${tableName}:`);
        table.columns.forEach((col: any, index: number) => {
          const constraints = col.constraints.length > 0 ? ` [${col.constraints.join(', ')}]` : '';
          this.addOutput('info', `  ${index + 1}. ${col.name}: ${col.type}${constraints}`);
        });
      });
    }
  }

  private resetDatabase() {
    this.session = createSession();
    this.addOutput('success', 'Database reset to empty state');
  }

  private showHistory() {
    this.addOutput('info', 'Command History:');
    if (this.commandHistory.length === 0) {
      this.addOutput('info', '  No commands yet');
    } else {
      this.commandHistory.forEach((cmd, index) => {
        this.addOutput('info', `  ${index + 1}. ${cmd}`);
      });
    }
  }

  private showStats() {
    const tables = Array.from(this.session.db.tables.keys());
    this.addOutput('info', 'Database Statistics:');
    this.addOutput('info', `  Tables: ${tables.length}`);

    let totalRows = 0;
    tables.forEach((tableName) => {
      const table = this.session.db.tables.get(tableName)!;
      totalRows += table.rows.length;
      this.addOutput(
        'info',
        `  ${tableName}: ${table.rows.length} rows, ${table.columns.length} columns`
      );
    });

    this.addOutput('info', `  Total rows: ${totalRows}`);
    this.addOutput('info', `  Commands executed: ${this.commandHistory.length}`);
  }

  private addOutput(type: OutputLine['type'], content: string, data?: any) {
    this.output = [...this.output, { type, content, data, timestamp: new Date() }];
  }

  private scrollToBottom() {
    setTimeout(() => {
      const outputContainer = this.shadowRoot?.getElementById('output');
      if (outputContainer) {
        outputContainer.scrollTop = outputContainer.scrollHeight;
      }
    }, 0);
  }

  static styles = css`
    :host {
      display: block;
      width: 100%;
      height: 100vh;
      background-color: #1e1e1e;
      color: #d4d4d4;
      font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
    }

    .repl-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      max-width: 1400px;
      margin: 0 auto;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.5rem;
      background-color: #252526;
      border-bottom: 1px solid #3e3e42;
    }

    .header h1 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 600;
      color: #4ec9b0;
    }

    .header-actions {
      display: flex;
      gap: 0.5rem;
    }

    .output-container {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
      background-color: #1e1e1e;
      font-size: 0.9rem;
      line-height: 1.6;
    }

    .output-line {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 0.5rem;
      align-items: flex-start;
    }

    .timestamp {
      color: #6a737d;
      font-size: 0.75rem;
      min-width: 70px;
    }

    .prompt-symbol {
      color: #569cd6;
      font-weight: bold;
    }

    .icon {
      min-width: 20px;
    }

    .input-line {
      color: #dcdcdc;
    }

    .success-line {
      color: #4ec9b0;
    }

    .success-line .icon {
      color: #4ec9b0;
    }

    .error-line {
      color: #f48771;
    }

    .error-line .icon {
      color: #f48771;
    }

    .info-line {
      color: #9cdcfe;
    }

    .content {
      flex: 1;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .result-table {
      margin-top: 0.5rem;
      border-collapse: collapse;
      width: 100%;
      background-color: #252526;
      border: 1px solid #3e3e42;
    }

    .result-table th,
    .result-table td {
      padding: 0.5rem;
      text-align: left;
      border: 1px solid #3e3e42;
    }

    .result-table th {
      background-color: #2d2d30;
      color: #4ec9b0;
      font-weight: 600;
    }

    .result-table td {
      color: #dcdcdc;
    }

    .result-table tr:hover {
      background-color: #2a2d2e;
    }

    .row-count {
      margin-top: 0.5rem;
      color: #6a737d;
      font-size: 0.85rem;
    }

    .empty-result {
      color: #6a737d;
      font-style: italic;
    }

    .input-container {
      display: flex;
      gap: 0.5rem;
      padding: 1rem;
      background-color: #252526;
      border-top: 1px solid #3e3e42;
      align-items: flex-end;
    }

    .prompt {
      color: #569cd6;
      font-weight: bold;
      padding: 0.5rem 0;
    }

    .input {
      flex: 1;
      background-color: #1e1e1e;
      color: #d4d4d4;
      border: 1px solid #3e3e42;
      border-radius: 4px;
      padding: 0.5rem;
      font-family: inherit;
      font-size: 0.9rem;
      resize: none;
      min-height: 38px;
      max-height: 200px;
    }

    .input:focus {
      outline: none;
      border-color: #007acc;
    }

    .quick-commands {
      display: flex;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      background-color: #252526;
      border-top: 1px solid #3e3e42;
      flex-wrap: wrap;
    }

    .quick-btn {
      padding: 0.4rem 0.8rem;
      background-color: #3e3e42;
      color: #d4d4d4;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.85rem;
      transition: all 0.2s;
    }

    .quick-btn:hover {
      background-color: #505050;
      transform: translateY(-1px);
    }

    button {
      padding: 0.5rem 1rem;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.9rem;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-primary {
      background-color: #0e639c;
      color: white;
    }

    .btn-primary:hover {
      background-color: #1177bb;
    }

    .btn-secondary {
      background-color: #3e3e42;
      color: #d4d4d4;
    }

    .btn-secondary:hover {
      background-color: #505050;
    }

    .btn-danger {
      background-color: #a1260d;
      color: white;
    }

    .btn-danger:hover {
      background-color: #c72e0f;
    }

    /* Scrollbar styling */
    .output-container::-webkit-scrollbar {
      width: 10px;
    }

    .output-container::-webkit-scrollbar-track {
      background: #1e1e1e;
    }

    .output-container::-webkit-scrollbar-thumb {
      background: #424242;
      border-radius: 5px;
    }

    .output-container::-webkit-scrollbar-thumb:hover {
      background: #4e4e4e;
    }

    @media (max-width: 768px) {
      .header {
        flex-direction: column;
        gap: 1rem;
        align-items: flex-start;
      }

      .header-actions {
        width: 100%;
        justify-content: space-between;
      }

      .quick-commands {
        justify-content: center;
      }
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'sql-repl': SqlReplElement;
  }
}
