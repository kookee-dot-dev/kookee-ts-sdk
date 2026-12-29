import type { HttpClient } from '../http-client';
import type { FormError, FormValues, PublicForm } from '../forms/form-logic';

export interface FormsGetParams {
  /** The visitor's language. The API answers in the closest project locale, else the default one. */
  locale?: string;
  /**
   * Skips the browser's copy of the form. The API lets a browser keep a form for 60 seconds, so
   * a reload after a refused submit asks for `fresh` to get an edit the team just saved.
   */
  fresh?: boolean;
}

export interface FormSubmitInput {
  /** Keyed by field id. A repeating section holds its rows under the section id. */
  values: FormValues;
  /** The visitor's language, stored with the submission. */
  locale: string;
  /** The page the visitor sent the form from. */
  pageUrl?: string;
  /** Milliseconds since the form showed. The API marks a submission under 2,000 as possible spam. */
  elapsedMs: number;
  /** The honeypot: the value of an input that people never see. Leave it out or empty. */
  kookee_hp?: string;
}

/**
 * `ok: true` once the API took the submission. Invalid values store nothing and come back as
 * `ok: false` with the errors by field, the same ones `evaluateForm` finds in the browser.
 */
export type FormSubmitResult = { ok: true } | { ok: false; code: 'FORM_SUBMISSION_INVALID'; errors: FormError[] };

function isInvalidAnswer(status: number, body: unknown): boolean {
  return (
    status === 400 &&
    typeof body === 'object' &&
    body !== null &&
    (body as { ok?: unknown }).ok === false &&
    Array.isArray((body as { errors?: unknown }).errors)
  );
}

export class FormsModule {
  constructor(private readonly http: HttpClient) {}

  /**
   * An open or closed form in one locale. A closed form has its texts and no items. A draft or
   * a missing form rejects with `FORM_NOT_FOUND`. Not counted against the monthly API quota.
   */
  async get(id: string, params?: FormsGetParams, signal?: AbortSignal): Promise<PublicForm> {
    const query: { locale?: string } = {};
    if (params?.locale) query.locale = params.locale;
    return this.http.get<PublicForm>(
      `/v1/forms/${encodeURIComponent(id)}`,
      query,
      signal,
      params?.fresh ? { cache: 'no-store' } : undefined,
    );
  }

  /**
   * Sends a visitor's answers. Invalid values resolve with `ok: false` and the errors; a closed
   * form rejects with `FORM_CLOSED`, and the monthly limit with `FORM_SUBMISSION_LIMIT_REACHED`.
   */
  async submit(id: string, input: FormSubmitInput, signal?: AbortSignal): Promise<FormSubmitResult> {
    return this.http.post<FormSubmitResult>(`/v1/forms/${encodeURIComponent(id)}/submissions`, input, signal, {
      accept: isInvalidAnswer,
    });
  }
}
