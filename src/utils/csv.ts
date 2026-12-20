export interface ParsedCsvReviewRow {
  author: string;
  source: string;
  date: string;
  rating: number;
  content: string;
}

/**
 * RFC-4180 style CSV parser supporting quoted fields, escaped quotes, and UTF-8 BOM.
 */
export function parseCsvMatrix(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (char === '\r' && next === '\n') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i++;
    } else if (char === '\n' || char === '\r') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((c) => c.length > 0)) {
    rows.push(currentRow);
  }
  return rows;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/\s+/g, ''));
  for (const candidate of candidates) {
    const key = candidate.toLowerCase().replace(/\s+/g, '');
    const exact = normalized.indexOf(key);
    if (exact !== -1) return exact;
  }
  for (const candidate of candidates) {
    const key = candidate.toLowerCase().replace(/\s+/g, '');
    const partial = normalized.findIndex((h) => h.includes(key));
    if (partial !== -1) return partial;
  }
  return -1;
}

export function parseReviewCsv(raw: string): {
  rows: ParsedCsvReviewRow[];
  detectedColumns: string[];
  error?: string;
} {
  const matrix = parseCsvMatrix(raw);
  if (matrix.length < 2) {
    return {
      rows: [],
      detectedColumns: matrix[0] ?? [],
      error: 'CSV 檔案至少需要包含標題列與一筆評論資料。',
    };
  }

  const headers = matrix[0];
  const contentIdx = findColumnIndex(headers, ['評論內容', '內容', '評論', '留言', 'content', 'review', 'comment', 'text']);
  const ratingIdx = findColumnIndex(headers, ['評分', '星等', '分數', 'rating', 'score', 'stars']);
  const authorIdx = findColumnIndex(headers, ['顧客', '作者', '姓名', '稱呼', 'author', 'name', 'reviewer']);
  const dateIdx = findColumnIndex(headers, ['日期', '時間', 'date', 'time']);
  const sourceIdx = findColumnIndex(headers, ['來源', '平台', 'source', 'platform']);

  if (contentIdx === -1) {
    return {
      rows: [],
      detectedColumns: headers,
      error: '找不到評論內容欄位。請在標題列使用「評論內容」、「內容」或「content」。',
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const rows: ParsedCsvReviewRow[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];
    const content = (row[contentIdx] ?? '').trim();
    if (!content) continue;

    const rawRating = ratingIdx !== -1 ? Number(row[ratingIdx]) : 4;
    const rating = Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating)))
      : 4;

    const rawDate = dateIdx !== -1 ? (row[dateIdx] ?? '').trim().replace(/\//g, '-') : '';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;

    rows.push({
      author: (authorIdx !== -1 ? row[authorIdx] : '')?.trim() || '匿名顧客',
      source: (sourceIdx !== -1 ? row[sourceIdx] : '')?.trim() || 'CSV 匯入',
      date,
      rating,
      content,
    });
  }

  if (rows.length === 0) {
    return {
      rows: [],
      detectedColumns: headers,
      error: '找不到有效的評論文字內容，請確認 CSV 資料列是否完整。',
    };
  }

  return { rows, detectedColumns: headers };
}

function escapeCsvCell(value: string): string {
  // Neutralize spreadsheet formula prefixes before quoting
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildSampleReviewCsv(): string {
  const header = ['顧客', '來源', '日期', '評分', '評論內容'];
  const sampleRows = [
    ['陳小姐', 'Google 評論', '2026-12-16', '5', '湯頭清爽甘甜不口渴，松阪豬肉質脆嫩，店員主動補湯很加分！'],
    ['李先生', 'Google 評論', '2026-12-15', '3', '肉片好吃但平日晚上價位稍高，希望可以推出雙人套餐優惠。'],
    ['張小姐', 'Inline 回饋', '2026-12-12', '4', '桌距很寬適合帶長輩來吃，吃完衣服沒有油煙味，結帳時稍微等了五分鐘。'],
  ];
  return (
    '\uFEFF' +
    [header, ...sampleRows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\r\n')
  );
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
