import { HttpClient } from './http-client';
import { AnnouncementModule } from './modules/announcement';
import { BlogModule } from './modules/blog';
import { ChangelogModule } from './modules/changelog';
import { ConfigModule } from './modules/config';
import { EntriesModule } from './modules/entries';
import { FaqModule } from './modules/faq';
import { FeedbackModule } from './modules/feedback';
import { FormsModule } from './modules/forms';
import { HelpModule } from './modules/help';
import { PagesModule } from './modules/pages';
import { PollsModule } from './modules/polls';
import { ProjectModule } from './modules/project';
import { StatusModule } from './modules/status';
import { WidgetModule } from './modules/widget';
import type { KookeeConfig, HealthCheckResponse } from './types';

export class Kookee {
  private readonly http: HttpClient;

  public readonly entries: EntriesModule;

  public readonly announcements: AnnouncementModule;
  public readonly blog: BlogModule;
  public readonly changelog: ChangelogModule;
  public readonly config: ConfigModule;
  public readonly faq: FaqModule;
  public readonly feedback: FeedbackModule;
  public readonly forms: FormsModule;
  public readonly help: HelpModule;
  public readonly pages: PagesModule;
  public readonly polls: PollsModule;
  public readonly project: ProjectModule;
  public readonly status: StatusModule;
  public readonly widget: WidgetModule;

  constructor(config: KookeeConfig) {
    if (!config.apiKey && !config.projectId) {
      throw new Error('Either apiKey or projectId is required');
    }

    this.http = new HttpClient({
      apiKey: config.apiKey,
      projectId: config.projectId,
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
    });

    this.entries = new EntriesModule(this.http, config.getPath);

    this.announcements = new AnnouncementModule(this.entries);
    this.blog = new BlogModule(this.entries);
    this.changelog = new ChangelogModule(this.entries);
    this.config = new ConfigModule(this.http);
    this.faq = new FaqModule(this.entries);
    this.feedback = new FeedbackModule(this.http);
    this.forms = new FormsModule(this.http);
    this.help = new HelpModule(this.http, this.entries);
    this.pages = new PagesModule(this.entries);
    this.polls = new PollsModule(this.http);
    this.project = new ProjectModule(this.http);
    this.status = new StatusModule(this.http);
    this.widget = new WidgetModule(this.http);
  }

  async health(): Promise<HealthCheckResponse> {
    return this.http.get<HealthCheckResponse>('/v1/health');
  }
}
