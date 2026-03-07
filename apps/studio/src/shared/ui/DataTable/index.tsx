import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../index';

export type Column<T> = {
  key: string;
  header?: React.ReactNode;
  accessor?: keyof T | ((row: T) => any);
  render?: (row: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
  width?: string;
};

export type DataTableProps<T> = {
  data: T[];
  columns: Column<T>[];
  className?: string;
  pageSize?: number;
  pageSizes?: number[];
  pagination?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  selectable?: boolean;
  multiSelect?: boolean;
  onSelectionChange?: (selected: T[]) => void;
  rowKey?: (row: T) => string;
  rowActions?: (row: T) => React.ReactNode;
  emptyState?: React.ReactNode;
};

const getVal = <T,>(row: T, accessor?: keyof T | ((row: T) => any)) => {
  if (!accessor) return undefined;
  if (typeof accessor === 'function') return accessor(row);
  return (row as any)[accessor as string];
};

function useSorted<T>(
  data: T[],
  key?: string,
  asc = true,
  columns?: Column<T>[]
) {
  return useMemo(() => {
    if (!key) return data;
    const col = columns?.find((c) => c.key === key);
    const arr = [...data].sort((a: any, b: any) => {
      const va = col?.accessor ? getVal(a, col.accessor) : a[key];
      const vb = col?.accessor ? getVal(b, col.accessor) : b[key];

      if (va == null && vb == null) return 0;
      if (va == null) return -1;
      if (vb == null) return 1;

      if (typeof va === 'number' && typeof vb === 'number') return va - vb;
      return String(va).localeCompare(String(vb));
    });
    return asc ? arr : arr.reverse();
  }, [data, key, asc, columns]);
}

export default function DataTable<T extends Record<string, any>>({
  data,
  columns,
  className = '',
  pageSize = 10,
  pageSizes = [5, 10, 25, 50],
  pagination = true,
  searchable = true,
  searchPlaceholder = 'Search...',
  selectable = false,
  multiSelect = true,
  onSelectionChange,
  rowKey,
  rowActions,
  emptyState,
}: DataTableProps<T>) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const [sortKey, setSortKey] = useState<string | undefined>();
  const [sortAsc, setSortAsc] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => setPage(1), [q, size]);

  const filtered = useMemo(() => {
    if (!q) return data;
    const Q = q.toLowerCase();
    return data.filter((row) =>
      columns.some((col) => {
        const value = col.render
          ? String(col.render(row))
          : String(getVal(row, col.accessor ?? col.key) ?? '');
        return value.toLowerCase().includes(Q);
      })
    );
  }, [data, q, columns]);

  const sorted = useSorted(filtered, sortKey, sortAsc, columns);

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const curPage = Math.min(page, totalPages);

  const pageData = useMemo(() => {
    if (!pagination) return sorted;
    const start = (curPage - 1) * size;
    return sorted.slice(start, start + size);
  }, [sorted, curPage, size, pagination]);

  useEffect(() => {
    if (!onSelectionChange) return;
    // map selected keys back to rows using rowKey or default id
    const sel = data.filter((d) =>
      selected.has(rowKey ? rowKey(d) : String(d.id ?? JSON.stringify(d)))
    );
    onSelectionChange(sel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const toggleSort = (k: string, sortable?: boolean) => {
    if (!sortable) return;
    if (sortKey === k) setSortAsc((s) => !s);
    else {
      setSortKey(k);
      setSortAsc(true);
    }
  };

  const toggleRow = (row: T) => {
    const k = rowKey ? rowKey(row) : String(row.id ?? JSON.stringify(row));
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else {
        if (!multiSelect) next.clear();
        next.add(k);
      }
      return next;
    });
  };

  const toggleSelectAll = (checked: boolean) => {
    if (!checked) return setSelected(new Set());
    const next = new Set<string>();
    const rows = pagination ? pageData : sorted;
    rows.forEach((r) =>
      next.add(rowKey ? rowKey(r) : String(r.id ?? JSON.stringify(r)))
    );
    setSelected(next);
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {searchable && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              className="px-3 py-2 border rounded-md bg-transparent text-text border-border focus:outline-none focus:ring-2 focus:ring-primary"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          {pagination && (
            <select
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="px-2 py-1 border rounded bg-transparent text-sm border-border">
              {pageSizes.map((s) => (
                <option key={s} value={s}>{`${s} / page`}</option>
              ))}
            </select>
          )}
          <div className="text-sm text-text">
            {total} result{total !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      <div className="overflow-auto rounded border border-border bg-bg">
        <table className="min-w-full divide-y">
          <thead className="bg-bg sticky top-0 z-10">
            <tr>
              {selectable && (
                <th className="px-3 py-2 text-left">
                  <input
                    type="checkbox"
                    checked={
                      pageData.length > 0 &&
                      pageData.every((r) =>
                        selected.has(
                          rowKey ? rowKey(r) : String(r.id ?? JSON.stringify(r))
                        )
                      )
                    }
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3 py-2 text-left text-sm font-medium text-text ${
                    col.className ?? ''
                  }`}
                  style={col.width ? { width: col.width } : undefined}
                  onClick={() => toggleSort(col.key, !!col.sortable)}>
                  <div className="flex items-center gap-2 select-none cursor-pointer">
                    <span>{col.header ?? col.key}</span>
                    {col.sortable && (
                      <span className="text-xs text-gray-400">
                        {sortKey === col.key ? (sortAsc ? '▲' : '▼') : '↕'}
                      </span>
                    )}
                  </div>
                </th>
              ))}
              {rowActions && <th className="px-3 py-2 text-left" />}
            </tr>
          </thead>

          <tbody className="divide-y">
            {pageData.length === 0 ? (
              <tr>
                <td
                  colSpan={
                    columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)
                  }
                  className="p-6 text-center text-sm text-gray-500">
                  {emptyState ?? 'No records found.'}
                </td>
              </tr>
            ) : (
              pageData.map((row) => {
                const k = rowKey
                  ? rowKey(row)
                  : String(row.id ?? JSON.stringify(row));
                const isSel = selected.has(k);
                return (
                  <tr
                    key={k}
                    className={`${
                      isSel ? 'bg-gray-50' : ''
                    } hover:bg-[var(--color-bg)-hover] transition-colors`}>
                    {selectable && (
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={isSel}
                          onChange={() => toggleRow(row)}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-3 py-2 text-sm text-text ${
                          col.className ?? ''
                        }`}>
                        {col.render
                          ? col.render(row)
                          : String(getVal(row, col.accessor ?? col.key) ?? '')}
                      </td>
                    ))}
                    {rowActions && (
                      <td className="px-3 py-2">{rowActions(row)}</td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1"
              disabled={curPage <= 1}>
              Prev
            </Button>
            <div className="text-sm text-txt">
              Page {curPage} / {totalPages}
            </div>
            <Button
              variant="outline"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1"
              disabled={curPage >= totalPages}>
              Next
            </Button>
          </div>

          <div className="text-sm text-text">
            Showing {(curPage - 1) * size + 1} -{' '}
            {Math.min(curPage * size, total)} of {total}
          </div>
        </div>
      )}
    </div>
  );
}
