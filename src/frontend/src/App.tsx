import AdBanner from "@/components/AdBanner";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toaster } from "@/components/ui/sonner";
import { Copy, Download, FileDown, SortAsc, Trash2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

// ── Constants ────────────────────────────────────────────────────────────────
const LARGE_FILE_THRESHOLD = 200 * 1024; // 200 KB — skip auto-format
const HIGHLIGHT_CHAR_LIMIT = 50_000; // cap regex highlighter

// ── Syntax highlighter ──────────────────────────────────────────────────────
function syntaxHighlight(json: string): string {
  // Escape HTML entities first
  const escaped = json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Apply syntax colouring with a clear, correct regex
  return escaped.replace(
    /("(?:\\u[0-9a-fA-F]{4}|\\[^"]|[^\\"])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?)/g,
    (match, quotedStr, colon, keyword, number) => {
      if (quotedStr !== undefined) {
        // It's a quoted string — key if followed by colon, string otherwise
        if (colon) return `<span class="syn-key">${quotedStr}</span>${colon}`;
        return `<span class="syn-str">${quotedStr}</span>`;
      }
      if (keyword === "true" || keyword === "false")
        return `<span class="syn-bool">${match}</span>`;
      if (keyword === "null") return `<span class="syn-null">${match}</span>`;
      if (number !== undefined) return `<span class="syn-num">${match}</span>`;
      return match;
    },
  );
}

// ── Sanitise: strip trailing commas, extract outermost JSON block ───────────
function sanitize(raw: string): string {
  // Find the outermost { } or [ ]
  const firstBrace = raw.indexOf("{");
  const firstBracket = raw.indexOf("[");

  let extracted = raw;
  if (firstBrace !== -1 || firstBracket !== -1) {
    const useObj =
      firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket);
    if (useObj) {
      const lastBrace = raw.lastIndexOf("}");
      if (lastBrace !== -1) extracted = raw.slice(firstBrace, lastBrace + 1);
    } else {
      const lastBracket = raw.lastIndexOf("]");
      if (lastBracket !== -1)
        extracted = raw.slice(firstBracket, lastBracket + 1);
    }
  }

  // Remove trailing commas before } or ]
  return extracted.replace(/,\s*([}\]])/g, "$1");
}

// ── Recursive key sorter ─────────────────────────────────────────────────────
function sortKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(sortKeys);
  if (typeof obj === "object" && obj !== null) {
    const rec = obj as Record<string, unknown>;
    return Object.keys(rec)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = sortKeys(rec[k]);
        return acc;
      }, {});
  }
  return obj;
}

// ── JSON → CSV ────────────────────────────────────────────────────────────────
function jsonToCSV(obj: unknown): string {
  const arr = Array.isArray(obj) ? obj : [obj];
  if (!arr.length || typeof arr[0] !== "object" || arr[0] === null) return "";
  const keys = Object.keys(arr[0] as Record<string, unknown>);
  const csvCell = (v: unknown): string => {
    if (v === null || v === undefined) return "";
    const s = typeof v === "object" ? JSON.stringify(v) : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = arr.map((row) =>
    keys.map((k) => csvCell((row as Record<string, unknown>)[k])).join(","),
  );
  return [keys.map((k) => `"${k}"`).join(","), ...rows].join("\n");
}

// ── Tree Node ────────────────────────────────────────────────────────────────
function TreeNode({
  label,
  value,
  depth = 0,
}: {
  label?: string;
  value: unknown;
  depth?: number;
}) {
  // Collapse nodes deeper than 2 levels by default
  const [open, setOpen] = useState(depth < 2);
  const isObject = typeof value === "object" && value !== null;
  const isArray = Array.isArray(value);
  const indentPx = depth * 16;

  if (!isObject) {
    let cls = "syn-num";
    if (typeof value === "string") cls = "syn-str";
    else if (typeof value === "boolean") cls = "syn-bool";
    else if (value === null) cls = "syn-null";
    return (
      <div
        style={{ paddingLeft: indentPx }}
        className="leading-6 text-sm flex items-center gap-1 flex-wrap"
      >
        {label != null && <span className="syn-key">&quot;{label}&quot;:</span>}
        <span className={cls}>
          {typeof value === "string" ? `"${value}"` : String(value)}
        </span>
      </div>
    );
  }

  const entries = Object.entries(value as Record<string, unknown>);
  const bracket = isArray ? ["[", "]"] : ["{", "}"];

  return (
    <div style={{ paddingLeft: depth > 0 ? indentPx : 0 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 leading-6 text-sm hover:opacity-80 transition-opacity"
      >
        <span className="text-white/50 w-3 text-center shrink-0">
          {open ? "▾" : "▸"}
        </span>
        {label != null && <span className="syn-key">&quot;{label}&quot;:</span>}
        <span className="text-white/50">{bracket[0]}</span>
        {!open && (
          <span className="text-white/40 text-xs">
            {isArray ? `${entries.length} items` : `${entries.length} keys`}
          </span>
        )}
        {!open && <span className="text-white/50">{bracket[1]}</span>}
      </button>
      {open && (
        <div>
          {entries.map(([k, v]) => (
            <TreeNode
              key={k}
              label={isArray ? undefined : k}
              value={v}
              depth={depth + 1}
            />
          ))}
          <div style={{ paddingLeft: 12 }} className="text-sm text-white/40">
            {bracket[1]}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Table view ───────────────────────────────────────────────────────────────
function TableView({ data }: { data: unknown }) {
  const [search, setSearch] = useState("");
  const [sortCol, setSortCol] = useState("");
  const [sortAsc, setSortAsc] = useState(true);

  const arr: unknown[] = Array.isArray(data) ? data : data ? [data] : [];

  if (!arr.length || typeof arr[0] !== "object" || arr[0] === null) {
    return (
      <p className="text-white/40 p-4 text-sm">
        No tabular data — root must be an array of objects.
      </p>
    );
  }

  const keys = Array.from(
    new Set(
      arr.flatMap((row) =>
        typeof row === "object" && row !== null
          ? Object.keys(row as Record<string, unknown>)
          : [],
      ),
    ),
  );

  const cellVal = (row: unknown, key: string): string => {
    const v = (row as Record<string, unknown>)[key];
    if (v === null || v === undefined) return "";
    return typeof v === "object" ? JSON.stringify(v) : String(v);
  };

  const filtered = arr.filter((row) =>
    !search.trim()
      ? true
      : keys.some((k) =>
          cellVal(row, k).toLowerCase().includes(search.toLowerCase()),
        ),
  );

  const sorted = sortCol
    ? [...filtered].sort((a, b) => {
        const va = cellVal(a, sortCol);
        const vb = cellVal(b, sortCol);
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      })
    : filtered;

  const toggleSort = (col: string) => {
    if (sortCol === col) setSortAsc((a) => !a);
    else {
      setSortCol(col);
      setSortAsc(true);
    }
  };

  return (
    <div className="flex flex-col h-full gap-2">
      <div className="px-1">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search across all fields…"
          className="h-8 text-sm bg-white/10 border-white/20 text-white placeholder:text-white/30 focus-visible:ring-white/30"
          data-ocid="table.search_input"
        />
      </div>
      <div className="overflow-auto flex-1">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              {keys.map((k) => (
                <th
                  key={k}
                  onClick={() => toggleSort(k)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") toggleSort(k);
                  }}
                  // biome-ignore lint/a11y/useSemanticElements: th sort header needs click+key
                  role="columnheader"
                  className="text-left px-3 py-2 bg-white/10 border-b border-white/15 font-semibold text-white/80 sticky top-0 cursor-pointer select-none hover:bg-white/15 transition-colors whitespace-nowrap"
                >
                  {k}
                  {sortCol === k ? (sortAsc ? " ↑" : " ↓") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: JSON rows have no stable ID
              <tr
                // biome-ignore lint/suspicious/noArrayIndexKey: JSON rows have no stable ID
                key={i}
                className="border-b border-white/10 hover:bg-white/5 transition-colors"
              >
                {keys.map((k) => (
                  <td
                    key={k}
                    className="px-3 py-1.5 text-white/60 max-w-xs truncate"
                  >
                    {cellVal(row, k)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 && (
          <p className="text-white/40 text-sm p-4">No matching rows.</p>
        )}
      </div>
      <div className="text-white/30 text-xs px-1 pb-1">
        {sorted.length} / {arr.length} rows{search ? " (filtered)" : ""}
      </div>
    </div>
  );
}

// ── View mode type ────────────────────────────────────────────────────────────
type ViewMode = "code" | "tree" | "table" | "csv";

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [input, setInput] = useState("");
  // plain text output (for copy/download)
  const [output, setOutput] = useState("");
  // syntax-highlighted HTML (only for code view)
  const [outputHTML, setOutputHTML] = useState("");
  const [parsedObj, setParsedObj] = useState<unknown>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("code");
  const [indentSize, setIndentSize] = useState(2);
  const [error, setError] = useState<string | null>(null);
  const [isLargeFile, setIsLargeFile] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Core process pipeline ───────────────────────────────────────────────
  const processJSON = useCallback(
    (raw: string, mode: "beautify" | "minify", spaces = indentSize) => {
      if (!raw.trim()) {
        // Reset all output state when input is cleared
        setOutput("");
        setOutputHTML("");
        setParsedObj(null);
        setError(null);
        setIsLargeFile(false);
        setIsProcessing(false);
        return;
      }

      const isLarge = raw.length > LARGE_FILE_THRESHOLD;
      setIsLargeFile(isLarge);

      // For very large files, run processing asynchronously
      const doProcess = () => {
        try {
          const cleaned = sanitize(raw);
          const obj = JSON.parse(cleaned);
          setParsedObj(obj);
          setError(null);

          const formatted =
            mode === "minify"
              ? JSON.stringify(obj)
              : JSON.stringify(obj, null, spaces);

          setOutput(formatted);

          // Cap syntax highlighting for huge outputs
          if (mode === "beautify") {
            if (formatted.length <= HIGHLIGHT_CHAR_LIMIT) {
              setOutputHTML(syntaxHighlight(formatted));
            } else {
              setOutputHTML(
                `${formatted}\n\n<span style="opacity:0.4;font-style:italic">// Syntax highlighting disabled for files &gt; 50 KB</span>`,
              );
            }
          } else {
            setOutputHTML(formatted);
          }
        } catch (e) {
          const msg = (e as Error).message;
          setError(msg);
          setOutput("");
          setOutputHTML("");
          setParsedObj(null);
          const lineMatch =
            msg.match(/line (\d+)/i) || msg.match(/position (\d+)/i);
          toast.error(
            `JSON Error${lineMatch ? ` (line ${lineMatch[1]})` : ""}: ${msg}`,
            { id: "json-error", duration: 6000, position: "bottom-center" },
          );
        } finally {
          setIsProcessing(false);
        }
      };

      if (isLarge) {
        setIsProcessing(true);
        // Yield to browser so UI doesn't freeze, then process
        setTimeout(doProcess, 0);
      } else {
        doProcess();
      }
    },
    [indentSize],
  );

  // ── Input handler with debounce + large-file guard ──────────────────────
  const handleInput = (val: string) => {
    setInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    // Skip auto-format for very large inputs; user must click Beautify
    if (val.length > LARGE_FILE_THRESHOLD) {
      setIsLargeFile(true);
      return;
    }
    debounceRef.current = setTimeout(() => processJSON(val, "beautify"), 500);
  };

  // ── Toolbar handlers ────────────────────────────────────────────────────
  const handleBeautify = () => processJSON(input, "beautify");
  const handleMinify = () => processJSON(input, "minify");

  const handleSortKeys = () => {
    if (!parsedObj) return;
    const sorted = sortKeys(parsedObj);
    const formatted = JSON.stringify(sorted, null, indentSize);
    setParsedObj(sorted);
    setOutput(formatted);
    setOutputHTML(
      formatted.length <= HIGHLIGHT_CHAR_LIMIT
        ? syntaxHighlight(formatted)
        : formatted,
    );
    toast.success("Keys sorted alphabetically!", {
      id: "sort",
      duration: 2000,
    });
  };

  const handleIndentToggle = () => {
    const next = indentSize === 2 ? 4 : 2;
    setIndentSize(next);
    if (parsedObj) {
      const formatted = JSON.stringify(parsedObj, null, next);
      setOutput(formatted);
      setOutputHTML(
        formatted.length <= HIGHLIGHT_CHAR_LIMIT
          ? syntaxHighlight(formatted)
          : formatted,
      );
    }
  };

  const handleCopy = () => {
    if (!output) {
      toast.error("Nothing to copy — format your JSON first.", {
        duration: 2000,
      });
      return;
    }
    navigator.clipboard
      .writeText(output)
      .then(() => toast.success("Copied!", { id: "copy", duration: 2000 }))
      .catch(() => toast.error("Copy failed — try again."));
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "formatted.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCSV = () => {
    if (!parsedObj) return;
    const csv = jsonToCSV(parsedObj);
    if (!csv) {
      toast.error("CSV export requires an array of objects.", {
        duration: 3000,
      });
      return;
    }
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileDrop = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = (ev.target?.result as string) ?? "";
      setInput(text);
      processJSON(text, "beautify");
    };
    reader.readAsText(file);
  };

  const handleClearAll = () => {
    setInput("");
    setOutput("");
    setOutputHTML("");
    setParsedObj(null);
    setError(null);
    setIsLargeFile(false);
    setIsProcessing(false);
  };

  const csvOutput = parsedObj ? jsonToCSV(parsedObj) : "";

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar
        onBeautify={handleBeautify}
        onMinify={handleMinify}
        onCopy={handleCopy}
      />

      {/* ── Top ad banner ── */}
      <AdBanner
        imgSrc="https://adsection.tigoy.com/001.png"
        linkHref="https://adsection.tigoy.com/ad001.html"
        alt="Top Advertisement"
      />

      {/* ── Main editor ── */}
      <main
        className="flex-1 flex flex-col"
        style={{ minHeight: 0 }}
        data-ocid="main.section"
      >
        {/* Toolbar */}
        <div className="bg-card border-b border-border px-4 py-2 flex flex-wrap items-center gap-2">
          {/* View mode tabs */}
          <div className="flex items-center gap-1" data-ocid="viewmode.tab">
            {(["code", "tree", "table", "csv"] as ViewMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                data-ocid={`viewmode.${m}.tab`}
                className={`text-xs font-semibold px-3 py-1.5 rounded transition-colors duration-200 ${
                  viewMode === m
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {m === "code" && "Code"}
                {m === "tree" && "Tree"}
                {m === "table" && "Table"}
                {m === "csv" && "CSV"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto flex-wrap">
            <button
              type="button"
              onClick={handleIndentToggle}
              data-ocid="toolbar.indent_toggle"
              className="text-xs font-semibold px-3 py-1.5 rounded bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              Indent: {indentSize}sp
            </button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSortKeys}
              disabled={!parsedObj}
              data-ocid="toolbar.sort_button"
            >
              <SortAsc className="h-3.5 w-3.5 mr-1" />
              Sort Keys
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={!output}
              data-ocid="toolbar.download_button"
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Download
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              disabled={!output}
              data-ocid="toolbar.copy_button"
            >
              <Copy className="h-3.5 w-3.5 mr-1" />
              Copy
            </Button>
          </div>
        </div>

        {/* Large-file notice */}
        {isLargeFile && !isProcessing && !output && (
          <div
            className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-400 font-medium flex items-center justify-between"
            data-ocid="largefile.notice"
          >
            <span>
              ⚠ Large file detected — click <strong>Beautify</strong> to format.
            </span>
          </div>
        )}

        {/* Processing spinner */}
        {isProcessing && (
          <div
            className="bg-primary/10 border-b border-primary/20 px-4 py-2 text-xs text-primary font-medium"
            data-ocid="processing.loading_state"
          >
            ⏳ Processing large file…
          </div>
        )}

        {/* Split-screen */}
        <div
          className="flex flex-1 overflow-hidden"
          style={{ minHeight: "480px" }}
        >
          {/* ── LEFT: Input pane ── */}
          <div className="flex flex-col w-1/2 border-r border-border bg-background">
            <div className="flex items-center justify-between px-4 py-2 bg-muted/40 border-b border-border shrink-0">
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                JSON Input
              </span>
              <div className="flex items-center gap-3">
                {/* File upload */}
                <label
                  htmlFor="file-upload"
                  className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                  data-ocid="input.upload_button"
                >
                  Upload File
                </label>
                <input
                  id="file-upload"
                  type="file"
                  accept=".json,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileDrop(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={handleClearAll}
                  data-ocid="input.clear_button"
                  className="text-[10px] font-bold text-destructive hover:underline flex items-center gap-0.5"
                >
                  <Trash2 className="inline h-3 w-3" />
                  Clear
                </button>
              </div>
            </div>
            <textarea
              value={input}
              onChange={(e) => handleInput(e.target.value)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file) handleFileDrop(file);
              }}
              placeholder={
                'Paste your JSON here, drag & drop a .json file, or use Smart Paste — it auto-extracts the JSON block for you.\n\ne.g. {"name":"DataClean","version":1}'
              }
              spellCheck={false}
              data-ocid="input.textarea"
              className={`flex-1 resize-none p-4 font-mono text-sm leading-relaxed outline-none bg-transparent text-foreground placeholder:text-muted-foreground ${
                error ? "border-l-2 border-destructive" : ""
              }`}
              style={{ fontFamily: "var(--font-mono)", tabSize: indentSize }}
            />
          </div>

          {/* ── RIGHT: Output pane ── */}
          <div
            className="flex flex-col w-1/2 output-pane"
            style={{
              backgroundColor: "oklch(0.10 0.01 260)",
              color: "oklch(0.88 0.01 260)",
            }}
          >
            {/* Output header */}
            <div
              className="flex items-center justify-between px-4 py-2 shrink-0"
              style={{
                backgroundColor: "oklch(0.14 0.01 260)",
                borderBottom: "1px solid oklch(0.22 0.01 260)",
              }}
            >
              <span
                className="text-[10px] font-black uppercase tracking-widest"
                style={{ color: "oklch(0.55 0.01 260)" }}
              >
                {viewMode === "code" && "Formatted Output"}
                {viewMode === "tree" && "Tree View"}
                {viewMode === "table" && "Table View"}
                {viewMode === "csv" && "CSV Export"}
              </span>
              <div className="flex items-center gap-2">
                {parsedObj !== null && !error && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                    style={{
                      backgroundColor: "oklch(0.65 0.18 155 / 0.2)",
                      color: "oklch(0.7 0.18 155)",
                    }}
                  >
                    ✓ Valid JSON
                  </span>
                )}
                {error && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                    style={{
                      backgroundColor: "oklch(0.65 0.19 22 / 0.2)",
                      color: "oklch(0.7 0.18 22)",
                    }}
                  >
                    ✗ Invalid
                  </span>
                )}
              </div>
            </div>

            {/* Output content */}
            <div
              data-ocid="output.panel"
              className="flex-1 overflow-auto"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {/* Code view */}
              {viewMode === "code" && (
                <pre
                  className="text-sm leading-relaxed p-4 m-0 whitespace-pre-wrap break-all"
                  style={{ color: "oklch(0.88 0.01 260)" }}
                  data-ocid="output.code_view"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: controlled syntax highlighter
                  dangerouslySetInnerHTML={{
                    __html:
                      outputHTML ||
                      (error
                        ? `<span style="color:oklch(0.7 0.18 22)">${error}</span>`
                        : '<span style="color:oklch(0.4 0.01 260);font-style:italic">Results will appear here once you paste valid JSON…</span>'),
                  }}
                />
              )}

              {/* Tree view */}
              {viewMode === "tree" && (
                <div className="p-4 text-sm" data-ocid="output.tree_view">
                  {parsedObj !== null ? (
                    <TreeNode value={parsedObj} depth={0} />
                  ) : (
                    <span
                      style={{
                        color: "oklch(0.4 0.01 260)",
                        fontStyle: "italic",
                      }}
                    >
                      {error ? error : "Parse valid JSON to see the tree view…"}
                    </span>
                  )}
                </div>
              )}

              {/* Table view */}
              {viewMode === "table" && (
                <div className="p-4 h-full" data-ocid="output.table_view">
                  {parsedObj !== null ? (
                    <TableView data={parsedObj} />
                  ) : (
                    <span
                      style={{
                        color: "oklch(0.4 0.01 260)",
                        fontStyle: "italic",
                      }}
                    >
                      {error ? error : "Parse valid JSON to see table view…"}
                    </span>
                  )}
                </div>
              )}

              {/* CSV view */}
              {viewMode === "csv" && (
                <div
                  className="flex flex-col h-full"
                  data-ocid="output.csv_view"
                >
                  {csvOutput ? (
                    <>
                      <div className="px-4 pt-3 pb-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleDownloadCSV}
                          className="text-xs"
                          style={{
                            borderColor: "oklch(0.35 0.01 260)",
                            color: "oklch(0.8 0.01 260)",
                          }}
                          data-ocid="csv.download_button"
                        >
                          <FileDown className="h-3.5 w-3.5 mr-1" />
                          Download CSV
                        </Button>
                        <span
                          className="ml-3 text-xs"
                          style={{ color: "oklch(0.5 0.01 260)" }}
                        >
                          {csvOutput.split("\n").length - 1} data rows
                        </span>
                      </div>
                      <pre
                        className="flex-1 overflow-auto p-4 pt-0 text-sm leading-relaxed whitespace-pre m-0"
                        style={{ color: "oklch(0.75 0.01 260)" }}
                      >
                        {csvOutput}
                      </pre>
                    </>
                  ) : (
                    <div className="p-4">
                      <span
                        style={{
                          color: "oklch(0.4 0.01 260)",
                          fontStyle: "italic",
                        }}
                      >
                        {parsedObj !== null
                          ? "CSV requires an array of objects. Current data cannot be converted."
                          : error
                            ? error
                            : "Parse valid JSON array to see CSV export…"}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Error bar at bottom of output pane */}
            {error && (
              <div
                className="px-4 py-2 text-xs font-medium shrink-0 flex items-start gap-2"
                style={{
                  backgroundColor: "oklch(0.65 0.19 22 / 0.15)",
                  borderTop: "1px solid oklch(0.65 0.19 22 / 0.3)",
                  color: "oklch(0.78 0.15 22)",
                }}
                data-ocid="output.error_state"
              >
                <span className="shrink-0">✗</span>
                <span className="break-all">{error}</span>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── Bottom ad banner ── */}
      <AdBanner
        imgSrc="https://adsection.tigoy.com/002.png"
        linkHref="https://adsection.tigoy.com/ad002.html"
        alt="Bottom Advertisement"
      />

      <Footer />
      <Toaster richColors closeButton position="bottom-center" />
    </div>
  );
}
