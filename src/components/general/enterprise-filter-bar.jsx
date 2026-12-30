"use client";

import {
  Check,
  ChevronDown,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { createRule, isRuleComplete } from "@/lib/table-filters";
import { cn } from "@/lib/utils";
import {
  AnimatedChip,
  FieldSelect,
  MatchToggle,
  RuleFields,
} from "./table-filter-rules";

// ----------------------------------------------------------------------
// 1. Preset View Tabs (Zoho Books / Shopify style)
// ----------------------------------------------------------------------
export const FilterPresetTabs = ({
  presets = [],
  activePresetId = "all",
  onSelectPreset,
}) => {
  if (!presets || presets.length === 0) return null;

  return (
    <div className="flex items-center gap-1 px-4 pt-3 pb-2 border-b border-border/40 bg-muted/20 overflow-x-auto no-scrollbar text-xs">
      {presets.map((preset) => {
        const isActive = activePresetId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectPreset(preset.id)}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-all shrink-0 cursor-pointer text-xs select-none",
              isActive
                ? "bg-white dark:bg-card text-emerald-700 dark:text-emerald-400 shadow-2xs border border-border/80 font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent",
            )}
          >
            {preset.icon && (
              <span className="shrink-0 text-muted-foreground">
                {preset.icon}
              </span>
            )}
            <span>{preset.label}</span>
            {preset.count !== undefined && (
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-mono leading-none",
                  isActive
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/40"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {preset.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

// ----------------------------------------------------------------------
// 2. Faceted Filter Chip (Individual pill popover)
// ----------------------------------------------------------------------
export const FilterChip = ({
  definition,
  value,
  onChange,
  onRemove,
  currency = "Rs.",
}) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const label = definition.label;
  const type = definition.type || "select";

  const summary = useMemo(() => {
    if (definition.getSummary) return definition.getSummary(value);
    if (value === undefined || value === null || value === "") return null;
    if (type === "multi-select" && Array.isArray(value)) {
      if (value.length === 0) return null;
      if (value.length === 1) {
        const found = definition.options?.find((o) => o.value === value[0]);
        return found ? found.label : value[0];
      }
      return `${value.length} selected`;
    }
    if (type === "range" && typeof value === "object") {
      const min =
        value.min !== undefined && value.min !== ""
          ? `${currency} ${value.min}`
          : null;
      const max =
        value.max !== undefined && value.max !== ""
          ? `${currency} ${value.max}`
          : null;
      if (min && max) return `${min} - ${max}`;
      if (min) return `≥ ${min}`;
      if (max) return `≤ ${max}`;
      return null;
    }
    const found = definition.options?.find((o) => o.value === value);
    return found ? found.label : String(value);
  }, [value, type, definition.options, definition.getSummary, currency]);

  const filteredOptions = useMemo(() => {
    if (!definition.options) return [];
    if (!searchTerm) return definition.options;
    return definition.options.filter((opt) =>
      opt.label.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [definition.options, searchTerm]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div
        className={cn(
          "inline-flex items-center rounded-md border shadow-2xs transition-all duration-200 overflow-hidden text-xs hover:shadow-xs",
          summary
            ? "border-emerald-300 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30"
            : "border-border/80 bg-background hover:bg-muted/40",
        )}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-1.5 px-2 py-0.5 text-xs font-normal text-foreground hover:text-foreground/80 cursor-pointer transition-colors group"
          >
            <span className="text-muted-foreground">{label}:</span>
            <span
              className={cn(
                "font-semibold transition-colors",
                summary
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-muted-foreground italic",
              )}
            >
              {summary || "Select…"}
            </span>
            <ChevronDown
              className={cn(
                "h-3 w-3 text-muted-foreground/70 ml-0.5 transition-transform duration-300 ease-out",
                open && "rotate-180 text-emerald-600 dark:text-emerald-400",
              )}
            />
          </button>
        </PopoverTrigger>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="group/rm px-1 py-0.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all active:scale-90 border-l border-border/60 cursor-pointer"
          title="Remove filter"
        >
          <X className="h-3 w-3 transition-transform duration-300 group-hover/rm:rotate-90 group-hover/rm:scale-110" />
        </button>
      </div>

      <PopoverContent
        align="start"
        sideOffset={6}
        className={cn(
          "w-60 p-2.5 rounded-xl border-border shadow-xl z-50 bg-popover text-popover-foreground transition-all animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200 ease-out",
          definition.contentClassName,
        )}
      >
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50">
          <span className="text-xs font-semibold text-foreground">
            Filter by {label}
          </span>
          {summary && (
            <button
              type="button"
              onClick={() => {
                if (type === "multi-select") onChange([]);
                else if (type === "range") onChange({ min: "", max: "" });
                else onChange("");
                setOpen(false);
              }}
              className="text-[11px] text-muted-foreground hover:text-rose-600 transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {definition.renderContent?.({
          value,
          onChange,
          close: () => setOpen(false),
        })}

        {type === "multi-select" && (
          <div className="space-y-2">
            {definition.options && definition.options.length > 5 && (
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-7 text-xs pl-7"
                />
              </div>
            )}
            <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
              {filteredOptions.map((opt) => {
                const currentArr = Array.isArray(value) ? value : [];
                const checked = currentArr.includes(opt.value);
                return (
                  // biome-ignore lint/a11y/noLabelWithoutControl: wraps the Radix Checkbox primitive (renders a button, not an input)
                  <label
                    key={opt.value}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted cursor-pointer text-xs select-none"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(c) => {
                        const next = c
                          ? [...currentArr, opt.value]
                          : currentArr.filter((v) => v !== opt.value);
                        onChange(next);
                      }}
                      className="rounded"
                    />
                    <span className="flex-1 truncate">{opt.label}</span>
                    {opt.count !== undefined && (
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {opt.count}
                      </span>
                    )}
                  </label>
                );
              })}
              {filteredOptions.length === 0 && (
                <div className="text-xs text-muted-foreground py-2 text-center">
                  No options found
                </div>
              )}
            </div>
          </div>
        )}

        {type === "select" && (
          <div className="space-y-0.5">
            {definition.options?.length > 5 && (
              <div className="relative mb-2">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder={`Search ${label.toLowerCase()}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-7 pl-7 text-xs"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className={cn(
                "w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs cursor-pointer",
                !value
                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-medium"
                  : "hover:bg-muted",
              )}
            >
              <span>All / Any</span>
              {!value && <Check className="h-3 w-3" />}
            </button>
            <div className="max-h-48 overflow-y-auto">
              {filteredOptions.map((opt) => {
                const selected = value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs cursor-pointer text-left",
                      selected
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-medium"
                        : "hover:bg-muted",
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {selected && <Check className="h-3 w-3 shrink-0" />}
                  </button>
                );
              })}
              {filteredOptions.length === 0 && (
                <div className="py-2 text-center text-xs text-muted-foreground">
                  No options found
                </div>
              )}
            </div>
          </div>
        )}

        {type === "range" && (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-medium">
                  Min ({currency})
                </span>
                <Input
                  type="number"
                  placeholder="0"
                  value={value?.min ?? ""}
                  onChange={(e) => onChange({ ...value, min: e.target.value })}
                  className="h-7 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-medium">
                  Max ({currency})
                </span>
                <Input
                  type="number"
                  placeholder="Max"
                  value={value?.max ?? ""}
                  onChange={(e) => onChange({ ...value, max: e.target.value })}
                  className="h-7 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <Button
                size="sm"
                className="h-7 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                onClick={() => setOpen(false)}
              >
                Apply
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

// ----------------------------------------------------------------------
// 3. Add Filter Menu (+ Add Filter dropdown)
// ----------------------------------------------------------------------
export const AddFilterDropdown = ({
  definitions = [],
  activeFilterKeys = [],
  onAddFilter,
  onOpenAdvanced,
  advancedRulesCount = 0,
}) => {
  const [open, setOpen] = useState(false);
  const availableFilters = definitions.filter(
    (def) => !activeFilterKeys.includes(def.key),
  );

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="group h-8 px-2.5 text-xs font-normal border-dashed border-border/90 hover:border-emerald-600 bg-background hover:bg-emerald-50/50 dark:hover:bg-emerald-500/10 text-muted-foreground hover:text-emerald-700 dark:text-emerald-400 rounded-lg gap-1.5 transition-all duration-200 shrink-0 cursor-pointer"
        >
          <Plus
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-300 ease-out",
              open
                ? "rotate-90 text-emerald-600 dark:text-emerald-400"
                : "group-hover:rotate-45",
            )}
          />
          <span>Add Filter</span>
          <ChevronDown
            className={cn(
              "h-3 w-3 text-muted-foreground/60 transition-transform duration-300 ease-out ml-0.5",
              open && "rotate-180 text-emerald-600 dark:text-emerald-400",
            )}
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-56 p-1 rounded-xl shadow-xl z-50 animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200 ease-out"
      >
        <DropdownMenuLabel className="px-2 py-1 text-xs font-medium text-muted-foreground">
          Filter by
        </DropdownMenuLabel>
        <div className="max-h-72 overflow-y-auto">
          {availableFilters.map((def) => (
            <DropdownMenuItem
              key={def.key}
              onClick={() => onAddFilter(def.key)}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
            >
              <span>{def.label}</span>
              {def.icon && (
                <span className="text-muted-foreground">{def.icon}</span>
              )}
            </DropdownMenuItem>
          ))}
          {availableFilters.length === 0 && (
            <div className="px-2.5 py-1.5 text-xs text-muted-foreground text-center italic">
              All filters added
            </div>
          )}
        </div>

        {onOpenAdvanced && (
          <>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuItem
              onClick={() => {
                setTimeout(() => {
                  onOpenAdvanced();
                }, 50);
              }}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-emerald-700 dark:text-emerald-400 font-medium cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Advanced filters…</span>
              </div>
              {advancedRulesCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                  {advancedRulesCount}
                </span>
              )}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// ----------------------------------------------------------------------
// 4. Advanced filter drawer
// ----------------------------------------------------------------------
export const AdvancedFilterSheet = ({
  open,
  onOpenChange,
  definitions = [],
  rules = [],
  matchType = "all",
  onApplyRules,
}) => {
  const [draft, setDraft] = useState([]);
  const [draftMatch, setDraftMatch] = useState(matchType);

  // Start from the applied rules each time the drawer opens. While it is open,
  // a data refresh must not throw away what the user is typing.
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    if (open && !wasOpen.current && definitions.length > 0) {
      setDraft(rules.length > 0 ? rules : [createRule(definitions[0])]);
      setDraftMatch(matchType || "all");
    }
    wasOpen.current = open;
  }, [open, rules, matchType, definitions]);

  const updateRule = (id, updates) =>
    setDraft((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    );

  const apply = (nextRules, nextMatch) => {
    onApplyRules(nextRules, nextMatch);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 border-l border-border bg-background p-0 sm:w-[440px]"
      >
        <SheetHeader className="shrink-0 border-b border-border px-5 py-3.5">
          <SheetTitle className="text-sm font-semibold">
            Advanced filters
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            Show only the rows that meet your conditions
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {draft.length > 1 && (
            <MatchToggle value={draftMatch} onChange={setDraftMatch} />
          )}
          {draft.map((rule) => {
            const definition = definitions.find((d) => d.key === rule.field);
            if (!definition) return null;
            return (
              <AnimatedChip
                key={rule.id}
                onRemove={() =>
                  setDraft((prev) => prev.filter((r) => r.id !== rule.id))
                }
              >
                {(remove) => (
                  <div className="space-y-2 rounded-lg border border-border bg-card p-3">
                    <div className="flex items-center gap-2">
                      <FieldSelect
                        definitions={definitions}
                        value={rule.field}
                        onChange={(key) => {
                          const next = definitions.find((d) => d.key === key);
                          setDraft((prev) =>
                            prev.map((r) =>
                              r.id === rule.id
                                ? { ...createRule(next), id: rule.id }
                                : r,
                            ),
                          );
                        }}
                      />
                      <button
                        type="button"
                        onClick={remove}
                        aria-label="Remove condition"
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <RuleFields
                      definition={definition}
                      rule={rule}
                      onChange={(updates) => updateRule(rule.id, updates)}
                    />
                  </div>
                )}
              </AnimatedChip>
            );
          })}

          <button
            type="button"
            onClick={() =>
              setDraft((prev) => [...prev, createRule(definitions[0])])
            }
            className="flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add condition
          </button>
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-border px-5 py-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs font-normal text-muted-foreground"
            onClick={() => apply([], "all")}
          >
            Clear all
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 bg-emerald-600 px-4 text-xs text-white hover:bg-emerald-700"
              onClick={() => {
                const byKey = new Map(definitions.map((d) => [d.key, d]));
                apply(
                  draft.filter((r) => isRuleComplete(r, byKey.get(r.field))),
                  draftMatch,
                );
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
