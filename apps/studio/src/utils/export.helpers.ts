import { z } from 'zod';

export const ExecutionArtifactSchema = z
  .object({
    filename: z.string().min(1).default('scraped_data.csv'),
    format: z.enum(['csv', 'xls', 'xlsx', 'excel', 'json']).default('csv'),
    mimeType: z.string().optional(),
    content: z.string().optional(),
    rows: z.unknown().optional(),
    rowCount: z.number().int().nonnegative().default(0),
    localPath: z.string().optional(),
  })
  .passthrough();

export const ExecutionStatusEventSchema = z
  .object({
    event_id: z.number().optional(),
    timestamp: z.number().optional(),
    runner_id: z.string().optional(),
    agent_id: z.string().optional(),
    workflow_id: z.string().optional(),
    step_id: z.string().min(1),
    status: z.string().min(1),
    message: z.string().optional(),
    screenshot: z.string().optional(),
    data: z.unknown().optional(),
    artifact: ExecutionArtifactSchema.optional(),
  })
  .passthrough();

export type ParsedExecutionArtifact = z.infer<typeof ExecutionArtifactSchema>;
export type ParsedExecutionStatusEvent = z.infer<
  typeof ExecutionStatusEventSchema
>;

export const normalizeScreenshotSrc = (raw: string): string => {
  const trimmed = raw.trim();
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  return `data:image/png;base64,${trimmed}`;
};

const toTable = (
  raw: unknown,
): { headers: string[]; rows: string[][] } => {
  const arr = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? [raw]
      : raw !== undefined && raw !== null
        ? [{ value: raw }]
        : [];

  if (arr.length === 0) {
    return { headers: [], rows: [] };
  }

  const hasObjects = arr.some(
    (item) => item !== null && typeof item === 'object' && !Array.isArray(item),
  );

  if (!hasObjects) {
    return {
      headers: ['value'],
      rows: arr.map((item) => [item === null || item === undefined ? '' : String(item)]),
    };
  }

  const headers: string[] = [];
  for (const item of arr) {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      for (const key of Object.keys(item)) {
        if (!headers.includes(key)) headers.push(key);
      }
    }
  }

  const rows = arr.map((item) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const record = item as Record<string, unknown>;
      return headers.map((h) => {
        const val = record[h];
        if (val === null || val === undefined) return '';
        return typeof val === 'object' ? JSON.stringify(val) : String(val);
      });
    }
    return headers.map((_, idx) => (idx === 0 ? String(item ?? '') : ''));
  });

  return { headers, rows };
};

const escapeCsv = (cell: string): string =>
  /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;

const escapeXml = (cell: string): string =>
  cell
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const serializeScrapedData = (
  rowsInput: unknown,
  format: 'csv' | 'xls' | 'json',
): { content: string; mimeType: string; ext: string } => {
  if (format === 'json') {
    return {
      content: JSON.stringify(rowsInput ?? [], null, 2),
      mimeType: 'application/json;charset=utf-8',
      ext: 'json',
    };
  }

  const { headers, rows } = toTable(rowsInput);

  if (format === 'xls') {
    const headerRow =
      headers.length > 0
        ? `<Row>${headers.map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`).join('')}</Row>`
        : '';
    const bodyRows = rows
      .map(
        (r) =>
          `<Row>${r.map((c) => `<Cell><Data ss:Type="String">${escapeXml(c)}</Data></Cell>`).join('')}</Row>`,
      )
      .join('\n');
    const xml =
      '<?xml version="1.0"?>\n' +
      '<?mso-application progid="Excel.Sheet"?>\n' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n' +
      '<Worksheet ss:Name="ScrapedData">\n<Table>\n' +
      headerRow +
      '\n' +
      bodyRows +
      '\n</Table>\n</Worksheet>\n</Workbook>';
    return {
      content: xml,
      mimeType: 'application/vnd.ms-excel;charset=utf-8',
      ext: 'xls',
    };
  }

  const csvLines: string[] = [];
  if (headers.length > 0) {
    csvLines.push(headers.map(escapeCsv).join(','));
  }
  for (const r of rows) {
    csvLines.push(r.map(escapeCsv).join(','));
  }
  return {
    content: `\uFEFF${csvLines.join('\r\n')}`,
    mimeType: 'text/csv;charset=utf-8',
    ext: 'csv',
  };
};

export const replaceFilenameExt = (filename: string, ext: string): string => {
  const stripped = filename.replace(/\.(csv|xls|xlsx|json)$/i, '');
  return `${stripped || 'scraped_data'}.${ext}`;
};

export const triggerArtifactDownload = (
  artifact: {
    filename: string;
    format?: string;
    content?: string;
    rows?: unknown;
  },
  requestedFormat?: 'csv' | 'xls' | 'json',
): void => {
  const fmt =
    requestedFormat ||
    (artifact.format === 'xls' ||
    artifact.format === 'xlsx' ||
    artifact.format === 'excel'
      ? 'xls'
      : artifact.format === 'json'
        ? 'json'
        : 'csv');

  let content = '';
  let mimeType = 'text/csv;charset=utf-8';
  let ext: string = fmt;

  const matchesSavedFormat =
    !requestedFormat ||
    (requestedFormat === 'csv' && artifact.format === 'csv') ||
    (requestedFormat === 'json' && artifact.format === 'json') ||
    (requestedFormat === 'xls' &&
      (artifact.format === 'xls' || artifact.format === 'xlsx'));

  if (matchesSavedFormat && artifact.content) {
    content = artifact.content;
    mimeType =
      fmt === 'json'
        ? 'application/json;charset=utf-8'
        : fmt === 'xls'
          ? 'application/vnd.ms-excel;charset=utf-8'
          : 'text/csv;charset=utf-8';
  } else {
    const serialized = serializeScrapedData(artifact.rows ?? [], fmt);
    content = serialized.content;
    mimeType = serialized.mimeType;
    ext = serialized.ext;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = replaceFilenameExt(artifact.filename, ext);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
