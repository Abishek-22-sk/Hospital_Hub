import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { environment } from '../../../environments/environment';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-feature-page',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule],
  template: `
    <h1>{{ title }}</h1><p class="sub">{{ description }}</p>
    <mat-card class="panel">
      @if (error()) {
        <p>{{ error() }}</p><button mat-button (click)="load()">Retry</button>
      } @else {
        @for (row of rows(); track $index) { <pre>{{ row | json }}</pre> }
      }
    </mat-card>
  `,
  styles: [`h1{font-size:28px;margin:0 0 6px;color:var(--ink)}.sub{color:var(--muted);margin:0 0 18px}.panel{padding:20px!important;min-height:180px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--surface-subtle);color:var(--ink);padding:12px;border-radius:8px;border:1px solid var(--border)}`]
})
export class FeaturePageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly notices = inject(NotificationService);

  title = '';
  description = '';
  readonly rows = signal<unknown[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  private endpoint = '';

  ngOnInit(): void {
    const data = this.route.snapshot.data;
    this.title = data['title'];
    this.description = data['description'];
    this.endpoint = (data['endpoint'] as string) ?? '';
    if (!this.endpoint) return;
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.http.get<unknown>(`${environment.apiUrl}/${this.endpoint}`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: value => this.rows.set(Array.isArray(value) ? value : ((value as { items?: unknown[] })?.items ?? [value])),
        error: e => this.error.set(this.notices.errorMessage(e, 'Could not load records.'))
      });
  }
}
