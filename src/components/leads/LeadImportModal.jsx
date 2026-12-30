"use client";

import {
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
  XCircle,
} from "lucide-react";
import Papa from "papaparse";
import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { studioMotion } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const TARGET_FIELDS = [
  { key: "name", label: "Full Name", required: true, aliases: ["name", "full name", "fullname", "student name", "lead name"] },
  { key: "phone", label: "Phone / WhatsApp", aliases: ["phone", "mobile", "whatsapp", "contact", "tel", "phone_number"] },
  { key: "email", label: "Email", aliases: ["email", "email address", "mail"] },
  { key: "source", label: "Source", aliases: ["source", "lead source", "channel", "platform"] },
  { key: "course_interest_text", label: "Course Interest", aliases: ["course", "program", "course interest", "course_interest_text"] },
  { key: "campaign", label: "Campaign", aliases: ["campaign", "ad name", "campaign_name", "utm_campaign"] },
  { key: "priority", label: "Priority", aliases: ["priority", "urgency"] },
  { key: "notes", label: "Notes", aliases: ["notes", "note", "message", "remarks", "comments"] },
];

const autoDetectMapping = (headers) => {
  const map = {};
  for (const field of TARGET_FIELDS) {
    const match = headers.find((h) =>
      field.aliases.includes(String(h || "").trim().toLowerCase()),
    );
    map[field.key] = match || "__skip__";
  }
  return map;
};

/**
 * Multi-step CSV / Excel Lead Import Wizard with drag-and-drop upload,
 * smart column auto-mapping, live preview, dedupe/auto-assign options,
 * and detailed results summary.
 */
export function LeadImportModal({ open, onOpenChange, token, onImported }) {
  const fileRef = useRef(null);
  const [step, setStep] = useState(1); // 1=upload, 2=map, 3=result
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [defaultSource, setDefaultSource] = useState("manual");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [autoAssign, setAutoAssign] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);

  const reset = () => {
    setStep(1);
    setFileName("");
    setHeaders([]);
    setRawRows([]);
    setMapping({});
    setError("");
    setSummary(null);
  };

  const handleClose = (next) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const parseFile = async (file) => {
    if (!file) return;
    setError("");
    setFileName(file.name);
    const ext = file.name.split(".").pop()?.toLowerCase();

    try {
      let rows = [];
      if (ext === "csv") {
        rows = await new Promise((resolve, reject) => {
          Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (res) => resolve(res.data || []),
            error: reject,
          });
        });
      } else if (["xlsx", "xls"].includes(ext)) {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      } else {
        setError("Unsupported file type. Upload a .csv, .xlsx, or .xls file.");
        return;
      }

      if (!rows.length) {
        setError("The file contains no data rows.");
        return;
      }

      const detectedHeaders = Object.keys(rows[0] || {});
      setHeaders(detectedHeaders);
      setRawRows(rows);
      setMapping(autoDetectMapping(detectedHeaders));
      setStep(2);
    } catch (err) {
      setError(err.message || "Could not parse spreadsheet.");
    }
  };

  const runImport = async () => {
    if (!mapping.name || mapping.name === "__skip__") {
      setError("Map at least the Full Name column before importing.");
      return;
    }
    setImporting(true);
    setError("");
    try {
      const leads = rawRows.slice(0, 1000).map((row) => {
        const obj = {};
        for (const f of TARGET_FIELDS) {
          const col = mapping[f.key];
          if (col && col !== "__skip__") {
            obj[f.key] = row[col] !== undefined ? String(row[col]).trim() : "";
          }
        }
        return obj;
      });

      const res = await api.post(
        "/leads/import",
        {
          leads,
          skip_duplicates: skipDuplicates,
          auto_assign: autoAssign,
          default_source: defaultSource,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      setSummary(res.data?.data || {});
      setStep(3);
      if (onImported) onImported();
    } catch (err) {
      setError(err.response?.data?.message || "Import failed.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <div className={studioMotion.hero}>
          {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
            <span
              key={color}
              aria-hidden="true"
              className={studioMotion.slat}
              style={{ "--slat": color, "--i": i }}
            />
          ))}
          <DialogHeader className="relative p-5 text-left">
            <div className="flex items-center gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
                <FileSpreadsheet className="size-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-semibold text-white">
                  Import Leads (CSV / Excel)
                </DialogTitle>
                <DialogDescription className="text-[13px] text-[#cbc6df]">
                  Step {step} of 3 —{" "}
                  {step === 1
                    ? "Upload spreadsheet"
                    : step === 2
                      ? `Map columns (${rawRows.length} rows detected)`
                      : "Import summary"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={studioMotion.triLine} />

        <div className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto p-5 sm:p-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </div>
          )}

          {step === 1 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                parseFile(e.dataTransfer.files?.[0]);
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-12 text-center transition-all duration-200 cursor-pointer",
                dragging
                  ? "border-[#6a2ff0] bg-[#6a2ff0]/8 scale-[1.01]"
                  : "border-border bg-muted/20 hover:border-[#6a2ff0]/50 hover:bg-[#6a2ff0]/[0.03]",
              )}
            >
              <span className="flex size-14 items-center justify-center rounded-2xl bg-[#6a2ff0]/10 text-[#6a2ff0] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]">
                <Upload className="size-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Drop your CSV or Excel file here, or click to browse
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Supports .csv, .xlsx, .xls · Up to 1,000 leads per batch · Auto-detects Meta & Google Form exports
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => parseFile(e.target.files?.[0])}
              />
            </button>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4 animate-page-enter">
              <div className="flex items-center justify-between">
                <Badge variant="violet">{fileName}</Badge>
                <Button size="sm" variant="ghost" onClick={reset}>
                  Choose another file
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {TARGET_FIELDS.map((field) => (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/15 px-3 py-2"
                  >
                    <span className="text-[13px] font-medium">
                      {field.label}
                      {field.required && <span className="ml-0.5 text-[#ef2fb8]">*</span>}
                    </span>
                    <Select
                      value={mapping[field.key] || "__skip__"}
                      onValueChange={(v) =>
                        setMapping((p) => ({ ...p, [field.key]: v }))
                      }
                    >
                      <SelectTrigger className="w-44 h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__skip__">— Skip —</SelectItem>
                        {headers.map((h) => (
                          <SelectItem key={h} value={h}>
                            {h}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/20 p-3.5 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Default source</Label>
                  <Select value={defaultSource} onValueChange={setDefaultSource}>
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="meta_ads">Meta Ads</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="web_form">Web Form</SelectItem>
                      <SelectItem value="referral">Referral</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 pt-4">
                  <Switch checked={skipDuplicates} onCheckedChange={setSkipDuplicates} />
                  <span className="text-xs font-medium">Skip duplicates (email/phone)</span>
                </div>
                <div className="flex items-center gap-2 pt-4">
                  <Switch checked={autoAssign} onCheckedChange={setAutoAssign} />
                  <span className="text-xs font-medium">Run auto-assign rules</span>
                </div>
              </div>

              <div className="rounded-xl border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Course</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rawRows.slice(0, 4).map((r, i) => (
                      <TableRow key={`${fileName}-preview-${String(r[mapping.name] || "")}-${String(r[mapping.phone] || "")}-${i + 1}`}>
                        <TableCell>{mapping.name !== "__skip__" ? r[mapping.name] : "-"}</TableCell>
                        <TableCell>{mapping.phone !== "__skip__" ? r[mapping.phone] : "-"}</TableCell>
                        <TableCell>{mapping.email !== "__skip__" ? r[mapping.email] : "-"}</TableCell>
                        <TableCell>{mapping.course_interest_text !== "__skip__" ? r[mapping.course_interest_text] : "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {step === 3 && summary && (
            <div className="flex flex-col gap-4 animate-page-enter">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-center">
                  <CheckCircle2 className="mx-auto size-6 text-emerald-600" />
                  <div className="mt-1 text-2xl font-semibold tabular-nums">{summary.created ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Created</div>
                </div>
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-center">
                  <div className="mt-7 text-2xl font-semibold tabular-nums">{summary.skipped ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Duplicates skipped</div>
                </div>
                <div className="rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-center">
                  <XCircle className="mx-auto size-6 text-red-600" />
                  <div className="mt-1 text-2xl font-semibold tabular-nums">{summary.failed ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Failed</div>
                </div>
              </div>
              {summary.errors?.length > 0 && (
                <ul className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 space-y-1">
                  {summary.errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-border p-4">
          {step === 2 && (
            <>
              <Button variant="outline" onClick={reset}>
                Back
              </Button>
              <Button onClick={runImport} disabled={importing}>
                {importing && <Loader2 className="size-4 animate-spin" />}
                Import {Math.min(rawRows.length, 1000)} lead(s)
              </Button>
            </>
          )}
          {step === 1 && (
            <Button variant="outline" onClick={() => handleClose(false)}>
              Cancel
            </Button>
          )}
          {step === 3 && (
            <Button onClick={() => handleClose(false)}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
