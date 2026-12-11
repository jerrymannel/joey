"use client";

import { useEffect, useState } from "react";
import type { ColDef, ICellRendererParams } from "ag-grid-community";
import { api } from "../lib/api.ts";
import type { ReadingListItem } from "../lib/types.ts";
import DataGrid from "../components/DataGrid.tsx";

type Row = ReadingListItem & { n: number };

function Title(p: ICellRendererParams<Row>) {
  if (!p.data) return null;
  return <a href={p.data.url} target="_blank" rel="noreferrer">{p.data.title ?? p.data.url}</a>;
}

function Pdf(p: ICellRendererParams<Row>) {
  if (!p.data?.pdf) return <span className="muted">—</span>;
  return <a href={`/api/reading-list/${p.data.id}/pdf`} target="_blank" rel="noreferrer">PDF</a>;
}

function Status(p: ICellRendererParams<Row>) {
  const s = p.data?.status;
  return s ? <span className={`badge badge-${s === "saved" ? "completed" : s}`}>{s}</span> : null;
}

const COLUMNS: ColDef<Row>[] = [
  { field: "n", headerName: "#", maxWidth: 70 },
  { field: "addedAt", headerName: "Date", maxWidth: 130, valueFormatter: (p) => new Date(p.value).toLocaleDateString() },
  { field: "title", headerName: "Title", cellRenderer: Title, flex: 4, valueGetter: (p) => p.data?.title ?? p.data?.url },
  { field: "pdf", headerName: "PDF", cellRenderer: Pdf, maxWidth: 90 },
  { field: "status", headerName: "Status", cellRenderer: Status, maxWidth: 120 },
];

export default function ReadingListPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ReadingListItem[]>("/api/reading-list")
      .then((items) => setRows(items.map((it, i) => ({ ...it, n: items.length - i }))))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  return (
    <>
      <div className="page-header">
        <h1>Reading list</h1>
      </div>
      <p className="muted">Links added with the Chrome extension, newest first. The reading-list task saves the pending and failed ones.</p>

      {error && <div className="error-banner">{error}</div>}

      {rows === null ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="empty-state">Nothing added yet — use the extension's Add to list.</div>
      ) : (
        <DataGrid<Row> columnDefs={COLUMNS} rowData={rows} />
      )}
    </>
  );
}
