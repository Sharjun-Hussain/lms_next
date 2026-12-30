/**
 * Filter rules for the shared resource table.
 *
 * A rule is { id, field, operator, value }. A field definition is
 * { key, label, type, options? } where type is text, number, date, select or
 * boolean. The older "multi-select" and "range" chip types map to select and number.
 */

const EMPTY_OPERATORS = [
  { value: "is_empty", label: "is empty", input: "none" },
  { value: "is_not_empty", label: "is not empty", input: "none" },
];

export const OPERATORS = {
  text: [
    { value: "contains", label: "contains", input: "text" },
    { value: "not_contains", label: "does not contain", input: "text" },
    { value: "equals", label: "is", input: "text" },
    { value: "not_equals", label: "is not", input: "text" },
    { value: "starts_with", label: "starts with", input: "text" },
    ...EMPTY_OPERATORS,
  ],
  number: [
    { value: "equals", label: "is", input: "number" },
    { value: "not_equals", label: "is not", input: "number" },
    { value: "greater_than", label: "is more than", input: "number" },
    { value: "less_than", label: "is less than", input: "number" },
    { value: "between", label: "is between", input: "number-range" },
    ...EMPTY_OPERATORS,
  ],
  date: [
    { value: "last_days", label: "in the last", input: "days" },
    { value: "this_month", label: "is this month", input: "none" },
    { value: "on", label: "is on", input: "date" },
    { value: "before", label: "is before", input: "date" },
    { value: "after", label: "is after", input: "date" },
    { value: "between", label: "is between", input: "date-range" },
    ...EMPTY_OPERATORS,
  ],
  select: [
    { value: "any_of", label: "is any of", input: "options" },
    { value: "none_of", label: "is none of", input: "options" },
    ...EMPTY_OPERATORS,
  ],
  boolean: [
    { value: "is_true", label: "is yes", input: "none" },
    { value: "is_false", label: "is no", input: "none" },
  ],
};

export const ruleType = (definition) => {
  const type = definition?.type || (definition?.options ? "select" : "text");
  if (type === "multi-select") return "select";
  if (type === "range") return "number";
  return OPERATORS[type] ? type : "text";
};

export const getOperators = (definition) => OPERATORS[ruleType(definition)];

export const getOperator = (definition, operator) =>
  getOperators(definition).find((o) => o.value === operator);

let ruleCounter = 0;
export const createRule = (definition) => ({
  id: `rule_${Date.now()}_${ruleCounter++}`,
  field: definition.key,
  operator: getOperators(definition)[0].value,
  value: "",
});

const hasText = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

/** Half-filled rules are ignored instead of hiding every row. */
export const isRuleComplete = (rule, definition) => {
  const operator = getOperator(definition, rule?.operator);
  if (!definition || !operator) return false;
  if (operator.input === "none") return true;
  if (operator.input === "options")
    return Array.isArray(rule.value) && rule.value.length > 0;
  if (operator.input.endsWith("-range"))
    return hasText(rule.value?.from) || hasText(rule.value?.to);
  return hasText(rule.value);
};

const isEmptyValue = (value) =>
  Array.isArray(value) ? value.length === 0 : !hasText(value);

const toNumber = (value) => (hasText(value) ? Number(value) : Number.NaN);

const pad = (n) => String(n).padStart(2, "0");
const localDay = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Calendar day (YYYY-MM-DD) in the user's timezone, or null. */
export const toDay = (value) => {
  if (!hasText(value)) return null;
  // A plain date has no time, so it must not be shifted by a timezone.
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : localDay(date);
};

const inRange = (value, range) =>
  (!hasText(range?.from) || value >= range.from) &&
  (!hasText(range?.to) || value <= range.to);

const testNumber = (value, operator, target) => {
  const number = toNumber(value);
  if (operator === "not_equals") return number !== toNumber(target);
  if (Number.isNaN(number)) return false;
  if (operator === "equals") return number === toNumber(target);
  if (operator === "greater_than") return number > toNumber(target);
  if (operator === "less_than") return number < toNumber(target);
  return inRange(number, {
    from: hasText(target?.from) ? Number(target.from) : "",
    to: hasText(target?.to) ? Number(target.to) : "",
  });
};

const testDate = (value, operator, target, now) => {
  const day = toDay(value);
  if (!day) return false;
  if (operator === "on") return day === target;
  if (operator === "before") return day < target;
  if (operator === "after") return day > target;
  if (operator === "between") return inRange(day, target);
  if (operator === "this_month")
    return day.slice(0, 7) === localDay(now).slice(0, 7);
  // "in the last N days" counts today as day one
  const from = new Date(now);
  from.setDate(from.getDate() - (Number(target) - 1));
  return day >= localDay(from) && day <= localDay(now);
};

const testText = (value, operator, target) => {
  const text = String(value ?? "")
    .trim()
    .toLowerCase();
  const query = String(target).trim().toLowerCase();
  if (operator === "contains") return text.includes(query);
  if (operator === "not_contains") return !text.includes(query);
  if (operator === "equals") return text === query;
  if (operator === "not_equals") return text !== query;
  return text.startsWith(query);
};

const testSelect = (value, operator, target) => {
  const values = (Array.isArray(value) ? value : [value]).map(String);
  const matched = target.some((option) => values.includes(String(option)));
  return operator === "any_of" ? matched : !matched;
};

const isTrue = (value) => value === true || value === 1 || value === "1";

export const matchesRule = (value, rule, definition, now = new Date()) => {
  const { operator, value: target } = rule;
  if (operator === "is_empty") return isEmptyValue(value);
  if (operator === "is_not_empty") return !isEmptyValue(value);
  switch (ruleType(definition)) {
    case "number":
      return testNumber(value, operator, target);
    case "date":
      return testDate(value, operator, target, now);
    case "select":
      return testSelect(value, operator, target);
    case "boolean":
      return isTrue(value) === (operator === "is_true");
    default:
      return testText(value, operator, target);
  }
};

/** Builds a (row) => boolean test. getValue(row, key) reads a field from a row. */
export const createRuleMatcher = ({
  rules = [],
  matchType = "all",
  definitions = [],
  getValue,
  now = new Date(),
}) => {
  const byKey = new Map(definitions.map((d) => [d.key, d]));
  const active = rules.filter((r) => isRuleComplete(r, byKey.get(r.field)));
  if (active.length === 0) return () => true;
  const test = (row) => (rule) =>
    matchesRule(getValue(row, rule.field), rule, byKey.get(rule.field), now);
  return matchType === "any"
    ? (row) => active.some(test(row))
    : (row) => active.every(test(row));
};

/** Short text for a chip, or null while the rule is incomplete. */
export const describeRule = (rule, definition) => {
  if (!isRuleComplete(rule, definition)) return null;
  const operator = getOperator(definition, rule.operator);
  const { value } = rule;
  if (operator.input === "none") return operator.label;
  if (operator.input === "days")
    return `${operator.label} ${value} ${Number(value) === 1 ? "day" : "days"}`;
  if (operator.input === "options") {
    const label = (v) =>
      definition.options?.find((o) => String(o.value) === String(v))?.label ??
      v;
    return value.length === 1
      ? `${rule.operator === "none_of" ? "is not" : "is"} ${label(value[0])}`
      : `${operator.label} ${value.length}`;
  }
  if (operator.input.endsWith("-range")) {
    if (!hasText(value.from)) return `up to ${value.to}`;
    if (!hasText(value.to)) return `from ${value.from}`;
    return `${value.from} – ${value.to}`;
  }
  return `${operator.label} ${value}`;
};

// ── Definitions worked out from the table's own columns ────────────────────

const columnKey = (column) =>
  column.id ??
  (column.accessorKey
    ? String(column.accessorKey).replaceAll(".", "_")
    : undefined);

const readColumn = (column, row, index) => {
  try {
    if (column.accessorFn) return column.accessorFn(row, index);
    return String(column.accessorKey)
      .split(".")
      .reduce((value, part) => value?.[part], row);
  } catch {
    return undefined; // an accessor may not expect a half-loaded row
  }
};

const humanize = (text) => {
  const words = String(text)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_.-]+/g, " ")
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const SAMPLE_SIZE = 500;
const MAX_OPTIONS = 12;
const NUMERIC = /^-?\d+(\.\d+)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}.*)?$/;
// Digits in these columns are identifiers, not amounts.
const IDENTIFIER =
  /(phone|mobile|code|sku|barcode|number|reference|account|serial|nic|(^|_)(no|id)$)/i;

const inferDefinition = (key, label, values) => {
  if (values.length === 0) return null;
  if (values.some((v) => typeof v === "object" && !(v instanceof Date)))
    return null;
  if (values.every((v) => typeof v === "boolean"))
    return { key, label, type: "boolean" };
  if (values.every((v) => v instanceof Date || DATE.test(String(v))))
    return { key, label, type: "date" };
  if (!IDENTIFIER.test(key) && values.every((v) => NUMERIC.test(String(v))))
    return { key, label, type: "number" };

  const distinct = [...new Set(values.map(String))];
  const repeats = distinct.length <= Math.max(1, values.length / 2);
  if (
    !IDENTIFIER.test(key) &&
    distinct.length <= MAX_OPTIONS &&
    repeats &&
    distinct.every((v) => v.length <= 40)
  ) {
    return {
      key,
      label,
      type: "select",
      options: distinct
        .sort((a, b) => a.localeCompare(b))
        .map((value) => ({ value, label: humanize(value) })),
    };
  }
  return { key, label, type: "text" };
};

/**
 * Filter definitions for every column that has readable data. A column can opt
 * out with meta.filterable = false, or set meta.label when its header is a component.
 */
export const buildColumnFilters = (columns = [], data = []) => {
  const readers = new Map();
  const definitions = [];
  const sample = data.slice(0, SAMPLE_SIZE);
  for (const column of columns) {
    const key = columnKey(column);
    if (!key || (!column.accessorKey && !column.accessorFn)) continue;
    if (column.meta?.filterable === false || key === "searchText") continue;
    const values = sample
      .map((row, index) => readColumn(column, row, index))
      .filter((value) => !isEmptyValue(value));
    const label =
      column.meta?.label ||
      (typeof column.header === "string" && column.header) ||
      humanize(key);
    const definition = inferDefinition(key, label, values);
    if (!definition) continue;
    definitions.push(definition);
    readers.set(key, (row) => readColumn(column, row, 0));
  }
  return { definitions, getValue: (row, key) => readers.get(key)?.(row) };
};

// ── Sorting ─────────────────────────────────────────────────────────────────

/**
 * Default column sort. The API sends decimals as text ("42600.00"), which the
 * table would otherwise sort alphabetically. Empty cells come first.
 */
export const compareCells = (rowA, rowB, columnId) => {
  const a = rowA.getValue(columnId);
  const b = rowB.getValue(columnId);
  if (isEmptyValue(a) || isEmptyValue(b))
    return Number(!isEmptyValue(a)) - Number(!isEmptyValue(b));
  if (a instanceof Date && b instanceof Date) return a - b;
  const difference = Number(a) - Number(b);
  if (!Number.isNaN(difference)) return difference;
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
};

// ── Column order ────────────────────────────────────────────────────────────

const PINNED_LEFT = ["select", "name"];
const PINNED_RIGHT = ["actions", "action", "confirmation"];
export const isPinnedColumn = (id) =>
  PINNED_LEFT.includes(id) || PINNED_RIGHT.includes(id);

/**
 * Applies a saved order. Pinned columns keep their place, unknown ids are
 * dropped, and columns added since the order was saved follow their neighbour.
 */
export const mergeColumnOrder = (saved = [], ids = []) => {
  const movable = ids.filter((id) => !isPinnedColumn(id));
  const order = saved.filter((id) => movable.includes(id));
  movable.forEach((id, index) => {
    if (order.includes(id)) return;
    const previous = movable[index - 1];
    order.splice(previous ? order.indexOf(previous) + 1 : 0, 0, id);
  });
  return [
    ...PINNED_LEFT.filter((id) => ids.includes(id)),
    ...order,
    ...ids.filter((id) => PINNED_RIGHT.includes(id)),
  ];
};
