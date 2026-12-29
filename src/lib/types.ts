import type { EntryLinks, GetPath } from './seo/types';

export interface KookeeConfig {
  apiKey?: string;
  projectId?: string;
  baseUrl?: string;
  /**
   * Abort a request that takes longer than this many milliseconds, rejecting with a
   * `TimeoutError`. Off by default. Node's `fetch` has no deadline of its own, so a server-side
   * caller waits indefinitely without it. A request given its own `AbortSignal` stops at
   * whichever comes first. `chat` and `chatStream` are never timed out — an answer
   * legitimately takes a while, so pass a signal to stop one.
   */
  timeoutMs?: number;
  /**
   * Maps an entry to its path on your site, as the SEO builders take it. With it, the entry links
   * in the bodies that `entries` and the typed modules return (`contentHtml`, `excerptHtml`,
   * `contentMarkdown`, export `markdown`) arrive resolved: each gets the path of its target, or
   * of the target's default-locale row when `getPath` returns `null` for it, and one with no
   * path becomes plain text (`<span data-entry-id>`). Without it, bodies come as the API sent
   * them. `help.search` results are never resolved.
   */
  getPath?: GetPath;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface LocaleOptions {
  locale?: string;
  fallback?: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  page: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface PublicConfig {
  key: string;
  value: unknown;
}

/** Returned by `GET /v1/project`. */
export interface PublicProject {
  name: string;
  /** The language content reads answer in when they send no `locale`. */
  defaultLocale: string;
  /** The hosted portal's home page, or `null` while the portal is off. */
  portalUrl: string | null;
  /** Whether the project saved its widget settings in the dashboard. */
  widgetConfigured: boolean;
}

export interface HealthCheckResponse {
  status: 'ok';
  /** The project the key or project-id header resolved to. */
  projectId: string;
  timestamp: string;
}

export type ReactionType = 'fire' | 'heart' | 'rocket' | 'eyes' | 'mindblown';

export interface ReactParams {
  reactionType: string;
  action: 'add' | 'remove';
}

export interface ReactResponse {
  reactions: Record<string, number>;
}

export type OrderDirection = 'asc' | 'desc';

// =====================
// Help Chat Types
// =====================

export interface HelpChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Context about the page the widget is embedded in. Collected automatically by
 * `@kookee/react` unless `pageContext` is disabled; every field is optional because
 * collection is best-effort and must never break a chat request.
 */
export interface HelpChatPage {
  url?: string;
  title?: string;
  description?: string;
  structuredData?: string;
  excerpt?: string;
}

export type HelpChatAppContext = Record<string, string | number | boolean>;

/**
 * Who the host site says is chatting. Asserted by the host and never verified, so it labels a
 * conversation in the Kookee dashboard but grants nothing. Stored with the conversation; not
 * sent to the model — pass anything the assistant should know through `appContext` instead.
 */
export interface HelpChatVisitor {
  /** Stable id in the host's own system. */
  id?: string;
  email?: string;
  name?: string;
}

/**
 * A tool the host site registers. The handler is NOT sent to the server — only the name,
 * description, and JSON-schema parameters, so the model knows the tool exists. When the model
 * calls it, the browser runs the handler and posts the result back.
 */
export interface HelpChatToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface HelpChatToolResult {
  id: string;
  content: string;
  /**
   * A copy of the block the visitor saw for this result, for the conversation view in the
   * Kookee dashboard. The SDK sends it as it is; `@kookee/react` writes it.
   */
  block?: Record<string, unknown>;
}

export interface HelpChatParams {
  messages: HelpChatMessage[];
  locale?: string;
  sessionId?: string;
  conversationId?: string;
  page?: HelpChatPage;
  appContext?: HelpChatAppContext;
  visitor?: HelpChatVisitor;
  tools?: HelpChatToolDefinition[];
  /**
   * `block`: the visitor sent this message from a block in the chat (a choice or a form), not by
   * typing it. The dashboard keeps such messages out of the visitor's questions.
   */
  origin?: 'block';
}

/**
 * Resumes a turn that paused for a client tool call. `continuation` is the opaque token from
 * the `client_tool_call` chunk; it is single-use and expires quickly.
 */
export interface HelpChatContinuationParams {
  continuation: string;
  toolResults: HelpChatToolResult[];
}

export interface HelpChatResponse {
  message: string;
  sources: HelpChatSource[];
  /** Present only when the answer stopped early. */
  truncated?: HelpChatTruncationReason;
}

export type HelpArticleVisibility = 'public' | 'chatbot_only';

export interface HelpChatSourceCategory {
  slug: string;
  name: string;
}

export interface HelpChatSource {
  id: string;
  slug: string | null;
  title: string;
  visibility: string | null;
  metadata: Record<string, NonNullable<unknown>> | null;
  category: HelpChatSourceCategory | null;
  /**
   * `true` when the answer was built on this article's text (a search hit or a `get_entry`),
   * `false` when the answer merely linked it out of a listing. Absent from servers older than
   * 1.6.2 — treat a missing value as `true`.
   */
  consulted?: boolean;
  /**
   * The entry's system type: `help_article`, or `faq` for a FAQ item, which has no page of its
   * own. Absent from servers older than 1.21.0.
   */
  type?: string | null;
}

export interface HelpChatToolEntry {
  id: string;
  displayName: string;
}

export interface HelpChatClientToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

/** Why an answer stopped early. Sent after the text, so the widget can word it in its own UI. */
export type HelpChatTruncationReason = 'length' | 'content_filter' | 'tool_rounds';

export type HelpChatStreamChunk =
  | { type: 'conversation_id'; id: string }
  | { type: 'tool_call'; name: string; args: Record<string, unknown> }
  | {
      type: 'client_tool_call';
      continuation: string;
      calls: HelpChatClientToolCall[];
      /** Seconds the paused turn waits for the results. Absent before 1.26.0. */
      expiresIn?: number;
    }
  | {
      type: 'tool_result';
      name: string;
      entryIds?: string[];
      entries?: HelpChatToolEntry[];
    }
  | { type: 'delta'; content: string }
  | { type: 'truncated'; reason: HelpChatTruncationReason }
  | { type: 'sources'; sources: HelpChatSource[] }
  | { type: 'done' }
  | { type: 'error'; message: string };

// =====================
// Widget Types
// =====================

export type WidgetTab = 'home' | 'ask' | 'help' | 'feedback';

/** A link on the widget's Home, opened in a new tab. */
export interface WidgetLink {
  label: string;
  /** Always `http:` or `https:`. */
  url: string;
}

/**
 * A project's stored settings for the chat widget, edited in the Kookee dashboard. Its texts
 * are in one language; a multi-language site sets them per page in code, which wins.
 */
export interface WidgetConfig {
  /** Ordered, never empty. `['ask']` alone is the plain chat. */
  tabs: WidgetTab[];
  title?: string;
  greeting?: string;
  placeholder?: string;
  suggestions?: string[];
  links?: WidgetLink[];
  /** An image uploaded in the dashboard, shown at the top of Home in place of the accent color. */
  homeImageUrl?: string;
  /** Home's banner for active incidents and maintenance. On unless `false`. */
  statusBanner?: boolean;
}

export type WidgetNewsType = 'announcement' | 'changelog' | 'blog';

export interface WidgetNewsItem {
  id: string;
  type: WidgetNewsType;
  slug: string | null;
  title: string;
  excerptText: string | null;
  publishedAt: string | null;
  createdAt: string;
  /** Carries the changelog type and version, and the announcement type. */
  fields: EntryFieldValue[];
}

export interface WidgetArticleItem {
  id: string;
  slug: string | null;
  title: string;
  excerptText: string | null;
}

export interface WidgetContent {
  /** The newest announcement. It is not repeated in `news`. */
  announcement: WidgetNewsItem | null;
  /** Changelog entries, announcements and blog posts, newest first. */
  news: WidgetNewsItem[];
  /** Public help articles, most viewed first. */
  articles: WidgetArticleItem[];
}

/**
 * A message for the team from the widget's Feedback tab. It waits for review in the dashboard
 * and becomes public only if a team member adds it to the board.
 */
export interface WidgetFeedbackInput {
  category: FeedbackPostCategory;
  /** 1 to 5,000 characters. */
  message: string;
  /** For the team to follow up. Not verified. */
  email?: string;
  /** The visitor's name and id as the site knows them. Not verified. */
  name?: string;
  visitorId?: string;
  /** The page the message was sent from; `http:` or `https:`. */
  pageUrl?: string;
}

/** Returned by `POST /v1/widget/feedback`. */
export interface WidgetFeedbackReceipt {
  id: string;
  createdAt: string;
}

/** The project's drawings, in the project's own colours. */
export interface WidgetPoster {
  /** The ground of a poster, `#rrggbb`. */
  color: string;
  /** The text on that ground, `#rrggbb`. */
  text: string;
  /**
   * The 20 numbers of the `feColorMatrix` that recolours Kookee's drawings. The filter needs
   * `color-interpolation-filters="sRGB"`.
   */
  matrix: number[];
}

/** The project's brand, from its settings. */
export interface WidgetBrand {
  /** The main colour, `#rrggbb`. The drawings show only in a widget of this colour. */
  primary: string;
  /** `null` when the project switched the drawings off. */
  poster: WidgetPoster | null;
}

/** Returned by `GET /v1/widget`. */
export interface WidgetBootstrap {
  project: { name: string; logoUrl: string | null };
  /** `null` when the project has not set its colours. Missing from an API older than the field. */
  brand?: WidgetBrand | null;
  /**
   * The project language the content is in: the requested one when the project has it, else
   * the default. Missing from an API older than the field.
   */
  locale?: string;
  /** `null` when the project has not set the widget up. */
  config: WidgetConfig | null;
  /** `null` unless the stored tabs need it or the request asked for it. */
  content: WidgetContent | null;
  /** The project's status page, for the banner on Home. Missing from an API older than the field. */
  status?: WidgetStatus;
  /**
   * The project's active surveys, in the requested language with the default language for each
   * missing text. Empty once the owner's plan has used its monthly responses. Missing from an API
   * older than the field.
   */
  surveys?: PublicSurvey[];
}

/** `scale`: one number from a range the team sets. `emoji`: one of 2 to 5 emoji the team picks, scored by place. `choice`: one of 2 to 6 options. */
export type SurveyType = 'scale' | 'emoji' | 'choice';

/** Who sees a survey and when. The widget applies these rules in the browser. */
export interface SurveyTargeting {
  /** `auto`: shown on matching pages. `manual`: shown only when the site calls `showSurvey(id)`. */
  trigger: 'auto' | 'manual';
  /** Path patterns, `*` for any run of characters. Empty `include` matches every page. */
  include: string[];
  exclude: string[];
  /** `identified`: only visitors the site passes a `visitor.id` for. */
  audience: 'everyone' | 'identified';
  /** Ask again this many days after an answer or a close; `null` asks once. */
  repeatAfterDays: number | null;
}

/** An active survey, as the widget shows it. */
export interface PublicSurvey {
  id: string;
  type: SurveyType;
  question: string;
  /** The question that asks for a comment after the pick; `null` sends the pick alone. */
  followUp: string | null;
  /**
   * The range of a `scale` survey (from 0 or 1 to at most 10) with the labels under its two ends,
   * and 1 to the emoji count with no labels for `emoji`; `null` for a `choice` survey. A label may be `null`.
   */
  scale: { min: number; max: number; minLabel: string | null; maxLabel: string | null } | null;
  /** The 2 to 5 emoji of an `emoji` survey, from the worst to the best; a pick sends its place, from 1. `null` for the other types. */
  emojis: string[] | null;
  /** The options of a `choice` survey; `null` for the other types. */
  choices: { id: string; label: string }[] | null;
  /**
   * How many options one visitor may pick, from 1 to 6; 6 is any number, as a survey has 6 options
   * at most. Always 1 for the other types.
   */
  maxChoices: number;
  targeting: SurveyTargeting;
}

/** A visitor's answer to a survey: exactly one of `score`, `choiceIds` and `choiceId`. */
export interface SurveyResponseInput {
  /** A number within the survey's `scale`. */
  score?: number;
  /** One option, or up to the survey's `maxChoices`. */
  choiceIds?: string[];
  /** One option. The same as `choiceIds` with one id. */
  choiceId?: string;
  /** Up to 2,000 characters. */
  comment?: string;
  /** Required: one response per visitor counts within the survey's repeat window. */
  visitorId: string;
  /** For the team to follow up. Not verified. */
  name?: string;
  email?: string;
  /** The page the answer was sent from; `http:` or `https:`. */
  pageUrl?: string;
  /** The visitor's language; the server matches it to the project's languages. */
  locale: string;
}

/** Who sees the results of a poll: readers after they vote, readers once it closed, or the team only. */
export type PollResultsVisibility = 'afterVote' | 'afterClose' | 'team';

/** The results of one question of a poll. */
export interface PollResults {
  /** The people who answered. With several answers per person, the votes of the options add up to more. */
  votes: number;
  /** The average of a `scale` question, to one decimal; `null` for the other types. */
  mean: number | null;
  /**
   * One item per option, in the team's order. `key` is the id of a choice, or the place of an emoji
   * from `'1'`. Empty for a `scale` question.
   */
  options: { key: string; votes: number }[];
}

/** One question of a poll. A pick of `scale` and `emoji` is a `score`, and a pick of `choice` a list of ids. */
export interface PublicPollQuestion extends Omit<PublicSurvey, 'targeting'> {
  /** `null` while readers may not see them. Show them only to a reader who answered, or once the poll closed. */
  results: PollResults | null;
}

/** A poll of 1 to 5 questions, in one language. */
export interface PublicPoll {
  id: string;
  /** `full`: the poll is open, but the plan's monthly responses are used up, so it takes no new voters. */
  status: 'open' | 'full' | 'closed';
  /** When the poll closes or closed; `null` while it has no closing date. */
  closesAt: string | null;
  resultsVisibility: PollResultsVisibility;
  /** The project language the texts are in. */
  locale: string;
  /** In the order the team set. */
  questions: PublicPollQuestion[];
}

/** An answer to one question of a poll. */
export type PollAnswer = { score: number } | { choiceIds: string[] };

/** An active incident or a maintenance in progress, as the widget's Home banner shows it. */
export interface WidgetStatusIncident {
  id: string;
  title: string;
  impact: IncidentImpact;
  kind: IncidentKind;
  status: IncidentStatus;
  /** The incident on the project's hosted status page; `null` while that page is not public. */
  url: string | null;
}

export interface WidgetStatus {
  indicator: StatusIndicator;
  /** Active incidents, then maintenance in progress. Empty when all is well. */
  incidents: WidgetStatusIncident[];
}

// =====================
// Status Types
// =====================

/** The state of the whole status page, for its banner. */
export type StatusIndicator = 'operational' | 'minor' | 'major' | 'maintenance';

/** A component's status as visitors see it: `under_maintenance` while a maintenance on it is in progress. */
export type ComponentStatus =
  'operational' | 'degraded_performance' | 'partial_outage' | 'major_outage' | 'under_maintenance';

export type IncidentKind = 'incident' | 'maintenance';

/**
 * An incident goes `investigating`, `identified`, `monitoring`, `resolved`; a maintenance goes
 * `scheduled`, `in_progress`, `completed`.
 */
export type IncidentStatus =
  'investigating' | 'identified' | 'monitoring' | 'resolved' | 'scheduled' | 'in_progress' | 'completed';

export type IncidentImpact = 'none' | 'minor' | 'major' | 'critical';

/** A day, of the last 90, on which a component was not operational all day. */
export interface StatusUptimeDay {
  /** `YYYY-MM-DD`, UTC. */
  date: string;
  /** The worst status of the day. */
  status: Exclude<ComponentStatus, 'under_maintenance'>;
  /** Time in major outage that day. */
  downtimeSeconds: number;
}

export interface StatusComponent {
  id: string;
  name: string;
  description: string | null;
  status: ComponentStatus;
  showUptime: boolean;
  createdAt: string;
  /** The share of the last 90 days not in major outage, from 0 to 1; `null` when hidden or too new. */
  uptime: number | null;
  /** The days that were not operational all day; empty when uptime is hidden. */
  days: StatusUptimeDay[];
}

/** One update on an incident's timeline. */
export interface IncidentUpdate {
  id: string;
  status: IncidentStatus;
  /** Markdown, as written. */
  body: string;
  /** `body` rendered to HTML. */
  bodyHtml: string;
  createdAt: string;
}

export interface StatusIncident {
  id: string;
  kind: IncidentKind;
  title: string;
  impact: IncidentImpact;
  status: IncidentStatus;
  publishedAt: string | null;
  /** The maintenance window; `null` for an incident. */
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  resolvedAt: string | null;
  /** The components it affects, in the page's order. */
  components: Array<{ id: string; name: string }>;
  /** The newest update of an open incident; `null` on resolved ones. */
  latestUpdate: IncidentUpdate | null;
}

/** Returned by `GET /v1/status`. */
export interface StatusPage {
  projectSlug: string;
  indicator: StatusIndicator;
  /** In the page's order. */
  components: StatusComponent[];
  /** Open incidents, newest first. */
  activeIncidents: StatusIncident[];
  maintenanceInProgress: StatusIncident[];
  /** Soonest first. */
  upcomingMaintenance: StatusIncident[];
  /** Closed in the last 90 days, newest first, at most 50. */
  resolvedIncidents: StatusIncident[];
  generatedAt: string;
}

/** Returned by `GET /v1/status/incidents/:id`. */
export interface StatusIncidentDetail extends Omit<StatusIncident, 'latestUpdate'> {
  /** The whole timeline, newest first. */
  updates: IncidentUpdate[];
}

// =====================
// Feedback Types
// =====================

export type FeedbackColumnType = 'open' | 'closed';

export interface FeedbackKanbanColumn {
  id: string;
  name: string;
  color: string | null;
  position: number;
  type: FeedbackColumnType;
  isVisible: boolean;
}

export type FeedbackPostCategory = 'feature' | 'improvement' | 'bug' | 'other';

export type FeedbackSortOption = 'newest' | 'top' | 'trending';

export interface FeedbackAuthor {
  id: string;
  name: string | null;
  image: string | null;
  isTeamMember?: boolean;
}

export interface FeedbackAssignee {
  id: string;
  name: string | null;
  image: string | null;
}

export interface FeedbackCommentAttachment {
  id: string;
  fileId: string;
  file: EntryCommentAttachmentFile;
  createdAt: string;
}

export interface FeedbackComment {
  id: string;
  content: JSONContent;
  contentHtml: string;
  attachments: FeedbackCommentAttachment[];
  createdAt: string;
  updatedAt: string;
  isOfficial: boolean;
  author: FeedbackAuthor;
}

export interface FeedbackPostListItem {
  id: string;
  title: string;
  contentText: string | null;
  columnId: string | null;
  columnName: string | null;
  columnColor: string | null;
  columnType: FeedbackColumnType | null;
  kanbanPosition: number;
  category: FeedbackPostCategory;
  voteCount: number;
  commentCount: number;
  createdAt: string;
  author: FeedbackAuthor;
  assignee: FeedbackAssignee | null;
}

export interface FeedbackPost extends FeedbackPostListItem {
  contentHtml: string | null;
}

export type FeedbackVoteAction = 'upvote' | 'downvote';

/** A vote from a public page, with no sign-in. */
export interface FeedbackVoteInput {
  /**
   * Who votes: one vote per post for each id. Not verified, and anyone who knows it can read and
   * remove that visitor's votes, so a site that passes its own id should pass an opaque one.
   */
  visitorId: string;
  /** `upvote` casts the vote, `downvote` withdraws it. Repeating either changes nothing. */
  action: FeedbackVoteAction;
}

/** Returned by `POST /v1/feedback/:id/vote`. */
export interface FeedbackVoteResult {
  voteCount: number;
  voted: boolean;
}

/** Returned by `GET /v1/feedback/votes`: the visitor's newest 1,000 votes. */
export interface FeedbackVisitorVotes {
  postIds: string[];
}

export interface FeedbackTopContributor {
  id: string;
  name: string | null;
  image: string | null;
  totalVotes: number;
}

// =====================
// Unified Entry Types
// =====================

export type EntryType = 'blog' | 'page' | 'help_article' | 'changelog' | 'announcement' | 'faq';

export type EntryStatus = 'draft' | 'published' | 'archived';

export type ChangelogType = 'feature' | 'fix' | 'improvement' | 'breaking' | 'security' | 'deprecated' | 'other';

export type AnnouncementType = 'info' | 'warning' | 'critical' | 'promotion' | 'maintenance' | 'newFeature';

/**
 * Author shape returned on public entry responses.
 *
 * NOTE: `name` and `image` can be `null` on the server side. `isTeamMember`
 * is only populated on comment responses (where the server can tell whether
 * the commenter is a project member) — it is not set on entry author fields.
 */
export interface EntryAuthor {
  id: string;
  name: string | null;
  image: string | null;
  isTeamMember?: boolean;
}

export interface EntryTag {
  id: string;
  name: string;
  slug: string;
  color: string | null;
}

export interface EntryTagWithCount extends EntryTag {
  count: number;
}

export interface EntryCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  /** The emoji the team picked. */
  icon: string | null;
  /**
   * The name of the Kookee drawing that stands for the emoji, such as `rocket` for 🚀: the file is
   * `https://kookee.dev/art/v1/icons/<name>-160.webp`. `null` when no drawing matches the emoji.
   * Missing from an API older than the field.
   */
  illustration?: string | null;
  articleCount: number;
  locale: string;
  /** Shared by the category's translations in other locales. */
  translationGroupId: string;
}

/**
 * JSON-serializable value. Mirrors what can survive `JSON.stringify` /
 * `JSON.parse` round-trips and — importantly — satisfies framework type
 * constraints (e.g. TanStack Router's loader return type) that reject the
 * looser `unknown`. Tiptap attrs are always JSON, so this is the correct
 * runtime shape.
 */
export type JSONValue = string | number | boolean | null | JSONValue[] | { [key: string]: JSONValue };

export interface JSONContentMark {
  type: string;
  attrs?: Record<string, JSONValue>;
}

export interface JSONContentNode {
  type: string;
  attrs?: Record<string, JSONValue>;
  content?: JSONContentNode[];
  marks?: JSONContentMark[];
  text?: string;
}

export interface JSONContent {
  type: 'doc';
  content?: JSONContentNode[];
}

export interface EntryCommentAttachmentFile {
  id: string;
  path: string;
  originalName: string;
  mimeType: string;
  size: number;
  public: boolean;
}

export interface EntryCommentAttachment {
  id: string;
  fileId: string;
  file: EntryCommentAttachmentFile;
  createdAt: string;
}

export interface EntryComment {
  id: string;
  content: JSONContent;
  contentHtml: string;
  isOfficial: boolean;
  attachments: EntryCommentAttachment[];
  createdAt: string;
  updatedAt: string;
  author: EntryAuthor;
}

// =====================
// Entry variants
// =====================
//
// IMPORTANT: Public entry responses come in two flavours — list responses
// (from e.g. `GET /v1/entries`, `GET /v1/help/search`) and detail responses
// (from e.g. `GET /v1/entries/:slug`, `GET /v1/entries/by-id/:id`).
//
// The *only* difference is `contentHtml`: the server NEVER returns
// `contentHtml` on list responses — only on detail responses, and on the
// lists of FAQ items (`FaqItem`), whose answers a FAQ shows. Reading
// `entry.contentHtml` on a list item was the root cause of several crashes
// in SDK <= 0.0.36, where the single `BaseEntry` shape lied about this.
//
// Both list and detail responses include `categoryId` AND a resolved
// nested `category` object (since SDK 0.0.38) so consumers don't need
// to join categories client-side. When an entry has no category assigned
// `category` is `null`.

/**
 * Resolved category attached to a public entry response.
 *
 * This is the server's `EntryCategory` row projected down to the fields
 * that are safe/useful to expose publicly.
 */
export interface EntryCategoryRef {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  description: string | null;
}

/**
 * Fields that appear on BOTH list and detail entry responses.
 */
export interface BaseEntry {
  id: string;
  type: string;
  slug: string | null;
  title: string;
  excerptHtml: string | null;
  excerptText: string | null;
  publishedAt: string | null;
  locale: string;
  translationGroupId: string;
  categoryId: string | null;
  category: EntryCategoryRef | null;
  coverImageUrl: string | null;
  position: number;
  views: number;
  metaTitle: string | null;
  metaDescription: string | null;
  /** `chatbot_only` comes back only with `includeChatbotOnly: true`; such an entry has no page on your site. */
  visibility: HelpArticleVisibility;
  metadata: Record<string, NonNullable<unknown>> | null;
  reactions: Record<string, number>;
  createdAt: string;
  updatedAt: string;
  author: EntryAuthor;
  tags: EntryTag[];
  fields: EntryFieldValue[];
  /** The targets of the entry links in `excerptHtml`. Missing from an API older than the field. */
  links?: EntryLinks;
}

/**
 * Fields added on entry DETAIL responses only.
 *
 * `contentHtml` is NOT returned on list endpoints, except for FAQ items.
 */
export interface EntryDetailFields {
  contentHtml: string;
  /**
   * The same body as Markdown, present only when the request passed `markdown: true`. `null`
   * when the entry has no body. Cheaper for a model to read than HTML.
   */
  contentMarkdown?: string | null;
  /**
   * The targets of the entry links in `contentHtml`, `excerptHtml` and `contentMarkdown`.
   * Missing from an API older than the field.
   */
  links?: EntryLinks;
}

/**
 * A data-driven field value attached to an entry. System fields (e.g. the
 * changelog type badge) carry stable `optionKeys` so consumers can key
 * behavior off them even after labels are edited.
 */
export interface EntryFieldValue {
  fieldId: string;
  slug: string;
  name: string;
  fieldType: 'text' | 'number' | 'date' | 'checkbox' | 'url' | 'email' | 'phone' | 'select' | 'multiSelect';
  value: string | number | boolean | string[];
  displayValue: string;
  color: string | null;
  optionKeys: string[];
}

// ---- Generic ----

export interface GenericEntryListItem extends BaseEntry {}

export interface GenericEntryDetail extends BaseEntry, EntryDetailFields {}

// ---- Blog ----

export interface BlogEntryListItem extends BaseEntry {
  type: 'blog';
}

export interface BlogEntryDetail extends BaseEntry, EntryDetailFields {
  type: 'blog';
}

// ---- Page ----

export interface PageEntryListItem extends BaseEntry {
  type: 'page';
}

export interface PageEntryDetail extends BaseEntry, EntryDetailFields {
  type: 'page';
}

// ---- Help article ----

export interface HelpArticleListItem extends BaseEntry {
  type: 'help_article';
}

export interface HelpArticleDetail extends BaseEntry, EntryDetailFields {
  type: 'help_article';
}

// ---- Changelog ----

export interface ChangelogEntryListItem extends BaseEntry {
  type: 'changelog';
}

export interface ChangelogEntryDetail extends BaseEntry, EntryDetailFields {
  type: 'changelog';
}

// ---- Announcement ----

export interface AnnouncementListItem extends BaseEntry {
  type: 'announcement';
}

export interface AnnouncementDetail extends BaseEntry, EntryDetailFields {
  type: 'announcement';
}

// ---- FAQ ----

/**
 * A FAQ item from `faq.list()`. The question is `title` and the answer is the body. Unlike other
 * list responses, a FAQ list carries the body: `contentHtml`, `contentText` and its `links`. A
 * FAQ item has no page of its own, so its `slug` is `null`.
 */
export interface FaqItem extends BaseEntry, EntryDetailFields {
  type: 'faq';
  /** The answer as plain text, which `getFaqJsonLd` puts in the FAQPage markup. */
  contentText: string | null;
}

/** A FAQ item from `faq.getById()`. A detail response carries no `contentText`. */
export interface FaqItemDetail extends BaseEntry, EntryDetailFields {
  type: 'faq';
}

// ---- Unions ----

export type TypedEntryListItem =
  BlogEntryListItem | PageEntryListItem | HelpArticleListItem | ChangelogEntryListItem | AnnouncementListItem | FaqItem;

export type TypedEntryDetail =
  BlogEntryDetail | PageEntryDetail | HelpArticleDetail | ChangelogEntryDetail | AnnouncementDetail | FaqItemDetail;

export type AnyEntryListItem = TypedEntryListItem | GenericEntryListItem;
export type AnyEntryDetail = TypedEntryDetail | GenericEntryDetail;

/**
 * Help search result — returned by `GET /v1/help/search`.
 *
 * Extends `HelpArticleListItem` with `matchedChunk` — a plain-text snippet
 * from the article that best matched the search query (via embedding similarity) — and
 * `score`, that match's cosine similarity.
 *
 * Both are `null` when the server fell back to text search, which orders hits by publication
 * date rather than relevance. A caller that ranks or thresholds results has to check.
 */
export interface HelpSearchResult extends HelpArticleListItem {
  matchedChunk: string | null;
  score: number | null;
}

/**
 * Translation summary returned by the translations endpoints.
 *
 * The server returns a narrow { id, slug, locale, title, category } shape keyed by
 * locale — NOT a full entry. Consumers that need the full body should
 * fetch each translation individually via getBySlug / getById.
 */
export interface EntryTranslationSummary {
  id: string;
  slug: string | null;
  locale: string;
  title: string;
  /** The translation's own category; `undefined` from an API that predates it. */
  category?: { slug: string } | null;
}

export type EntryTranslationsMap = Record<string, EntryTranslationSummary>;
