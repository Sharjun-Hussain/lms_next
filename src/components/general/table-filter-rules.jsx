"use client";

import { Bookmark, Check, ChevronDown, Search, Trash2, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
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
import { describeRule, getOperator, getOperators } from "@/lib/table-filters";
import { cn } from "@/lib/utils";

const selectClass =
  "h-8 w-full appearance-none truncate rounded-md border border-input bg-background px-2 pr-6 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer";

const NativeSelect = ({ className, ...props }) => (
  <div className={cn("relative", className)}>
    <select className={selectClass} {...props} />
    <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground opacity-60" />
  </div>
);

/** Opens and closes its content with a smooth height change. */
export const Reveal = ({ open, children }) => (
  <div
    className={cn(
      "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
    )}
    inert={!open}
  >
    <div className="min-h-0 overflow-hidden">{children}</div>
  </div>
);

/** Plays a short exit animation before the chip is really removed. */
export const AnimatedChip = ({ onRemove, children }) => {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const remove = () => {
    if (leaving) return;
    setLeaving(true);
    timer.current = setTimeout(onRemove, 140);
  };

  return (
    <div
      className={cn(
        "duration-150 ease-out motion-reduce:animate-none",
        leaving
          ? "pointer-events-none animate-out fade-out-0 zoom-out-95 fill-mode-forwards"
          : "animate-in fade-in-0 zoom-in-95 slide-in-from-left-1",
      )}
    >
      {children(remove)}
    </div>
  );
};

const OptionChecklist = ({ options = [], value, onChange, label }) => {
  const [query, setQuery] = useState("");
  const selected = Array.isArray(value) ? value.map(String) : [];
  const visible = options.filter((o) =>
    String(o.label).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const toggle = (option) => {
    const key = String(option);
    onChange(
      selected.includes(key)
        ? selected.filter((v) => v !== key)
        : [...selected, key],
    );
  };

  return (
    <div className="space-y-1.5">
      {options.length > 6 && (
        <div className="relative">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label={`Search ${label}`}
            placeholder={`Search ${label.toLowerCase()}...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 pl-7 text-xs"
          />
        </div>
      )}
      <div className="max-h-44 space-y-0.5 overflow-y-auto">
        {visible.map((option) => (
          // biome-ignore lint/a11y/noLabelWithoutControl: wraps the Radix Checkbox primitive (renders a button, not an input)
          <label
            key={option.value}
            className="flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-muted"
          >
            <Checkbox
              checked={selected.includes(String(option.value))}
              onCheckedChange={() => toggle(option.value)}
            />
            <span className="flex-1 truncate">{option.label}</span>
          </label>
        ))}
        {visible.length === 0 && (
          <p className="py-2 text-center text-xs text-muted-foreground">
            No options found
          </p>
        )}
      </div>
    </div>
  );
};

const RuleValue = ({ definition, rule, onChange }) => {
  const input = getOperator(definition, rule.operator)?.input;
  const { label } = definition;
  if (!input || input === "none") return null;

  if (input === "options")
    return (
      <OptionChecklist
        options={definition.options}
        value={rule.value}
        onChange={onChange}
        label={label}
      />
    );

  if (input.endsWith("-range")) {
    const range = rule.value || {};
    const type = input === "date-range" ? "date" : "number";
    return (
      <div className="grid grid-cols-2 gap-2">
        {["from", "to"].map((side) => (
          <Input
            key={side}
            type={type}
            aria-label={`${label} ${side}`}
            placeholder={side === "from" ? "From" : "To"}
            value={range[side] ?? ""}
            onChange={(e) => onChange({ ...range, [side]: e.target.value })}
            className="h-8 px-2 text-xs"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        type={input === "days" ? "number" : input}
        min={input === "days" ? 1 : undefined}
        aria-label={`${label} value`}
        placeholder={input === "days" ? "7" : "Type a value..."}
        value={rule.value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 text-xs"
      />
      {input === "days" && (
        <span className="text-xs text-muted-foreground">days</span>
      )}
    </div>
  );
};

/** Operator and value controls for one rule. Shared by the chip and the drawer. */
export const RuleFields = ({ definition, rule, onChange }) => (
  <div className="space-y-2">
    <NativeSelect
      aria-label={`${definition.label} condition`}
      value={rule.operator}
      onChange={(e) => {
        const operator = e.target.value;
        // Keep what was typed when the new condition takes the same kind of value
        const sameInput =
          getOperator(definition, operator)?.input ===
          getOperator(definition, rule.operator)?.input;
        onChange({ operator, ...(sameInput ? {} : { value: "" }) });
      }}
    >
      {getOperators(definition).map((operator) => (
        <option key={operator.value} value={operator.value}>
          {operator.label}
        </option>
      ))}
    </NativeSelect>
    <RuleValue
      definition={definition}
      rule={rule}
      onChange={(value) => onChange({ value })}
    />
  </div>
);

export const FieldSelect = ({ definitions, value, onChange }) => (
  <NativeSelect
    aria-label="Field"
    className="flex-1"
    value={value}
    onChange={(e) => onChange(e.target.value)}
  >
    {definitions.map((definition) => (
      <option key={definition.key} value={definition.key}>
        {definition.label}
      </option>
    ))}
  </NativeSelect>
);

export const RuleChip = ({
  definition,
  rule,
  onChange,
  onRemove,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const summary = describeRule(rule, definition);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div
        className={cn(
          "inline-flex items-center overflow-hidden rounded-md border text-xs transition-colors duration-200",
          summary
            ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-emerald-950/30"
            : "border-dashed border-border bg-background hover:bg-muted/40",
        )}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex max-w-72 cursor-pointer items-center gap-1.5 px-2 py-0.5"
          >
            <span className="shrink-0 text-muted-foreground">
              {definition.label}
            </span>
            <span
              className={cn(
                "truncate",
                summary
                  ? "font-medium text-emerald-700 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              {summary || "choose…"}
            </span>
            <ChevronDown
              className={cn(
                "h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-200",
                open && "rotate-180",
              )}
            />
          </button>
        </PopoverTrigger>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${definition.label} filter`}
          className="cursor-pointer self-stretch border-l border-border/60 px-1 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-64 rounded-xl p-3"
      >
        <p className="mb-2 text-xs font-medium">{definition.label}</p>
        <RuleFields definition={definition} rule={rule} onChange={onChange} />
      </PopoverContent>
    </Popover>
  );
};

export const MatchToggle = ({ value, onChange }) => (
  <fieldset
    aria-label="How filters combine"
    className="inline-flex rounded-md border border-border/80 bg-muted p-0.5"
  >
    {[
      ["all", "Match all"],
      ["any", "Match any"],
    ].map(([id, label]) => (
      <button
        key={id}
        type="button"
        aria-pressed={value === id}
        onClick={() => onChange(id)}
        className={cn(
          "cursor-pointer select-none rounded px-2 py-0.5 text-[11px] transition-colors duration-200",
          value === id
            ? "bg-card font-medium text-emerald-700 shadow-xs dark:text-emerald-400"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {label}
      </button>
    ))}
  </fieldset>
);

const readViews = (storageKey) => {
  try {
    const views = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(views) ? views : [];
  } catch {
    return [];
  }
};

/** Named filter sets, kept in this browser. */
export const SavedViews = ({ storageKey, current, canSave, onApply }) => {
  const [views, setViews] = useState([]);
  const [name, setName] = useState("");

  const store = (next) => {
    setViews(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Storage is full or blocked: the view still works until the page closes
    }
  };

  const save = () => {
    const label = name.trim();
    if (!label) return;
    store([
      ...views.filter((v) => v.name.toLowerCase() !== label.toLowerCase()),
      { id: `view_${Date.now()}`, name: label, ...current },
    ]);
    setName("");
  };

  const currentKey = JSON.stringify(current);
  const isCurrent = ({ rules, matchType, filters }) =>
    JSON.stringify({ rules, matchType, filters }) === currentKey;

  return (
    <DropdownMenu
      onOpenChange={(open) => open && setViews(readViews(storageKey))}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-normal text-muted-foreground hover:text-foreground"
        >
          <Bookmark className="h-3.5 w-3.5" />
          Views
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-xl p-1">
        <DropdownMenuLabel className="px-2 py-1 text-xs font-medium">
          Saved views
        </DropdownMenuLabel>
        {views.map((view) => (
          <div key={view.id} className="flex items-center">
            <DropdownMenuItem
              onSelect={() => onApply(view)}
              className="min-w-0 flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-xs"
            >
              <span className="flex-1 truncate">{view.name}</span>
              {isCurrent(view) && (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              )}
            </DropdownMenuItem>
            <DropdownMenuItem
              aria-label={`Delete view ${view.name}`}
              onSelect={(e) => {
                e.preventDefault();
                store(views.filter((v) => v.id !== view.id));
              }}
              className="cursor-pointer rounded-lg p-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </DropdownMenuItem>
          </div>
        ))}
        {views.length === 0 && (
          <p className="px-2 pb-1.5 text-xs text-muted-foreground">
            {canSave
              ? "Name the current filters to reuse them."
              : "Add a filter first, then save it here."}
          </p>
        )}
        {canSave && (
          <>
            <DropdownMenuSeparator />
            <form
              className="flex gap-1.5 p-1"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <Input
                aria-label="View name"
                placeholder="View name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                // The menu would otherwise treat typing as item search
                onKeyDown={(e) => e.key !== "Escape" && e.stopPropagation()}
                className="h-8 text-xs"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!name.trim()}
                className="h-8 bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-700"
              >
                Save
              </Button>
            </form>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
