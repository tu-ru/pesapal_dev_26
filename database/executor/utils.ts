import type { TableFormatOptions } from './types';

/**
 * Format an array of objects as an ASCII table
 */
export function formatAsTable(data: any[], options: TableFormatOptions = {}): string {
  if (data.length === 0) {
    return '(0 rows)';
  }

  const { maxWidth = 50, padding = 1, border = true, colors = false } = options;

  // Extract column names from first object
  const columns = Object.keys(data[0]);

  // Calculate column widths
  const colWidths = columns.map((colName) => {
    // Start with column name width
    let max = colName.length;

    // Check all rows for this column
    data.forEach((row) => {
      const value = String(row[colName] ?? 'NULL');
      max = Math.min(Math.max(max, value.length), maxWidth);
    });

    return max;
  });

  // Create the table
  const lines: string[] = [];

  if (border) {
    // Top border
    lines.push(createBorder(colWidths, padding, 'top'));
  }

  // Header

  lines.push(
    createRow(
      // @ts-ignore
      columns.map((col, i) => ({
        value: col,
        width: colWidths[i],
        align: 'left',
        header: true
      })),
      padding,
      border,
      colors
    )
  );

  if (border) {
    // Header separator
    lines.push(createBorder(colWidths, padding, 'middle'));
  }

  // Data rows
  data.forEach((row) => {
    const cells = columns.map((col, i) => ({
      value: String(row[col] ?? 'NULL'),
      width: colWidths[i],
      align: getAlignment(row[col]),
      header: false
    }));

    lines.push(createRow(cells, padding, border, colors));
  });

  if (border) {
    // Bottom border
    lines.push(createBorder(colWidths, padding, 'bottom'));
  }

  return lines.join('\n');
}

function createBorder(
  colWidths: number[],
  padding: number,
  type: 'top' | 'middle' | 'bottom'
): string {
  const corners = {
    top: { left: '┌', middle: '┬', right: '┐' },
    middle: { left: '├', middle: '┼', right: '┤' },
    bottom: { left: '└', middle: '┴', right: '┘' }
  };

  const corner = corners[type];
  const horizontal = type === 'middle' ? '─' : '─';

  const segments = colWidths.map((width) => horizontal.repeat(width + padding * 2));

  return corner.left + segments.join(corner.middle) + corner.right;
}

/**
 * Create a table row
 */
function createRow(
  cells: Array<{ value: string; width: number; align: 'left' | 'right'; header: boolean }>,
  padding: number,
  border: boolean,
  colors: boolean
): string {
  const pad = ' '.repeat(padding);

  const formattedCells = cells.map((cell) => {
    let value = cell.value;

    // Truncate if too long
    if (value.length > cell.width) {
      value = value.substring(0, cell.width - 3) + '...';
    }

    // Pad the value
    if (cell.align === 'left') {
      value = value.padEnd(cell.width);
    } else {
      value = value.padStart(cell.width);
    }

    // Apply colors if enabled
    if (colors) {
      if (cell.header) {
        value = `\x1b[1;36m${value}\x1b[0m`; // Bold cyan for headers
      } else if (cell.value === 'NULL') {
        value = `\x1b[2;90m${value}\x1b[0m`; // Dim gray for NULL
      } else if (!isNaN(Number(cell.value)) && cell.value !== '') {
        value = `\x1b[33m${value}\x1b[0m`; // Yellow for numbers
      } else if (cell.value.toLowerCase() === 'true' || cell.value.toLowerCase() === 'false') {
        value = `\x1b[35m${value}\x1b[0m`; // Magenta for booleans
      }
    }

    return `${pad}${value}${pad}`;
  });

  if (border) {
    return '│' + formattedCells.join('│') + '│';
  }

  return formattedCells.join('  ');
}

/**
 * Determine alignment based on value type
 */
function getAlignment(value: any): string {
  if (value === null || value === undefined) {
    return 'left';
  }

  if (typeof value === 'number' && !isNaN(value)) {
    return 'right';
  }

  if (typeof value === 'boolean') {
    return 'center';
  }

  return 'left';
}

/**
 * Simple table format for quick display (no borders)
 */
export function formatSimpleTable(data: any[]): string {
  if (data.length === 0) {
    return '(0 rows)';
  }

  const columns = Object.keys(data[0]);
  const colWidths = columns.map((colName) => {
    let max = colName.length;
    data.forEach((row) => {
      const value = String(row[colName] ?? 'NULL');
      max = Math.max(max, Math.min(value.length, 30));
    });
    return max;
  });

  const lines: string[] = [];

  // Header
  const header = columns.map((col, i) => col.padEnd(colWidths[i])).join('  ');
  lines.push(`\x1b[1;36m${header}\x1b[0m`);

  // Separator
  lines.push('-'.repeat(header.length));

  // Rows
  data.forEach((row) => {
    const rowStr = columns
      .map((col, i) => {
        let value = String(row[col] ?? 'NULL');
        if (value.length > 30) {
          value = value.substring(0, 27) + '...';
        }
        // @ts-ignore
        return value.padEnd(colWidths[i]);
      })
      .join('  ');
    lines.push(rowStr);
  });

  return lines.join('\n');
}

/**
 * Format a single row as a vertical table (for DESCRIBE)
 */
export function formatVerticalTable(data: any[], title?: string): string {
  if (data.length === 0) {
    return '(empty)';
  }

  const lines: string[] = [];

  if (title) {
    lines.push(`\x1b[1;34m${title}\x1b[0m`);
  }

  data.forEach((row, rowIndex) => {
    if (rowIndex > 0) lines.push('');

    Object.entries(row).forEach(([key, value], index) => {
      const formattedKey = `\x1b[1m${key}:\x1b[0m`;
      const formattedValue =
        typeof value === 'string' ? `\x1b[37m${value}\x1b[0m` : `\x1b[33m${value}\x1b[0m`;

      lines.push(`  ${formattedKey.padEnd(20)} ${formattedValue}`);
    });
  });

  return lines.join('\n');
}
