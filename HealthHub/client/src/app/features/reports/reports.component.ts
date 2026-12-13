import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { environment } from '../../../environments/environment';

interface Report {
  dailyRevenue: { date: string; amount: number }[];
  doctorAppointments: { name: string; count: number }[];
  departmentAppointments: { name: string; count: number }[];
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule, MatIconModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">ANALYTICS</span>
        <h1>Reports</h1>
        <p>Revenue and appointment activity over a selected period.</p>
      </div>
      <div class="filters">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <label>From<input type="date" [value]="from" (change)="from = $any($event.target).value"></label>
        <label>To<input type="date" [value]="to" (change)="to = $any($event.target).value"></label>
        <button mat-flat-button color="primary" (click)="load()">Apply</button>
      </div>
    </header>
    @if (error()) {
      <div class="inline-banner"><span>{{ error() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
    }
    <div class="grid">
      <mat-card>
        <h2>Daily revenue</h2>
        @for (row of report().dailyRevenue; track row.date) {
          <div class="row"><span>{{ row.date | date:'mediumDate' }}</span><b>{{ row.amount | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b></div>
        }
      </mat-card>
      <mat-card>
        <h2>Appointments by doctor</h2>
        @for (row of report().doctorAppointments; track row.name) {
          <div class="row"><span>Dr. {{ row.name }}</span><b>{{ row.count }}</b></div>
        }
      </mat-card>
      <mat-card>
        <h2>Appointments by department</h2>
        @for (row of report().departmentAppointments; track row.name) {
          <div class="row"><span>{{ row.name }}</span><b>{{ row.count }}</b></div>
        }
      </mat-card>
    </div>
  `,
  styles: [`
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p{margin:0;color:var(--muted);font-size:14px}
    .filters{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border);align-self:center}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px;background:var(--surface)}
    .filters label{display:grid;gap:5px;color:var(--muted);font-size:12px;font-weight:600}
    .filters input{height:40px;padding:0 10px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit}
    .filters button{height:40px}
    .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
    .grid mat-card{padding:22px!important;min-height:200px}
    .grid h2{margin:0 0 16px;font-size:17px;color:var(--ink)}
    .row{display:flex;justify-content:space-between;gap:10px;padding:11px 0;border-bottom:1px solid var(--border);font-size:13px;color:var(--ink)}
    .row span{color:var(--muted)}
    .row:last-child{border:0}
    @media(max-width:900px){.grid{grid-template-columns:1fr}}
    @media(max-width:520px){.filters{width:100%}.filters label{flex:1;min-width:120px}}
  `]
})
export class ReportsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NotificationService);
  readonly theme = inject(ThemeService);

  from = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  to = new Date().toISOString().slice(0, 10);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly report = signal<Report>({ dailyRevenue: [], doctorAppointments: [], departmentAppointments: [] });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.http.get<Report>(`${environment.apiUrl}/reports`, { params: { from: this.from, to: new Date(`${this.to}T23:59:59`).toISOString() } })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: value => this.report.set(value),
        error: e => this.error.set(this.notices.errorMessage(e, 'Could not load reports.'))
      });
  }
}
