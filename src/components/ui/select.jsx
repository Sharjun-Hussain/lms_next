"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as SelectPrimitive from "@radix-ui/react-select";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, XIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SelectSearchContext = React.createContext({
  searchable: false,
  open: false,
  setOpen: () => {},
  query: "",
  setQuery: () => {},
  selectedValue: undefined,
  selectedLabel: "",
  selectValue: () => {},
  highlightIndex: 0,
  setHighlightIndex: () => {},
  visibleItems: [],
  disabled: false,
  triggerRef: { current: null },
  inputRef: { current: null },
  listboxId: "",
});

function extractText(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(" ");
  if (React.isValidElement(node)) return extractText(node.props?.children);
  return "";
}

function detectSearchableAndItems(children) {
  let foundSearchable = false;
  const items = [];

  const walk = (nodes) => {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return;
      if (child.props?.searchable === true) foundSearchable = true;
      if (child.type === SelectItem) {
        items.push({
          value: String(child.props.value ?? ""),
          label: extractText(child.props.children).trim(),
          searchText: String(child.props.searchText || ""),
          disabled: Boolean(child.props.disabled),
        });
      }
      if (child.props?.children) walk(child.props.children);
    });
  };

  walk(children);
  return { foundSearchable, items };
}

function Select({
  modal = false,
  open: controlledOpen,
  onOpenChange,
  onValueChange,
  searchable: propSearchable = false,
  value,
  defaultValue,
  disabled = false,
  children,
  ...props
}) {
  const id = React.useId();
  const listboxId = React.useId();
  const triggerRef = React.useRef(null);
  const inputRef = React.useRef(null);

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const [query, setQuery] = React.useState("");
  const [highlightIndex, setHighlightIndex] = React.useState(0);

  const isControlledOpen = controlledOpen !== undefined;
  const open = isControlledOpen ? controlledOpen : uncontrolledOpen;
  const currentValue = value !== undefined ? value : uncontrolledValue;

  const { foundSearchable, items } = React.useMemo(
    () => detectSearchableAndItems(children),
    [children],
  );
  const searchable = Boolean(propSearchable || foundSearchable);

  const selectedLabel = React.useMemo(() => {
    const match = items.find((i) => i.value === String(currentValue ?? ""));
    return match?.label || "";
  }, [items, currentValue]);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleItems = React.useMemo(() => {
    if (!searchable || !normalizedQuery) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(normalizedQuery) ||
        i.value.toLowerCase().includes(normalizedQuery) ||
        i.searchText.toLowerCase().includes(normalizedQuery),
    );
  }, [searchable, normalizedQuery, items]);

  const applyOpen = React.useCallback(
    (next) => {
      if (!next) {
        setQuery("");
        setHighlightIndex(0);
      }
      if (!isControlledOpen) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlledOpen, onOpenChange],
  );

  // Close when another dropdown opens
  React.useEffect(() => {
    const onOtherOpen = (e) => {
      if (e.detail !== id) applyOpen(false);
    };
    window.addEventListener("lms:dropdown-open", onOtherOpen);
    return () => window.removeEventListener("lms:dropdown-open", onOtherOpen);
  }, [id, applyOpen]);

  const handleOpenChange = React.useCallback(
    (next) => {
      if (next && disabled) return;
      if (next) {
        window.dispatchEvent(new CustomEvent("lms:dropdown-open", { detail: id }));
      }
      applyOpen(next);
    },
    [id, disabled, applyOpen],
  );

  const handleValueChange = React.useCallback(
    (nextVal) => {
      if (value === undefined) setUncontrolledValue(nextVal);
      setQuery("");
      setHighlightIndex(0);
      if (searchable) applyOpen(false);
      onValueChange?.(nextVal);
    },
    [value, searchable, applyOpen, onValueChange],
  );

  const ctxValue = React.useMemo(
    () => ({
      searchable,
      open,
      setOpen: handleOpenChange,
      query,
      setQuery: (q) => {
        setQuery(q);
        setHighlightIndex(0);
      },
      selectedValue: currentValue,
      selectedLabel,
      selectValue: handleValueChange,
      highlightIndex,
      setHighlightIndex,
      visibleItems,
      disabled,
      triggerRef,
      inputRef,
      listboxId,
    }),
    [
      searchable,
      open,
      handleOpenChange,
      query,
      currentValue,
      selectedLabel,
      handleValueChange,
      highlightIndex,
      visibleItems,
      disabled,
      listboxId,
    ],
  );

  // Searchable mode uses Radix Popover anchored to the inline input trigger.
  if (searchable) {
    return (
      <SelectSearchContext.Provider value={ctxValue}>
        <PopoverPrimitive.Root
          open={open}
          onOpenChange={handleOpenChange}
          modal={false}
        >
          {children}
        </PopoverPrimitive.Root>
      </SelectSearchContext.Provider>
    );
  }

  // Standard mode stays pure Radix Select (100% backward-compatible).
  return (
    <SelectSearchContext.Provider value={ctxValue}>
      <SelectPrimitive.Root
        data-slot="select"
        modal={modal}
        open={open}
        onOpenChange={handleOpenChange}
        onValueChange={handleValueChange}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        {...props}
      >
        {children}
      </SelectPrimitive.Root>
    </SelectSearchContext.Provider>
  );
}

function SelectGroup({ children, ...props }) {
  const ctx = React.useContext(SelectSearchContext);
  if (ctx.searchable) {
    return (
      <div data-slot="select-group" {...props}>
        {children}
      </div>
    );
  }
  return (
    <SelectPrimitive.Group data-slot="select-group" {...props}>
      {children}
    </SelectPrimitive.Group>
  );
}

function SelectValue({ placeholder, ...props }) {
  const ctx = React.useContext(SelectSearchContext);
  if (ctx.searchable) {
    return (
      <span
        data-slot="select-value"
        className={cn(
          "line-clamp-1 flex items-center gap-2 text-left",
          !ctx.selectedLabel && "text-muted-foreground/80",
        )}
      >
        {ctx.selectedLabel || placeholder || ""}
      </span>
    );
  }
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      placeholder={placeholder}
      {...props}
    />
  );
}

function SelectTrigger({ className, size = "default", children, ...props }) {
  const ctx = React.useContext(SelectSearchContext);

  // Focus the inline input cleanly once the popover is open
  React.useEffect(() => {
    if (!ctx.searchable || !ctx.open) return;
    const raf = requestAnimationFrame(() => {
      ctx.inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [ctx.searchable, ctx.open, ctx.inputRef]);

  const triggerClasses = cn(
    "group data-[placeholder]:text-muted-foreground/80 [&_svg:not([class*='text-'])]:text-muted-foreground",
    "flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-muted/25 dark:bg-[#222428] dark:border-[#383a40] text-foreground",
    "px-3.5 py-2 text-[13px] leading-5 whitespace-nowrap shadow-[0_1px_2px_rgba(19,12,46,0.03)] outline-none cursor-pointer",
    "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
    "hover:border-[#6a2ff0]/40 hover:bg-background dark:hover:border-[#a47bff]/45",
    "focus-visible:border-[#6a2ff0] focus-visible:bg-background focus-visible:ring-[3px] focus-visible:ring-[#6a2ff0]/15",
    "data-[state=open]:border-[#6a2ff0] data-[state=open]:bg-background data-[state=open]:ring-[3px] data-[state=open]:ring-[#6a2ff0]/15",
    "dark:focus-visible:border-[#a47bff] dark:focus-visible:ring-[#a47bff]/20 dark:data-[state=open]:border-[#a47bff]",
    "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
    "disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-10 data-[size=sm]:h-9",
    "*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
  );

  if (ctx.searchable) {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!ctx.open) {
          ctx.setOpen(true);
        } else if (ctx.visibleItems.length > 0) {
          ctx.setHighlightIndex((i) => (i + 1) % ctx.visibleItems.length);
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (ctx.visibleItems.length > 0) {
          ctx.setHighlightIndex(
            (i) => (i - 1 + ctx.visibleItems.length) % ctx.visibleItems.length,
          );
        }
      } else if (e.key === "Enter") {
        const picked = ctx.visibleItems[ctx.highlightIndex];
        if (ctx.open && picked && !picked.disabled) {
          e.preventDefault();
          ctx.selectValue(picked.value);
        } else if (!ctx.open) {
          e.preventDefault();
          ctx.setOpen(true);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        ctx.setOpen(false);
      }
    };

    return (
      <PopoverPrimitive.Anchor asChild>
        <div
          ref={ctx.triggerRef}
          role="combobox"
          aria-expanded={ctx.open}
          aria-controls={ctx.listboxId}
          aria-disabled={ctx.disabled || undefined}
          tabIndex={ctx.disabled ? -1 : 0}
          data-slot="select-trigger"
          data-size={size}
          data-state={ctx.open ? "open" : "closed"}
          onClick={() => {
            if (ctx.disabled) return;
            if (!ctx.open) {
              ctx.setOpen(true);
            } else {
              ctx.inputRef.current?.focus();
            }
          }}
          onKeyDown={(e) => {
            if (e.target === ctx.inputRef.current) return;
            if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
              e.preventDefault();
              ctx.setOpen(true);
            }
          }}
          className={cn(
            triggerClasses,
            ctx.disabled && "cursor-not-allowed opacity-50 pointer-events-none",
            ctx.open && "cursor-text",
          )}
          {...props}
        >
          {ctx.open ? (
            <input
              ref={ctx.inputRef}
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={ctx.query}
              onChange={(e) => ctx.setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              onClick={(e) => e.stopPropagation()}
              placeholder={ctx.selectedLabel || "Type to search..."}
              className="min-w-0 flex-1 bg-transparent text-[inherit] leading-[inherit] text-foreground outline-none placeholder:text-muted-foreground"
            />
          ) : (
            <div className="min-w-0 flex-1 truncate">{children}</div>
          )}

          {ctx.open && ctx.query ? (
            <button
              type="button"
              aria-label="Clear search"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                ctx.setQuery("");
                ctx.inputRef.current?.focus();
              }}
              className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <XIcon className="size-3.5" />
            </button>
          ) : (
            <button
              type="button"
              tabIndex={-1}
              aria-label={ctx.open ? "Close dropdown" : "Open dropdown"}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                if (!ctx.disabled) ctx.setOpen(!ctx.open);
              }}
              className="flex shrink-0 items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <ChevronDownIcon
                className={cn(
                  "size-4 opacity-70 transition-transform duration-200 ease-out",
                  ctx.open && "rotate-180",
                )}
              />
            </button>
          )}
        </div>
      </PopoverPrimitive.Anchor>
    );
  }

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={triggerClasses}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-4 opacity-60 transition-transform duration-200 ease-out group-data-[state=open]:rotate-180" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  searchable: _propSearchable,
  searchPlaceholder: _searchPlaceholder,
  emptyText = "No matches found",
  ...props
}) {
  const ctx = React.useContext(SelectSearchContext);

  if (ctx.searchable) {
    const ignoreTriggerEvent = (e) => {
      const target = e.target;
      if (target && ctx.triggerRef.current?.contains(target)) {
        e.preventDefault();
      }
    };

    return (
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          id={ctx.listboxId}
          role="listbox"
          data-slot="select-content"
          align="start"
          sideOffset={6}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={ignoreTriggerEvent}
          onPointerDownOutside={ignoreTriggerEvent}
          onFocusOutside={ignoreTriggerEvent}
          className={cn(
            "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] relative z-[100] max-h-64 min-w-[max(var(--radix-popover-trigger-width),11rem)] overflow-x-hidden overflow-y-auto rounded-xl border border-border p-1 shadow-xl backdrop-blur-sm",
            className,
          )}
          {...props}
        >
          {ctx.visibleItems.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-muted-foreground">
              {emptyText}
            </div>
          ) : (
            children
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    );
  }

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] relative z-[100] max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-xl border border-border shadow-xl backdrop-blur-sm",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1.5 data-[side=left]:-translate-x-1.5 data-[side=right]:translate-x-1.5 data-[side=top]:-translate-y-1.5",
          className,
        )}
        position={position}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1",
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({ className, ...props }) {
  const ctx = React.useContext(SelectSearchContext);
  if (ctx.searchable) {
    return (
      <div
        data-slot="select-label"
        className={cn("text-muted-foreground px-2 py-1.5 text-xs", className)}
        {...props}
      />
    );
  }
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("text-muted-foreground px-2 py-1.5 text-xs", className)}
      {...props}
    />
  );
}

function SelectItem({ className, children, searchText, value, disabled, ...props }) {
  const ctx = React.useContext(SelectSearchContext);

  if (ctx.searchable) {
    const label = extractText(children).toLowerCase();
    const valStr = String(value ?? "");
    const extra = String(searchText || "").toLowerCase();
    const q = ctx.query.trim().toLowerCase();
    const matches =
      !q || label.includes(q) || valStr.toLowerCase().includes(q) || extra.includes(q);
    if (!matches) return null;

    const isSelected = String(ctx.selectedValue ?? "") === valStr;
    const itemIdx = ctx.visibleItems.findIndex((i) => i.value === valStr);
    const isHighlighted = itemIdx >= 0 && itemIdx === ctx.highlightIndex;

    return (
      <button
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={disabled}
        data-slot="select-item"
        onMouseDown={(e) => {
          // Prevent blurring the inline input before onClick commits the choice
          e.preventDefault();
        }}
        onMouseEnter={() => {
          if (itemIdx >= 0) ctx.setHighlightIndex(itemIdx);
        }}
        onClick={() => ctx.selectValue(valStr)}
        className={cn(
          "relative flex w-full cursor-pointer items-center gap-2 rounded-lg py-2 pr-8 pl-2.5 text-left text-[13px] outline-hidden select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50",
          isHighlighted
            ? "bg-[#6a2ff0]/10 text-[#6a2ff0] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]"
            : "hover:bg-[#6a2ff0]/10 hover:text-[#6a2ff0] dark:hover:bg-[#a47bff]/15 dark:hover:text-[#c3a6ff]",
          isSelected && "font-medium",
          className,
        )}
        {...props}
      >
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {isSelected && (
          <span className="absolute right-2 flex size-3.5 items-center justify-center">
            <CheckIcon className="size-4" />
          </span>
        )}
      </button>
    );
  }

  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      value={value}
      disabled={disabled}
      className={cn(
        "focus:bg-[#6a2ff0]/10 focus:text-[#6a2ff0] dark:focus:bg-[#a47bff]/15 dark:focus:text-[#c3a6ff] [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-pointer items-center gap-2 rounded-lg py-2 pr-8 pl-2.5 text-[13px] outline-hidden select-none transition-colors duration-150 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({ className, ...props }) {
  const ctx = React.useContext(SelectSearchContext);
  if (ctx.searchable) {
    return (
      <div
        data-slot="select-separator"
        className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)}
        {...props}
      />
    );
  }
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({ className, ...props }) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton({ className, ...props }) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
