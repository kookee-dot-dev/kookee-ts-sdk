import type { HttpClient } from '../http-client';
import type { PollAnswer, PollResults, PublicPoll } from '../types';

export interface PollsGetParams {
  /** The reader's language. The API picks one language for the whole poll, the closest that is complete. */
  locale?: string;
}

/** A reader's answer to one question of a poll: exactly one of `score` and `choiceIds`. */
export interface PollVoteInput {
  questionId: string;
  /** A number within the question's `scale`; for `emoji`, the place of the emoji, from 1. */
  score?: number;
  /** One option of a `choice` question, or up to its `maxChoices`. */
  choiceIds?: string[];
  /** Up to 2,000 characters. */
  comment?: string;
  /** Required: a poll takes one answer per visitor to each question. */
  visitorId: string;
  /** The reader's language, stored with the answer. */
  locale?: string;
  /** The page the vote was sent from; `http:` or `https:`. */
  pageUrl?: string;
}

export interface PollVoteResult {
  ok: true;
  /** The answer Kookee holds: the reader's first one when this visitor had already answered. */
  answer: PollAnswer;
  /** The results of this question; `null` while readers may not see them. */
  results: PollResults | null;
}

export class PollsModule {
  constructor(private readonly http: HttpClient) {}

  /**
   * A poll in one language, with the results readers may see. A missing poll rejects with
   * `POLL_NOT_FOUND`. Not counted against the monthly API quota.
   */
  async get(id: string, params?: PollsGetParams, signal?: AbortSignal): Promise<PublicPoll> {
    const query: { locale?: string } = {};
    if (params?.locale) query.locale = params.locale;
    return this.http.get<PublicPoll>(`/v1/polls/${encodeURIComponent(id)}`, query, signal);
  }

  /**
   * Sends a reader's answer to one question. A repeat from the same visitor stores nothing and
   * resolves with the first answer, so a retry is safe. A closed poll rejects with `POLL_CLOSED`.
   */
  async vote(id: string, input: PollVoteInput, signal?: AbortSignal): Promise<PollVoteResult> {
    return this.http.post<PollVoteResult>(`/v1/polls/${encodeURIComponent(id)}/votes`, input, signal);
  }
}
