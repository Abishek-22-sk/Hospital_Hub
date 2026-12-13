import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { finalize } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { DashboardData, DashboardService } from './dashboard.service';

function defaultDashboardData(): DashboardData {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    return { date: d.toISOString().slice(0, 10), count: 0 };
  });
  return {
    appointmentsToday: 0,
    totalPatients: 0,
    pendingBills: 0,
    revenueToday: 0,
    appointmentsLastSevenDays: days,
    recentAppointments: []
  };
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule, MatButtonModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">OVERVIEW</span>
        <h1>Good {{ greeting }}, {{ firstName() }}</h1>
        <p>Here is your hospital's activity at a glance.</p>
      </div>
      <div class="heading-right">
        @if (loading()) {
          <span class="sync-pill">Syncing…</span>
        }
        <span class="today"><mat-icon aria-hidden="true">calendar_today</mat-icon>{{ today | date:'EEEE, d MMMM' }}</span>
      </div>
    </header>
    <nav class="quick-actions">
      <button mat-stroked-button color="primary" (click)="quick('/patients')"><mat-icon aria-hidden="true">person_add</mat-icon>New patient</button>
      <button mat-stroked-button color="primary" (click)="quick('/appointments')"><mat-icon aria-hidden="true">event</mat-icon>Book appointment</button>
      <button mat-stroked-button color="primary" (click)="quick('/billing')"><mat-icon aria-hidden="true">receipt_long</mat-icon>Create invoice</button>
    </nav>
    @if (loadError()) {
      <mat-card class="load-error">
        <div class="error-copy">
          <mat-icon aria-hidden="true">cloud_off</mat-icon>
          <div><strong>Dashboard data is unavailable</strong><span>{{ loadError() }}</span></div>
        </div>
        <button mat-stroked-button color="primary" (click)="load()">Retry</button>
      </mat-card>
    }
    <section class="kpis">
      <mat-card class="kpi appointments"><div class="kpi-icon"><mat-icon aria-hidden="true">event_available</mat-icon></div><span>Appointments today</span><strong>{{ data().appointmentsToday }}</strong><small>Scheduled for today</small></mat-card>
      <mat-card class="kpi patients"><div class="kpi-icon"><mat-icon aria-hidden="true">groups</mat-icon></div><span>Total patients</span><strong>{{ data().totalPatients }}</strong><small>Registered records</small></mat-card>
      <mat-card class="kpi bills"><div class="kpi-icon"><mat-icon aria-hidden="true">receipt_long</mat-icon></div><span>Pending bills</span><strong>{{ data().pendingBills }}</strong><small>Awaiting payment</small></mat-card>
      <mat-card class="kpi revenue"><div class="kpi-icon"><mat-icon aria-hidden="true">payments</mat-icon></div><span>Revenue today</span><strong>{{ data().revenueToday | currency:currency():'symbol-narrow':'1.0-0' }}</strong><small>Payments received</small></mat-card>
    </section>
    <section class="lower-grid">
      <mat-card class="panel chart-panel">
        <div class="panel-heading"><div><h2>Appointment activity</h2><p>Last seven days</p></div><span class="legend"><i></i> Visits</span></div>
        <div class="chart">
          <div class="gridlines"><i></i><i></i><i></i><i></i></div>
          <svg viewBox="0 0 700 220" preserveAspectRatio="none" role="img" aria-label="Appointments over the last seven days">
            <defs>
              <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stop-color="var(--accent)" stop-opacity=".26" />
                <stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
              </linearGradient>
            </defs>
            <polygon [attr.points]="areaPoints()" fill="url(#areaFill)" />
            <polyline [attr.points]="chartPoints()" fill="none" stroke="var(--accent-strong)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
            @for (point of chartDots(); track point.x) {
              <circle [attr.cx]="point.x" [attr.cy]="point.y" r="5" fill="var(--surface)" stroke="var(--accent-strong)" stroke-width="3" />
            }
          </svg>
        </div>
        <div class="chart-labels">
          @for (day of data().appointmentsLastSevenDays; track day.date) {
            <div><b>{{ day.count }}</b><span>{{ day.date | date:'EEE' }}</span></div>
          }
        </div>
      </mat-card>
      <mat-card class="panel recent-panel">
        <div class="panel-heading"><div><h2>Recent appointments</h2><p>Latest scheduled visits</p></div><mat-icon aria-hidden="true">schedule</mat-icon></div>
        @if (!data().recentAppointments.length) {
          <div class="empty-recent"><mat-icon aria-hidden="true">event_busy</mat-icon><p>No appointments yet.</p></div>
        } @else {
          <div class="recent-list">
            @for (appointment of data().recentAppointments; track appointment.id) {
              <article class="recent-row">
                <span class="avatar">{{ initials(appointment.patientName) }}</span>
                <div class="recent-info"><strong>{{ appointment.patientName }}</strong><span>Dr. {{ appointment.doctorName }}</span></div>
                <div class="recent-time"><strong>{{ appointment.startsAt | date:'h:mm a' }}</strong><span>{{ appointment.startsAt | date:'d MMM' }}</span></div>
              </article>
            }
          </div>
        }
      </mat-card>
    </section>
  `,
  styles: [`
    .page-heading{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:20px;gap:16px}
    h1{font-size:30px;letter-spacing:-.03em;margin:6px 0 4px;color:var(--ink)}
    .page-heading p,.panel-heading p{color:var(--muted);margin:0;font-size:14px}
    .heading-right{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .today,.sync-pill{display:inline-flex;align-items:center;gap:8px;color:var(--muted);font-size:13px;padding:8px 14px;border-radius:999px;background:var(--surface);border:1px solid var(--border)}
    .sync-pill{color:var(--teal-strong);background:var(--mint);font-weight:600;font-size:12px}
    .today mat-icon{font-size:16px;width:16px;height:16px;color:var(--accent-strong)}
    .quick-actions{display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap}
    .quick-actions button{display:inline-flex;align-items:center;gap:6px;background:var(--surface)}
    .kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
    .kpi{position:relative;overflow:hidden;padding:20px!important}
    .kpi:after{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--kpi-color)}
    .appointments{--kpi-color:#168c78}.patients{--kpi-color:#3b76d8}.bills{--kpi-color:#d4862a}.revenue{--kpi-color:#7264d8}
    .kpi-icon{width:40px;height:40px;display:grid;place-items:center;border-radius:12px;background:color-mix(in srgb,var(--kpi-color) 16%,transparent);color:var(--kpi-color);margin-bottom:14px}
    .kpi span,.kpi small{display:block;color:var(--muted);font-size:12px}
    .kpi strong{display:block;font-size:28px;line-height:1.15;margin:6px 0;color:var(--ink);letter-spacing:-.03em}
    .lower-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(310px,1fr);gap:16px;margin-top:18px}
    .panel{padding:20px!important}
    .panel-heading{display:flex;align-items:center;justify-content:space-between}
    .panel-heading h2{font-size:17px;margin:0 0 4px;color:var(--ink)}
    .panel-heading mat-icon,.legend{color:var(--muted);font-size:12px}
    .legend{display:flex;align-items:center;gap:7px}.legend i{width:8px;height:8px;background:var(--accent-strong);border-radius:50%}
    .chart{height:195px;position:relative;margin-top:18px}
    .chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    .gridlines{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between}
    .gridlines i{border-top:1px dashed var(--border)}
    .chart-labels{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;margin-top:10px}
    .chart-labels b{display:block;font-size:12px;color:var(--ink)}.chart-labels span{font-size:11px;color:var(--muted)}
    .recent-list{margin-top:14px}
    .recent-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)}
    .recent-row:last-child{border-bottom:0;padding-bottom:0}
    .avatar{width:38px;height:38px;border-radius:11px;background:var(--mint);color:var(--teal-strong);display:grid;place-items:center;font-size:12px;font-weight:700;flex:none}
    .recent-info{display:grid;gap:3px;min-width:0;flex:1}
    .recent-info strong,.recent-time strong{font-size:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .recent-info span,.recent-time span{font-size:12px;color:var(--muted)}
    .recent-time{text-align:right;display:grid;gap:3px}
    .empty-recent{height:185px;display:grid;place-content:center;justify-items:center;text-align:center;color:var(--muted);gap:8px}.empty-recent mat-icon{color:var(--accent-strong)}
    .load-error{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px!important;margin-bottom:16px;border-color:var(--danger)!important}
    .error-copy{display:flex;align-items:center;gap:12px}
    .error-copy mat-icon{color:var(--danger);flex:none}
    .error-copy div{display:grid;gap:2px}
    .error-copy strong{color:var(--ink);font-size:13px}
    .error-copy span{color:var(--muted);font-size:12px}
    @media(max-width:950px){.kpis{grid-template-columns:repeat(2,1fr)}.lower-grid{grid-template-columns:1fr}}
    @media(max-width:600px){.page-heading{align-items:flex-start;flex-direction:column}.kpis{grid-template-columns:1fr}.chart{height:160px}}
  `]
})
export class DashboardComponent {
  private readonly router = inject(Router);
  private readonly service = inject(DashboardService);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);

  readonly data = signal<DashboardData>(defaultDashboardData());
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly today = new Date();
  readonly greeting = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening';
  readonly firstName = computed(() => (this.auth.userName() || 'there').split(/[ .]/)[0]);
  readonly currency = computed(() => this.theme.settingsSignal().currency || 'INR');

  readonly chartDots = computed(() => {
    const values = this.data().appointmentsLastSevenDays.map(day => day.count);
    const max = Math.max(1, ...values);
    return values.map((value, index) => ({ x: 25 + index * 108, y: 185 - (value / max) * 155 }));
  });
  readonly chartPoints = computed(() => this.chartDots().map(point => `${point.x},${point.y}`).join(' '));
  readonly areaPoints = computed(() => `25,220 ${this.chartPoints()} ${25 + Math.max(0, this.chartDots().length - 1) * 108},220`);

  constructor() { this.load(); }

  quick(path: string): void { void this.router.navigate([path]); }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.service.getDashboard().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: value => this.data.set(value),
      error: error => {
        const msg = this.notifications.errorMessage(error, 'Could not load dashboard data.');
        this.loadError.set(msg);
      }
    });
  }

  initials(name: string): string {
    return name.split(/\s+/).slice(0, 2).map(part => part[0] ?? '').join('').toUpperCase();
  }
}
