// This file has no imports. apps/kookee-sdk/src/lib/forms/form-logic.ts is a copy of it, byte for
// byte, so the server, the dashboard, the widget and KookeeForm check values with the same code.
// form-logic.sdk-copy.test.ts fails when the two differ.

/** Raise it when a form uses something that an older KookeeForm cannot show. */
export const FORM_SCHEMA_VERSION = 1;

export const FORM_FIELD_TYPES = [
  'shortText',
  'longText',
  'email',
  'phone',
  'url',
  'number',
  'date',
  'singleChoice',
  'multipleChoice',
  'checkbox',
] as const;
export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export const FORM_OPERATORS = [
  'answered',
  'notAnswered',
  'equals',
  'notEquals',
  'contains',
  'notContains',
  'greaterThan',
  'lessThan',
  'includesAny',
  'includesNone',
  'checked',
  'notChecked',
] as const;
export type FormOperator = (typeof FORM_OPERATORS)[number];

export const FORM_ERROR_CODES = [
  'required',
  'tooShort',
  'tooLong',
  'tooSmall',
  'tooLarge',
  'email',
  'url',
  'phone',
  'date',
  'number',
  'option',
  'tooFew',
  'tooMany',
  'invalid',
] as const;
export type FormErrorCode = (typeof FORM_ERROR_CODES)[number];

/** The value limits that `evaluateForm` applies. `FORM_LIMITS` repeats them for the other code. */
export const FORM_VALUE_LIMITS = {
  shortText: 500,
  longText: 10_000,
  email: 320,
  url: 2048,
  answerChars: 50_000,
} as const;

export interface FormRule {
  fieldId: string;
  operator: FormOperator;
  value?: string | number | string[];
}

export interface FormCondition {
  match: 'all' | 'any';
  rules: FormRule[];
}

export interface FormOption {
  id: string;
  label: string;
}

export interface PublicFormField {
  kind: 'field';
  id: string;
  type: FormFieldType;
  label: string;
  description: string | null;
  placeholder: string | null;
  required: boolean;
  display?: 'radio' | 'dropdown';
  options?: FormOption[];
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  minSelected?: number;
  maxSelected?: number;
  showIf: FormCondition | null;
}

export interface PublicFormSection {
  kind: 'section';
  id: string;
  title: string | null;
  description: string | null;
  repeat: { minRows: number; maxRows: number; addLabel: string | null } | null;
  fields: PublicFormField[];
  showIf: FormCondition | null;
}

export type PublicFormItem = PublicFormField | PublicFormSection;

export interface PublicForm {
  version: number;
  id: string;
  status: 'open' | 'closed';
  locale: string;
  title: string;
  description: string | null;
  submitLabel: string | null;
  successMessage: string | null;
  /** Empty for a closed form. */
  items: PublicFormItem[];
}

export type FormFieldValue = string | number | boolean | string[];
export type FormRowValues = Record<string, FormFieldValue>;
/** Keyed by field id. A repeating section holds its rows under the section id. */
export type FormValues = Record<string, FormFieldValue | FormRowValues[]>;

/**
 * `path` is a field id, `<sectionId>.<row>.<fieldId>` for a field in a repeating section (`row` is
 * the row's index in the input), a section id for its row count, or `form` for the whole submission.
 */
export interface FormError {
  path: string;
  code: FormErrorCode;
}

export interface FormEvaluation {
  /** The answered, valid values of the shown fields. Empty rows are left out. */
  values: FormValues;
  /** The ids of hidden items, and `<sectionId>.<row>.<fieldId>` for a hidden field of one row. */
  hidden: Set<string>;
  errors: FormError[];
}

const TEXT_OPERATORS: readonly FormOperator[] = [
  'answered',
  'notAnswered',
  'equals',
  'notEquals',
  'contains',
  'notContains',
];
const NUMBER_OPERATORS: readonly FormOperator[] = [
  'answered',
  'notAnswered',
  'equals',
  'notEquals',
  'greaterThan',
  'lessThan',
];
const DATE_OPERATORS: readonly FormOperator[] = ['answered', 'notAnswered', 'equals', 'greaterThan', 'lessThan'];
const CHOICE_OPERATORS: readonly FormOperator[] = ['answered', 'notAnswered', 'includesAny', 'includesNone'];
const CHECKBOX_OPERATORS: readonly FormOperator[] = ['checked', 'notChecked'];

/** The operators that a rule on a field of this type can use. */
export function formOperatorsFor(type: FormFieldType): readonly FormOperator[] {
  switch (type) {
    case 'shortText':
    case 'longText':
    case 'email':
    case 'phone':
    case 'url':
      return TEXT_OPERATORS;
    case 'number':
      return NUMBER_OPERATORS;
    case 'date':
      return DATE_OPERATORS;
    case 'singleChoice':
    case 'multipleChoice':
      return CHOICE_OPERATORS;
    case 'checkbox':
      return CHECKBOX_OPERATORS;
    default: {
      const unknownType: never = type;
      return unknownType;
    }
  }
}

/** Whether a rule with this operator compares the answer with a value of its own. */
export function formOperatorTakesValue(operator: FormOperator): boolean {
  switch (operator) {
    case 'answered':
    case 'notAnswered':
    case 'checked':
    case 'notChecked':
      return false;
    case 'equals':
    case 'notEquals':
    case 'contains':
    case 'notContains':
    case 'greaterThan':
    case 'lessThan':
    case 'includesAny':
    case 'includesNone':
      return true;
    default: {
      const unknownOperator: never = operator;
      return unknownOperator;
    }
  }
}

export function isChoiceFieldType(type: FormFieldType): type is 'singleChoice' | 'multipleChoice' {
  return type === 'singleChoice' || type === 'multipleChoice';
}

/** The path of one field in one row of a repeating section. */
export function formRowPath(sectionId: string, row: number, fieldId: string): string {
  return `${sectionId}.${row}.${fieldId}`;
}

/**
 * Whether this code can show the form: a version it knows, and only item kinds, field types and
 * operators it knows. A form from a newer server can hold things that this copy would drop.
 */
export function isFormSupported(form: PublicForm): boolean {
  if (typeof form.version !== 'number' || form.version > FORM_SCHEMA_VERSION) return false;
  const fieldSupported = (field: PublicFormField): boolean =>
    field.kind === 'field' &&
    (FORM_FIELD_TYPES as readonly string[]).includes(field.type) &&
    conditionSupported(field.showIf);
  return form.items.every((item) =>
    item.kind === 'section'
      ? conditionSupported(item.showIf) && item.fields.every(fieldSupported)
      : fieldSupported(item),
  );
}

function conditionSupported(condition: FormCondition | null): boolean {
  if (!condition) return true;
  return (
    (condition.match === 'all' || condition.match === 'any') &&
    condition.rules.every((rule) => (FORM_OPERATORS as readonly string[]).includes(rule.operator))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function asFieldValue(value: unknown): FormFieldValue | undefined {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value) && value.every((entry) => typeof entry === 'string')) return value as string[];
  return undefined;
}

function equalsRule(answer: FormFieldValue, expected: FormRule['value']): boolean {
  if (typeof answer === 'number') return expected !== undefined && answer === Number(expected);
  if (typeof answer === 'string')
    return typeof expected === 'string' && normalizeText(answer) === normalizeText(expected);
  return false;
}

function compareRule(answer: FormFieldValue, expected: FormRule['value'], sign: 1 | -1): boolean {
  if (typeof answer === 'number') {
    const limit = Number(expected);
    return expected !== undefined && Number.isFinite(limit) && (answer - limit) * sign > 0;
  }
  if (typeof answer === 'string' && typeof expected === 'string') {
    return sign === 1 ? answer > expected : answer < expected;
  }
  return false;
}

function includesRule(answer: FormFieldValue, expected: FormRule['value']): boolean {
  if (!Array.isArray(expected)) return false;
  const picked = typeof answer === 'string' ? [answer] : Array.isArray(answer) ? answer : [];
  return picked.some((id) => expected.includes(id));
}

function rulePasses(rule: FormRule, answer: FormFieldValue | undefined): boolean {
  switch (rule.operator) {
    case 'answered':
      return answer !== undefined;
    case 'notAnswered':
      return answer === undefined;
    case 'equals':
      return answer !== undefined && equalsRule(answer, rule.value);
    case 'notEquals':
      return answer === undefined || !equalsRule(answer, rule.value);
    case 'contains':
      return (
        typeof answer === 'string' &&
        typeof rule.value === 'string' &&
        normalizeText(answer).includes(normalizeText(rule.value))
      );
    case 'notContains':
      return (
        typeof answer !== 'string' ||
        typeof rule.value !== 'string' ||
        !normalizeText(answer).includes(normalizeText(rule.value))
      );
    case 'greaterThan':
      return answer !== undefined && compareRule(answer, rule.value, 1);
    case 'lessThan':
      return answer !== undefined && compareRule(answer, rule.value, -1);
    case 'includesAny':
      return answer !== undefined && includesRule(answer, rule.value);
    case 'includesNone':
      return answer === undefined || !includesRule(answer, rule.value);
    case 'checked':
      return answer === true;
    case 'notChecked':
      return answer !== true;
    default: {
      const unknownOperator: never = rule.operator;
      return unknownOperator;
    }
  }
}

/** A field of the same row wins, because a rule in a repeating section reads its own row. */
function conditionPasses(condition: FormCondition | null, values: FormValues, row: FormRowValues | null): boolean {
  if (!condition || condition.rules.length === 0) return true;
  const passes = (rule: FormRule) => rulePasses(rule, asFieldValue(row?.[rule.fieldId] ?? values[rule.fieldId]));
  return condition.match === 'any' ? condition.rules.some(passes) : condition.rules.every(passes);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9 ()\-.]{5,30}$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isWebUrl(value: string): boolean {
  if (value.length > FORM_VALUE_LIMITS.url) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

type FieldCheck = { value: FormFieldValue } | { error: FormErrorCode } | null;

function checkText(field: PublicFormField, raw: unknown): FieldCheck {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') return { error: 'invalid' };
  const value = raw.trim();
  if (value === '') return null;
  switch (field.type) {
    case 'shortText':
    case 'longText': {
      const ceiling = field.type === 'shortText' ? FORM_VALUE_LIMITS.shortText : FORM_VALUE_LIMITS.longText;
      const maxLength = Math.min(field.maxLength ?? ceiling, ceiling);
      if (value.length > maxLength) return { error: 'tooLong' };
      if (field.minLength !== undefined && value.length < field.minLength) return { error: 'tooShort' };
      return { value };
    }
    case 'email':
      return value.length <= FORM_VALUE_LIMITS.email && EMAIL_PATTERN.test(value) ? { value } : { error: 'email' };
    case 'url':
      return isWebUrl(value) ? { value } : { error: 'url' };
    case 'phone':
      return PHONE_PATTERN.test(value) && value.replace(/\D/g, '').length >= 5 ? { value } : { error: 'phone' };
    case 'date':
      return isCalendarDate(value) ? { value } : { error: 'date' };
    default:
      return { error: 'invalid' };
  }
}

function checkNumber(field: PublicFormField, raw: unknown): FieldCheck {
  if (raw === undefined || raw === null) return null;
  let value: number;
  if (typeof raw === 'number') {
    value = raw;
  } else if (typeof raw === 'string') {
    if (raw.trim() === '') return null;
    value = Number(raw.trim());
  } else {
    return { error: 'number' };
  }
  if (!Number.isFinite(value)) return { error: 'number' };
  if (field.min !== undefined && value < field.min) return { error: 'tooSmall' };
  if (field.max !== undefined && value > field.max) return { error: 'tooLarge' };
  return { value };
}

function checkChoice(field: PublicFormField, raw: unknown): FieldCheck {
  const optionIds = new Set((field.options ?? []).map((option) => option.id));
  if (field.type === 'singleChoice') {
    if (raw === undefined || raw === null || raw === '') return null;
    return typeof raw === 'string' && optionIds.has(raw) ? { value: raw } : { error: 'option' };
  }
  if (raw === undefined || raw === null) return null;
  if (!Array.isArray(raw)) return { error: 'option' };
  if (raw.length === 0) return null;
  if (raw.length > optionIds.size || !raw.every((id) => typeof id === 'string' && optionIds.has(id))) {
    return { error: 'option' };
  }
  const picked = [...new Set(raw as string[])];
  if (field.minSelected !== undefined && picked.length < field.minSelected) return { error: 'tooFew' };
  if (field.maxSelected !== undefined && picked.length > field.maxSelected) return { error: 'tooMany' };
  return { value: picked };
}

function checkFieldValue(field: PublicFormField, raw: unknown): FieldCheck {
  switch (field.type) {
    case 'shortText':
    case 'longText':
    case 'email':
    case 'phone':
    case 'url':
    case 'date':
      return checkText(field, raw);
    case 'number':
      return checkNumber(field, raw);
    case 'singleChoice':
    case 'multipleChoice':
      return checkChoice(field, raw);
    case 'checkbox':
      if (raw === undefined || raw === null || raw === false) return null;
      return raw === true ? { value: true } : { error: 'invalid' };
    default: {
      const unknownType: never = field.type;
      return unknownType;
    }
  }
}

/** One field: `undefined` when it is not answered, with `required` added when the field needs an answer. */
function checkField(field: PublicFormField, raw: unknown): { value?: FormFieldValue; error?: FormErrorCode } {
  const result = checkFieldValue(field, raw);
  if (result === null) return field.required ? { error: 'required' } : {};
  return result;
}

function textLength(value: FormFieldValue): number {
  return typeof value === 'string' ? value.length : 0;
}

/**
 * Checks the values of one submission against the form. It walks the items in form order, so a
 * condition reads the clean values of earlier items only. Hidden items lose their values, a string
 * is trimmed, and an empty string, an empty list or an unchecked checkbox counts as not answered.
 */
export function evaluateForm(form: PublicForm, values: unknown): FormEvaluation {
  const input = isRecord(values) ? values : {};
  const clean: FormValues = {};
  const hidden = new Set<string>();
  const errors: FormError[] = [];
  let chars = 0;

  const visitField = (field: PublicFormField, raw: unknown, path: string, target: FormRowValues | FormValues) => {
    const result = checkField(field, raw);
    if (result.error) {
      errors.push({ path, code: result.error });
    } else if (result.value !== undefined) {
      target[field.id] = result.value;
      chars += textLength(result.value);
    }
  };

  for (const item of form.items) {
    if (!conditionPasses(item.showIf, clean, null)) {
      hidden.add(item.id);
      if (item.kind === 'section') for (const field of item.fields) hidden.add(field.id);
      continue;
    }
    if (item.kind === 'field') {
      visitField(item, input[item.id], item.id, clean);
      continue;
    }
    if (!item.repeat) {
      for (const field of item.fields) {
        if (conditionPasses(field.showIf, clean, null)) visitField(field, input[field.id], field.id, clean);
        else hidden.add(field.id);
      }
      continue;
    }

    const rawRows = Array.isArray(input[item.id]) ? (input[item.id] as unknown[]) : [];
    const rows: FormRowValues[] = [];
    rawRows.forEach((rawRow, index) => {
      const rowInput = isRecord(rawRow) ? rawRow : {};
      // An empty row gets no errors, but its hidden fields still count, so a form hides them.
      const empty = !item.fields.some((field) => checkFieldValue(field, rowInput[field.id]) !== null);
      const row: FormRowValues = {};
      for (const field of item.fields) {
        const path = formRowPath(item.id, index, field.id);
        if (!conditionPasses(field.showIf, clean, row)) hidden.add(path);
        else if (!empty) visitField(field, rowInput[field.id], path, row);
      }
      if (Object.keys(row).length > 0) rows.push(row);
    });
    if (rows.length < item.repeat.minRows) errors.push({ path: item.id, code: 'tooFew' });
    if (rows.length > item.repeat.maxRows) errors.push({ path: item.id, code: 'tooMany' });
    if (rows.length > 0) clean[item.id] = rows;
  }

  if (chars > FORM_VALUE_LIMITS.answerChars) errors.push({ path: 'form', code: 'tooLarge' });
  return { values: clean, hidden, errors };
}
