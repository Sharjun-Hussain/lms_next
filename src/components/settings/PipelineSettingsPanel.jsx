"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  KanbanSquare,
  Loader2,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

/**
 * Full multi-pipeline & stage customizer (mirrors ERP /crm/settings?tab=deal).
 * Supports creating/renaming/deleting pipelines, setting default, and
 * adding/renaming/reordering/deleting stages with probability & open/won/lost types.
 */
export function PipelineSettingsPanel({ token }) {
  const confirm = useConfirm();
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [pipelines, setPipelines] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const selectedIdRef = useRef(null);
  selectedIdRef.current = selectedId;
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [newPipeName, setNewPipeName] = useState("");
  const [editPipeName, setEditPipeName] = useState("");
  const [editPipeDesc, setEditPipeDesc] = useState("");
  const [newStageName, setNewStageName] = useState("");
  const [newStageProb, setNewStageProb] = useState("50");
  const [newStageType, setNewStageType] = useState("open");
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

  const flash = useCallback((type, text) => {
    if (!text) return;
    if (type === "error") toast.error(text);
    else toast.success(text);
  }, []);

  const loadPipelines = useCallback(async (keepId = null) => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.get("/pipelines", auth());
      const rows = res.data?.data?.data || [];
      setPipelines(rows);
      const currentId = keepId || selectedIdRef.current;
      const next =
        (currentId && rows.find((p) => p.id === currentId)) ||
        rows.find((p) => p.is_default) ||
        rows[0];
      if (next) {
        setSelectedId(next.id);
        setEditPipeName(next.name || "");
        setEditPipeDesc(next.description || "");
      }
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load pipelines.");
    } finally {
      setLoading(false);
    }
  }, [token, auth, flash]);

  useEffect(() => {
    loadPipelines();
  }, [loadPipelines]);

  const selected = pipelines.find((p) => p.id === selectedId) || null;
  const stages = selected?.stages || [];

  const selectPipeline = (pipe) => {
    setSelectedId(pipe.id);
    setEditPipeName(pipe.name || "");
    setEditPipeDesc(pipe.description || "");
  };

  const createPipeline = async (e) => {
    e.preventDefault();
    if (!newPipeName.trim()) return;
    setBusy(true);
    try {
      const res = await api.post("/pipelines", { name: newPipeName.trim() }, auth());
      setNewPipeName("");
      flash("success", "Pipeline created with starter stages.");
      await loadPipelines(res.data?.data?.id);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not create pipeline.");
    } finally {
      setBusy(false);
    }
  };

  const savePipelineMeta = async (e) => {
    e.preventDefault();
    if (!selected || !editPipeName.trim()) return;
    setBusy(true);
    try {
      await api.put(
        `/pipelines/${selected.id}`,
        { name: editPipeName.trim(), description: editPipeDesc.trim() || null },
        auth(),
      );
      flash("success", "Pipeline saved.");
      setDirty(false);
      await loadPipelines(selected.id);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not update pipeline.");
    } finally {
      setBusy(false);
    }
  };

  const setDefaultPipeline = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await api.put(`/pipelines/${selected.id}`, { is_default: true }, auth());
      flash("success", `"${selected.name}" set as default pipeline.`);
      await loadPipelines(selected.id);
    } catch (err) {
      flash("error", err.response?.data?.message || "Failed setting default.");
    } finally {
      setBusy(false);
    }
  };

  const deletePipeline = async () => {
    if (!selected) return;
    const ok = await confirm({
      title: `Delete pipeline "${selected.name}"?`,
      description: "All stages in this pipeline will be removed. Ensure no deals remain inside.",
      confirmLabel: "Delete pipeline",
    });
    if (!ok) return;
    setBusy(true);
    try {
      await api.delete(`/pipelines/${selected.id}`, auth());
      flash("success", "Pipeline deleted.");
      await loadPipelines(null);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete pipeline.");
    } finally {
      setBusy(false);
    }
  };

  const addStage = async (e) => {
    e.preventDefault();
    if (!selected || !newStageName.trim()) return;
    setBusy(true);
    try {
      await api.post(
        `/pipelines/${selected.id}/stages`,
        {
          name: newStageName.trim(),
          probability: Number(newStageProb) || 50,
          stage_type: newStageType,
        },
        auth(),
      );
      setNewStageName("");
      flash("success", "Stage added.");
      setDirty(false);
      await loadPipelines(selected.id);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not add stage.");
    } finally {
      setBusy(false);
    }
  };

  const updateStage = async (stageId, patch) => {
    if (!selected) return;
    try {
      await api.put(`/pipelines/${selected.id}/stages/${stageId}`, patch, auth());
      await loadPipelines(selected.id);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not update stage.");
    }
  };

  const moveStage = async (index, delta) => {
    if (!selected) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= stages.length) return;
    const copy = [...stages];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    try {
      await api.post(
        `/pipelines/${selected.id}/stages/reorder`,
        { stage_ids: copy.map((s) => s.id) },
        auth(),
      );
      await loadPipelines(selected.id);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not reorder stages.");
    }
  };

  const deleteStage = async (stageId) => {
    if (!selected) return;
    const stageObj = stages.find((s) => s.id === stageId);
    const fallback = stages.find((s) => s.id !== stageId);
    const ok = await confirm({
      title: `Delete stage "${stageObj?.name || "stage"}"?`,
      description: fallback
        ? `Any deals inside this stage will be moved to "${fallback.name}".`
        : "This stage will be permanently removed.",
      confirmLabel: "Delete stage",
    });
    if (!ok) return;
    const qs = fallback ? `?move_to_stage_id=${fallback.id}` : "";
    try {
      await api.delete(`/pipelines/${selected.id}/stages/${stageId}${qs}`, auth());
      flash("success", "Stage deleted.");
      await loadPipelines(selected.id);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete stage.");
    }
  };

  return (
    <div
      className="flex flex-col gap-5"
      onInputCapture={() => setDirty(true)}
      onChangeCapture={() => setDirty(true)}
    >
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <KanbanSquare className="size-4 text-muted-foreground" />
              Pipelines & Stages
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Create multiple pipelines, rename stages, reorder columns, and configure win probabilities.
            </p>
          </div>
          <form onSubmit={createPipeline} className="flex items-center gap-2">
            <Input
              className="h-9 w-56"
              placeholder="New pipeline name..."
              value={newPipeName}
              onChange={(e) => setNewPipeName(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy || !newPipeName.trim()}>
              <Plus className="size-4" />
              Create
            </Button>
          </form>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
            {/* Pipeline list */}
            <div className="flex flex-col gap-1.5">
              {pipelines.map((pipe) => {
                const active = pipe.id === selectedId;
                return (
                  <button
                    key={pipe.id}
                    type="button"
                    onClick={() => selectPipeline(pipe)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-[13px] transition-colors cursor-pointer",
                      active
                        ? "border-foreground/20 bg-muted font-semibold text-foreground"
                        : "border-transparent hover:bg-muted/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className="truncate">{pipe.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {pipe.is_default && (
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      )}
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {(pipe.stages || []).length}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected pipeline editor */}
            {selected && (
              <div className="flex flex-col gap-5 border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                <form onSubmit={savePipelineMeta} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs">Pipeline Name</Label>
                    <Input
                      required
                      value={editPipeName}
                      onChange={(e) => setEditPipeName(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs">Description</Label>
                    <Input
                      placeholder="Optional description"
                      value={editPipeDesc}
                      onChange={(e) => setEditPipeDesc(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button type="submit" size="sm" disabled={busy}>
                      <Check className="size-4" />
                      Save
                    </Button>
                    {!selected.is_default && (
                      <Button type="button" size="sm" variant="outline" onClick={setDefaultPipeline}>
                        <Star className="size-3.5" />
                        Default
                      </Button>
                    )}
                    {pipelines.length > 1 && (
                      <Button type="button" size="icon" variant="ghost" onClick={deletePipeline} aria-label="Delete pipeline">
                        <Trash2 className="size-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </form>

                {/* Stages list */}
                <div className="flex flex-col gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Stages ({stages.length})
                  </div>
                  {stages.map((st, idx) => (
                    <div
                      key={st.id}
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/20 p-2.5"
                    >
                      <div className="flex flex-col">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveStage(idx, -1)}
                          className="text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                          aria-label="Move stage up"
                        >
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === stages.length - 1}
                          onClick={() => moveStage(idx, 1)}
                          className="text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                          aria-label="Move stage down"
                        >
                          <ArrowDown className="size-3.5" />
                        </button>
                      </div>

                      <Input
                        className="h-9 flex-1 min-w-40"
                        defaultValue={st.name}
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (val && val !== st.name) updateStage(st.id, { name: val });
                        }}
                      />

                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          className="h-9 w-20 text-right tabular-nums"
                          defaultValue={st.probability}
                          onBlur={(e) => {
                            const num = Number(e.target.value);
                            if (Number.isFinite(num) && num !== st.probability) {
                              updateStage(st.id, { probability: num });
                            }
                          }}
                        />
                        <span className="text-xs text-muted-foreground">%</span>
                      </div>

                      <Select
                        value={st.stage_type}
                        onValueChange={(v) => updateStage(st.id, { stage_type: v })}
                      >
                        <SelectTrigger className="h-9 w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="won">Won</SelectItem>
                          <SelectItem value="lost">Lost</SelectItem>
                        </SelectContent>
                      </Select>

                      <Badge variant="outline" className="text-[11px] tabular-nums">
                        #{idx + 1}
                      </Badge>

                      {stages.length > 1 && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          onClick={() => deleteStage(st.id)}
                          aria-label={`Delete ${st.name}`}
                        >
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  ))}

                  {/* Add new stage row */}
                  <form onSubmit={addStage} className="mt-1 flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border p-2.5">
                    <Input
                      className="h-9 flex-1 min-w-40"
                      placeholder="New stage name (e.g. Interview)"
                      value={newStageName}
                      onChange={(e) => setNewStageName(e.target.value)}
                    />
                    <div className="flex items-center gap-1">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        className="h-9 w-20 text-right tabular-nums"
                        value={newStageProb}
                        onChange={(e) => setNewStageProb(e.target.value)}
                      />
                      <span className="text-xs text-muted-foreground">%</span>
                    </div>
                    <Select value={newStageType} onValueChange={setNewStageType}>
                      <SelectTrigger className="h-9 w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="won">Won</SelectItem>
                        <SelectItem value="lost">Lost</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="submit" size="sm" disabled={busy || !newStageName.trim()}>
                      <Plus className="size-4" />
                      Add stage
                    </Button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
