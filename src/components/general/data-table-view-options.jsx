import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DropdownMenuTrigger } from "@radix-ui/react-dropdown-menu";
import {
  AlignJustify,
  Check,
  GripVertical,
  Menu,
  RotateCcw,
  SlidersHorizontal,
  StretchHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { isPinnedColumn, mergeColumnOrder } from "@/lib/table-filters";
import { cn } from "@/lib/utils";

const SortableColumn = ({ id, disabled, children }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "flex items-center rounded-md bg-popover",
        isDragging && "relative z-10 shadow-md",
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {!disabled && (
        <span
          {...attributes}
          {...listeners}
          tabIndex={-1}
          title="Drag to reorder"
          className="cursor-grab touch-none px-1.5 py-1 text-muted-foreground/60 transition-colors hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  );
};

export function DataTableViewOptions({
  table,
  customToggles,
  density = "compact",
  onDensityChange,
  onResetView,
  onColumnOrderChange,
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );
  const columnIds = table.getAllLeafColumns().map((column) => column.id);
  const listedColumns = table
    .getAllLeafColumns()
    .filter(
      (column) =>
        typeof column.accessorFn !== "undefined" && column.getCanHide(),
    );

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const moved = arrayMove(
      columnIds,
      columnIds.indexOf(active.id),
      columnIds.indexOf(over.id),
    );
    onColumnOrderChange(mergeColumnOrder(moved, columnIds));
  };

  const densityOptions = [
    {
      id: "compact",
      label: "Compact (Default)",
      desc: "Standard density for everyday catalog work",
      icon: Menu,
    },
    {
      id: "high-density",
      label: "High-Density",
      desc: "Maximum rows per screen (Warehouse / Bulk)",
      icon: AlignJustify,
    },
    {
      id: "comfortable",
      label: "Comfortable",
      desc: "Larger thumbnails and relaxed cell padding",
      icon: StretchHorizontal,
    },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto flex h-8 items-center gap-1.5 px-2.5 text-xs font-normal border-[#c9cccf] dark:border-[#383a40] bg-white dark:bg-[#1a1b1e] hover:bg-[#f7f7f8] dark:hover:bg-[#25272c] text-[#303030] dark:text-[#f3f4f6] rounded-lg shadow-none transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#616161] dark:text-[#9ca3af]" />
          <span className="hidden lg:inline">View Options</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[230px] rounded-xl p-1 shadow-xl border-[#dcdfe3] dark:border-[#2e3035]"
      >
        {/* Row Density Switcher Section */}
        {onDensityChange && (
          <>
            <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-widest text-[#8c9196] dark:text-[#9ca3af] px-2.5 py-1.5 flex items-center justify-between">
              <span>Row Density</span>
              <span className="text-[9px] lowercase font-normal opacity-70">
                {density}
              </span>
            </DropdownMenuLabel>
            <div className="space-y-0.5 px-0.5 mb-1">
              {densityOptions.map((opt) => {
                const Icon = opt.icon;
                const isCurrent = density === opt.id;
                return (
                  <DropdownMenuItem
                    key={opt.id}
                    onClick={() => onDensityChange(opt.id)}
                    className={cn(
                      "flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors",
                      isCurrent
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium"
                        : "text-[#303030] dark:text-[#f3f4f6]",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={cn(
                          "h-3.5 w-3.5",
                          isCurrent
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "opacity-60",
                        )}
                      />
                      <span>{opt.label}</span>
                    </div>
                    {isCurrent && (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </DropdownMenuItem>
                );
              })}
            </div>
            <DropdownMenuSeparator className="my-1" />
          </>
        )}

        <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-widest text-[#8c9196] dark:text-[#9ca3af] px-2.5 py-1.5">
          Columns
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1" />

        {customToggles}
        {customToggles && <DropdownMenuSeparator className="my-1" />}

        <div className="max-h-[240px] overflow-y-auto space-y-0.5 p-0.5">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={listedColumns.map((column) => column.id)}
              strategy={verticalListSortingStrategy}
            >
              {listedColumns.map((column) => (
                <SortableColumn
                  key={column.id}
                  id={column.id}
                  disabled={!onColumnOrderChange || isPinnedColumn(column.id)}
                >
                  <DropdownMenuCheckboxItem
                    className="capitalize cursor-pointer text-xs"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                    onSelect={(e) => e.preventDefault()}
                  >
                    {column.id.replace(/_/g, " ")}
                  </DropdownMenuCheckboxItem>
                </SortableColumn>
              ))}
            </SortableContext>
          </DndContext>
        </div>

        {onResetView && (
          <>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuItem
              onSelect={onResetView}
              className="cursor-pointer gap-2 px-2.5 py-1.5 text-xs text-muted-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset columns</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
