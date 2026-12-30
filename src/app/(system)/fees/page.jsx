"use client";

import {
  AlertTriangle,
  Ban,
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  FilePlus2,
  Layers,
  Loader2,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  Wallet,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import {
  FeePlanModal,
  GlobalCreateInvoiceModal,
} from "@/components/fees/FeePlanModal";
import { AccessDenied } from "@/components/general/access-denied";
import { RecordPaymentModal } from "@/components/students/FeeActionsModals";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const INVOICE_BADGE = {
  paid: "success",
  partial: "orange",
  unpaid: "violet",
  overdue: "destructive",
  void: "slate",
};

const fmtMoney = (n) => `LKR ${Number(n || 0).toLocaleString()}`;

function csvCell(val) {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

/**
 * Upgraded Fees & Billing Hub — manual Cash, Bank Transfer, and Card payments only (NO PayHere).
 */
export default function FeesPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();

  const canView = hasPermission("fees:view");
  const canCreate = hasPermission("fees:create");
  const canUpdate = hasPermission("fees:update");
  const canDelete = hasPermission("fees:delete");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("invoices");
  const [plans, setPlans] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);

  // Filters
  const [invSearch, setInvSearch] = useState("");
  const [invStatus, setInvStatus] = useState("all");
  const [invSort, setInvSort] = useState("due_asc");
  const [expandedInvId, setExpandedInvId] = useState(null);
  const [paySearch, setPaySearch] = useState("");
  const [payMethodFilter, setPayMethodFilter] = useState("all");

  // Modals
  const [payInvoice, setPayInvoice] = useState(null);
  const [newInvoiceOpen, setNewInvoiceOpen] = useState(false);
  const [newPlanOpen, setNewPlanOpen] = useState(false);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const [plRes, invRes, payRes, stRes, prRes] = await Promise.all([
        api.get("/fees/plans", auth()),
        api.get("/fees/invoices?size=100", auth()),
        api.get("/fees/payments?size=100", auth()),
        api.get("/students?page=1&size=100", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/programs", auth()).catch(() => ({ data: { data: { data: [] } } })),
      ]);
      setPlans(plRes.data?.data?.data || []);
      setInvoices(invRes.data?.data?.data || []);
      setPayments(payRes.data?.data?.data || []);
      setStudents(stRes.data?.data?.data || []);
      setPrograms(prRes.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load fees.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth, flash]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  // Live financial KPIs
  const metrics = useMemo(() => {
    const active = invoices.filter((i) => i.status !== "void");
    const billed = active.reduce((s, i) => s + Number(i.amount || 0), 0);
    const collected = active.reduce((s, i) => s + Number(i.paid_amount || 0), 0);
    const now = new Date();
    const overdue = active.filter(
      (i) => i.status !== "paid" && i.due_date && new Date(i.due_date) < now,
    ).length;
    return {
      billed,
      collected,
      outstanding: Math.max(0, billed - collected),
      overdue,
      rate: billed > 0 ? Math.round((collected / billed) * 100) : 100,
    };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    const now = new Date();
    const rows = invoices.filter((inv) => {
      const isOverdue = inv.status !== "paid" && inv.status !== "void" && inv.due_date && new Date(inv.due_date) < now;
      if (invStatus === "overdue" && !isOverdue) return false;
      if (invStatus !== "all" && invStatus !== "overdue" && inv.status !== invStatus) return false;
      if (q) {
        const hay = `${inv.number} ${inv.student?.full_name || ""} ${inv.description || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...rows].sort((a, b) => {
      if (invSort === "due_asc") return String(a.due_date || "9999").localeCompare(String(b.due_date || "9999"));
      if (invSort === "amount_desc") return Number(b.amount || 0) - Number(a.amount || 0);
      if (invSort === "balance_desc") {
        return (Number(b.amount || 0) - Number(b.paid_amount || 0)) - (Number(a.amount || 0) - Number(a.paid_amount || 0));
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });
  }, [invoices, invSearch, invStatus, invSort]);

  const filteredPayments = useMemo(() => {
    const q = paySearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (payMethodFilter !== "all" && p.method !== payMethodFilter) return false;
      if (q) {
        const hay = `${p.receipt_no || ""} ${p.invoice?.number || ""} ${p.invoice?.student?.full_name || ""} ${p.ref || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payments, paySearch, payMethodFilter]);

  const voidInvoice = async (inv) => {
    try {
      await api.patch(`/fees/invoices/${inv.id}/void`, {}, auth());
      flash("success", `Invoice ${inv.number} voided.`);
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not void invoice.");
    }
  };

  const deletePlan = async (id) => {
    try {
      await api.delete(`/fees/plans/${id}`, auth());
      flash("success", "Fee plan deleted.");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete fee plan.");
    }
  };

  const exportInvoicesCsv = () => {
    const header = ["Invoice", "Student", "Description", "Amount", "Paid", "Balance", "Due Date", "Status"];
    const lines = [
      header.map(csvCell).join(","),
      ...filteredInvoices.map((i) =>
        [
          i.number,
          i.student?.full_name || "",
          i.description || "",
          Number(i.amount || 0),
          Number(i.paid_amount || 0),
          Math.max(0, Number(i.amount || 0) - Number(i.paid_amount || 0)),
          i.due_date || "",
          i.status,
        ].map(csvCell).join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canView) {
    return (
      <AccessDenied message="You need fees:view permission to access Fees." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Finance & Billing"
        title="Fees & Payments"
        subtitle="Manage tuition fee plans, installment schedules, invoices, and cash, bank transfer, or card receipts."
        icon={Receipt}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing}
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
              Refresh
            </Button>
            {canCreate && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setNewPlanOpen(true)}
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <Plus className="size-4" />
                  New Plan
                </Button>
                <Button
                  size="sm"
                  onClick={() => setNewInvoiceOpen(true)}
                  className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                >
                  <FilePlus2 className="size-4" />
                  Issue Invoice
                </Button>
              </>
            )}
          </>
        }
      >
        <div className="relative flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-2.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 tabular-nums">
            Collection Rate: {metrics.rate}%
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 tabular-nums">
            Fee Plans: {plans.length}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            Methods: Cash · Bank · Card
          </span>
        </div>
      </StudioHeroBanner>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Total Billed" value={fmtMoney(metrics.billed)} sub={`${invoices.filter((i) => i.status !== "void").length} active invoices`} icon={Receipt} tone="violet" />
        <StudioKpiCard index={2} label="Total Collected" value={fmtMoney(metrics.collected)} sub={`${metrics.rate}% collected`} icon={Wallet} tone="emerald" />
        <StudioKpiCard index={3} label="Outstanding" value={fmtMoney(metrics.outstanding)} sub="Pending balance" icon={Banknote} tone="orange" />
        <StudioKpiCard index={4} label="Overdue Invoices" value={String(metrics.overdue)} sub="Past due date" icon={AlertTriangle} tone={metrics.overdue > 0 ? "red" : "slate"} />
      </div>

      {notice && (
        <div
          className={cn(
            studioMotion.in,
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[13px]",
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
          )}
        >
          {notice.type === "error" ? <XCircle className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0" />}
          {notice.text}
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="invoices" className="gap-1.5">
              <Receipt className="size-3.5" />
              Invoices ({invoices.length})
            </TabsTrigger>
            <TabsTrigger value="payments" className="gap-1.5">
              <CreditCard className="size-3.5" />
              Payments ({payments.length})
            </TabsTrigger>
            <TabsTrigger value="plans" className="gap-1.5">
              <Layers className="size-3.5" />
              Fee Plans ({plans.length})
            </TabsTrigger>
          </TabsList>

          {tab === "invoices" && (
            <Button size="sm" variant="outline" onClick={exportInvoicesCsv} disabled={filteredInvoices.length === 0}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
          )}
        </div>

        {/* ── INVOICES ────────────────────────────────────────────────── */}
        <TabsContent value="invoices">
          <StudioSection index={2} title="Invoices Ledger" description="Click any row to inspect payment receipts recorded against it." icon={Receipt} tone="violet" noPadding>
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-muted/20 px-5 py-3">
              <div className="relative min-w-52 flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="h-9 pl-9 text-[13px]" placeholder="Search invoice no, student, description..." value={invSearch} onChange={(e) => setInvSearch(e.target.value)} />
              </div>
              <Select value={invStatus} onValueChange={setInvStatus}>
                <SelectTrigger className="h-9 w-36 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="void">Void</SelectItem>
                </SelectContent>
              </Select>
              <Select value={invSort} onValueChange={setInvSort}>
                <SelectTrigger className="h-9 w-40 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="due_asc">Due Date: Soonest</SelectItem>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="amount_desc">Amount: High → Low</SelectItem>
                  <SelectItem value="balance_desc">Balance: High → Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filteredInvoices.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center text-[13px] text-muted-foreground">No invoices match your filters.</TableCell></TableRow>
                ) : (
                  filteredInvoices.map((inv) => {
                    const isExpanded = expandedInvId === inv.id;
                    const invPayments = inv.payments || [];
                    return (
                      <Fragment key={inv.id}>
                        <TableRow className="cursor-pointer" onClick={() => setExpandedInvId((cur) => (cur === inv.id ? null : inv.id))}>
                          <TableCell className="font-mono text-xs tabular-nums">{inv.number}</TableCell>
                          <TableCell>
                            {inv.student ? (
                              <Link href={`/students/${inv.student.id}`} onClick={(e) => e.stopPropagation()} className="text-xs font-semibold hover:text-[#6a2ff0]">
                                {inv.student.full_name}
                              </Link>
                            ) : (
                              "-"
                            )}
                            {inv.description && <div className="max-w-xs truncate text-[11px] text-muted-foreground">{inv.description}</div>}
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{fmtMoney(inv.amount)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">{fmtMoney(inv.paid_amount)}</TableCell>
                          <TableCell className="text-xs tabular-nums">{inv.due_date || "-"}</TableCell>
                          <TableCell><Badge variant={INVOICE_BADGE[inv.status] || "slate"}>{inv.status}</Badge></TableCell>
                          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              {canCreate && !["paid", "void"].includes(inv.status) && (
                                <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={() => setPayInvoice(inv)}>
                                  <CreditCard className="size-3" />
                                  Pay
                                </Button>
                              )}
                              {canUpdate && inv.status !== "void" && Number(inv.paid_amount || 0) === 0 && (
                                <Button size="icon" variant="ghost" className="size-7" title="Void invoice" onClick={() => voidInvoice(inv)}>
                                  <Ban className="size-3.5 text-red-500" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow className="bg-muted/25">
                            <TableCell colSpan={7} className="px-6 py-3.5 text-xs">
                              {invPayments.length === 0 ? (
                                <span className="text-muted-foreground">No payments recorded yet for {inv.number}.</span>
                              ) : (
                                <div className="flex flex-col gap-1.5">
                                  <div className="font-semibold text-foreground">Payments ({invPayments.length})</div>
                                  {invPayments.map((p) => (
                                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2">
                                      <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="text-[10px] uppercase">{p.method}</Badge>
                                        <span className="font-mono font-semibold tabular-nums">{fmtMoney(p.amount)}</span>
                                        {p.receipt_no && <span className="font-mono text-muted-foreground">{p.receipt_no}</span>}
                                      </div>
                                      <span className="text-muted-foreground tabular-nums">{new Date(p.paid_at).toLocaleString()}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        {/* ── PAYMENTS ────────────────────────────────────────────────── */}
        <TabsContent value="payments">
          <StudioSection index={2} title="Payment Receipts" icon={CreditCard} tone="emerald" noPadding>
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-muted/20 px-5 py-3">
              <div className="relative min-w-52 flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="h-9 pl-9 text-[13px]" placeholder="Search receipt, invoice, student..." value={paySearch} onChange={(e) => setPaySearch(e.target.value)} />
              </div>
              <Select value={payMethodFilter} onValueChange={setPayMethodFilter}>
                <SelectTrigger className="h-9 w-40 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All methods</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank">Bank Transfer</SelectItem>
                  <SelectItem value="card">Card / POS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Paid At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center text-[13px] text-muted-foreground">No payments match your filters.</TableCell></TableRow>
                ) : (
                  filteredPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs tabular-nums">{p.receipt_no}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{p.invoice?.number || "-"}</TableCell>
                      <TableCell className="text-xs">{p.invoice?.student?.full_name || "-"}</TableCell>
                      <TableCell className="font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{fmtMoney(p.amount)}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px] uppercase">{p.method}</Badge></TableCell>
                      <TableCell className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">{new Date(p.paid_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        {/* ── FEE PLANS ───────────────────────────────────────────────── */}
        <TabsContent value="plans">
          {plans.length === 0 ? (
            <StudioSection index={2} className="py-12 text-center">
              <div className="flex flex-col items-center gap-2.5">
                <StudioIconTile icon={Layers} tone="slate" size="lg" />
                <h3 className="text-[15px] font-semibold">No fee plans created yet</h3>
                <p className="max-w-sm text-[13px] text-muted-foreground">
                  Create installment-based fee plans so enrollment automatically generates student invoices.
                </p>
              </div>
            </StudioSection>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {plans.map((pl, idx) => (
                <div
                  key={pl.id}
                  style={{ "--i": Math.min(idx + 1, 9) }}
                  className={cn(studioMotion.in, studioMotion.card, "flex flex-col gap-3 rounded-2xl border border-border bg-card p-5")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <StudioIconTile icon={Layers} tone="violet" size="sm" />
                      <div>
                        <div className="text-[14px] font-semibold">{pl.name}</div>
                        <div className="text-xs text-muted-foreground">{pl.program?.name || "Any program"}</div>
                      </div>
                    </div>
                    {canDelete && (
                      <Button size="icon" variant="ghost" className="size-8" onClick={() => deletePlan(pl.id)}>
                        <Trash2 className="size-3.5 text-red-500" />
                      </Button>
                    )}
                  </div>
                  <div className="text-2xl font-semibold tracking-tight tabular-nums">
                    {pl.currency} {Number(pl.total_amount || 0).toLocaleString()}
                  </div>
                  <div className="flex flex-col gap-1.5 border-t border-border pt-3 text-xs">
                    {(pl.installments || []).length === 0 ? (
                      <span className="text-muted-foreground">Single lump-sum fee</span>
                    ) : (
                      pl.installments.map((inst) => (
                        <div key={inst.id} className="flex items-center justify-between gap-2 text-muted-foreground">
                          <span className="truncate">{inst.label}</span>
                          <span className="font-mono tabular-nums text-foreground">
                            {Number(inst.amount).toLocaleString()} (+{inst.due_offset_days}d)
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <RecordPaymentModal
        open={Boolean(payInvoice)}
        onOpenChange={(v) => { if (!v) setPayInvoice(null); }}
        invoice={payInvoice}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
      <GlobalCreateInvoiceModal
        open={newInvoiceOpen}
        onOpenChange={setNewInvoiceOpen}
        students={students}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
      <FeePlanModal
        open={newPlanOpen}
        onOpenChange={setNewPlanOpen}
        programs={programs}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
    </div>
  );
}
