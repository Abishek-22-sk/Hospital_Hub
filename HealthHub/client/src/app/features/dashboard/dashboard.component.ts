import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { finalize, TimeoutError, timeout } from 'rxjs';
import { Router } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { DashboardData, DashboardService } from './dashboard.service';

@Component({
  selector: 'app-dashboard', standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule, MatButtonModule],
  template: `
    <header class="page-heading"><div><span class="eyebrow">OVERVIEW</span><h1>Good {{ greeting }}, {{ firstName }}</h1><p>Here is your hospital's activity at a glance.</p></div><span class="today"><mat-icon>calendar_today</mat-icon>{{ today | date:'EEEE, d MMMM' }}</span></header>
    <nav class="quick-actions"><button mat-stroked-button color="primary" (click)="quick('/patients')"><mat-icon aria-hidden="true">person_add</mat-icon>New patient</button><button mat-stroked-button color="primary" (click)="quick('/appointments')"><mat-icon aria-hidden="true">event</mat-icon>Book appointment</button><button mat-stroked-button color="primary" (click)="quick('/billing')"><mat-icon aria-hidden="true">receipt_long</mat-icon>Create invoice</button></nav>
    @if (loading) {
      <section class="kpis">@for (item of [1,2,3,4]; track item) { <div class="skeleton-card"><div class="skeleton-icon"></div><div class="skeleton-line"></div><div class="skeleton-value"></div></div> }</section>
      <div class="skeleton-panel"></div><div class="skeleton-panel small"></div>
    } @else if (loadError) {
      <section class="load-error"><mat-icon>cloud_off</mat-icon><h2>Dashboard data is unavailable</h2><p>{{ loadError }}</p><button mat-stroked-button color="primary" (click)="load()">Retry</button></section>
    } @else if (data) {
      <section class="kpis">
        <mat-card class="kpi appointments"><div class="kpi-icon"><mat-icon>event_available</mat-icon></div><span>Appointments today</span><strong>{{ data.appointmentsToday }}</strong><small>Scheduled for today</small></mat-card>
        <mat-card class="kpi patients"><div class="kpi-icon"><mat-icon>groups</mat-icon></div><span>Total patients</span><strong>{{ data.totalPatients }}</strong><small>Registered records</small></mat-card>
        <mat-card class="kpi bills"><div class="kpi-icon"><mat-icon>receipt_long</mat-icon></div><span>Pending bills</span><strong>{{ data.pendingBills }}</strong><small>Awaiting payment</small></mat-card>
        <mat-card class="kpi revenue"><div class="kpi-icon"><mat-icon>payments</mat-icon></div><span>Revenue today</span><strong>{{ data.revenueToday | currency:'INR':'symbol-narrow':'1.0-0' }}</strong><small>Payments received</small></mat-card>
      </section>
      <section class="lower-grid">
        <mat-card class="panel chart-panel"><div class="panel-heading"><div><h2>Appointment activity</h2><p>Last seven days</p></div><span class="legend"><i></i> Visits</span></div>
          <div class="chart"><div class="gridlines"><i></i><i></i><i></i><i></i></div><svg viewBox="0 0 700 220" preserveAspectRatio="none" role="img" aria-label="Appointments over the last seven days"><defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2db99a" stop-opacity=".24"/><stop offset="1" stop-color="#2db99a" stop-opacity="0"/></linearGradient></defs><polygon [attr.points]="areaPoints" fill="url(#areaFill)"/><polyline [attr.points]="chartPoints" fill="none" stroke="#168c78" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>@for(point of chartDots;track point.x){<circle [attr.cx]="point.x" [attr.cy]="point.y" r="5" fill="#fff" stroke="#168c78" stroke-width="3"/>}</svg></div>
          <div class="chart-labels">@for(day of data.appointmentsLastSevenDays;track day.date){<div><b>{{day.count}}</b><span>{{day.date|date:'EEE'}}</span></div>}</div>
        </mat-card>
        <mat-card class="panel recent-panel"><div class="panel-heading"><div><h2>Recent appointments</h2><p>Latest scheduled visits</p></div><mat-icon>more_horiz</mat-icon></div>
          @if (!data.recentAppointments.length) { <div class="empty-recent"><mat-icon>event_busy</mat-icon><p>No appointments yet.</p></div> }
          @else { <div class="recent-list">@for(appointment of data.recentAppointments;track appointment.id){<article class="recent-row"><span class="avatar">{{initials(appointment.patientName)}}</span><div class="recent-info"><strong>{{appointment.patientName}}</strong><span>Dr. {{appointment.doctorName}}</span></div><div class="recent-time"><strong>{{appointment.startsAt|date:'h:mm a'}}</strong><span>{{appointment.startsAt|date:'d MMM'}}</span></div></article>}</div> }
        </mat-card>
      </section>
    }
  `,
  styles: [`
    .page-heading{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:18px}.eyebrow{font-size:11px;letter-spacing:.13em;font-weight:700;color:var(--accent-strong)}h1{font-size:30px;letter-spacing:-.03em;margin:5px 0;color:var(--ink)}.page-heading p,.panel-heading p{color:var(--muted);margin:0}.today{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:13px}.quick-actions{display:flex;gap:10px;margin-bottom:18px;flex-wrap:wrap}
    .kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.kpi{position:relative;overflow:hidden;padding:20px 22px;border-radius:16px;border:1px solid var(--border);box-shadow:var(--shadow-soft)}.kpi:after{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--kpi-color)}.appointments{--kpi-color:#168c78}.patients{--kpi-color:#4978c6}.bills{--kpi-color:#d28b32}.revenue{--kpi-color:#6d70c7}.kpi-icon{width:38px;height:38px;display:grid;place-items:center;border-radius:12px;background:color-mix(in srgb,var(--kpi-color) 12%,white);color:var(--kpi-color);margin-bottom:18px}.kpi span{display:block;color:var(--muted);font-size:13px}.kpi strong{display:block;font-size:29px;line-height:1.15;margin:7px 0;color:var(--ink);letter-spacing:-.03em}.kpi small{color:var(--muted);font-size:11px}
    .lower-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(310px,1fr);gap:16px;margin-top:18px}.panel{padding:20px;border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow-soft)}.panel-heading{display:flex;align-items:center;justify-content:space-between}.panel-heading h2{font-size:16px;margin:0 0 5px;color:var(--ink)}.panel-heading p{font-size:12px}.legend{display:flex;align-items:center;gap:7px;color:var(--muted);font-size:12px}.legend i{width:8px;height:8px;background:#168c78;border-radius:50%}.chart{height:195px;position:relative;margin-top:18px}.chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.gridlines{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between}.gridlines i{border-top:1px dashed #e9edf2}.chart-labels{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;margin-top:8px}.chart-labels b{display:block;font-size:11px;color:var(--ink)}.chart-labels span{font-size:11px;color:var(--muted)}
    .recent-list{margin-top:15px}.recent-row{display:flex;align-items:center;gap:11px;padding:12px 0;border-bottom:1px solid var(--border)}.recent-row:last-child{border-bottom:0}.avatar{width:36px;height:36px;border-radius:12px;background:var(--mint);color:var(--teal-strong);display:grid;place-items:center;font-size:11px;font-weight:700;flex:none}.recent-info{display:grid;gap:4px;min-width:0;flex:1}.recent-info strong,.recent-time strong{font-size:12px;color:var(--ink)}.recent-info span,.recent-time span{font-size:11px;color:var(--muted)}.recent-time{text-align:right;display:grid;gap:4px}.empty-recent{height:175px;display:grid;place-content:center;justify-items:center;color:var(--muted)}.empty-recent mat-icon{color:var(--accent-strong)}
    .load-error{min-height:300px;display:grid;place-content:center;justify-items:center;text-align:center}.load-error mat-icon{font-size:42px;width:42px;height:42px;color:var(--danger)}.load-error p{color:var(--muted);max-width:520px}.skeleton-card,.skeleton-panel{background:white;border:1px solid var(--border);border-radius:16px;padding:20px;box-shadow:var(--shadow-soft)}.skeleton-panel{height:290px;margin-top:16px}.skeleton-panel.small{height:200px}.skeleton-icon,.skeleton-line,.skeleton-value{background:linear-gradient(90deg,#edf1f5 25%,#f8fafc 42%,#edf1f5 65%);background-size:400% 100%;animation:shimmer 1.3s ease infinite;border-radius:8px}.skeleton-icon{width:38px;height:38px;margin-bottom:20px}.skeleton-line{height:12px;width:55%;margin-bottom:12px}.skeleton-value{height:30px;width:65%}@keyframes shimmer{to{background-position:-120% 0}}
    @media(max-width:950px){.kpis{grid-template-columns:repeat(2,1fr)}.lower-grid{grid-template-columns:1fr}}@media(max-width:600px){.page-heading{align-items:flex-start;flex-direction:column;gap:12px}.kpis{grid-template-columns:1fr}.kpi{padding:17px}.chart{height:160px}}
  `]
})
export class DashboardComponent {
  private readonly router=inject(Router);
  private readonly service = inject(DashboardService);
  private readonly notifications = inject(NotificationService);
  data?: DashboardData;
  loading = true;
  loadError = '';
  readonly today = new Date();
  readonly firstName = (localStorage.getItem('userName') ?? 'there').split(/[ .]/)[0];
  readonly greeting = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening';

  constructor() { this.load(); }
  quick(path:string):void{void this.router.navigate([path]);}

  load(): void {
    this.loading = true; this.loadError = '';
    this.service.getDashboard().pipe(timeout({ first: 15000 }), finalize(() => this.loading = false)).subscribe({
      next: value => this.data = value,
      error: error => { this.data = undefined; this.loadError = error instanceof TimeoutError ? 'Dashboard request timed out. Please retry.' : this.notifications.errorMessage(error, 'Could not load dashboard data.'); this.notifications.error(this.loadError); }
    });
  }

  get chartDots(): { x: number; y: number }[] {
    const values = this.data?.appointmentsLastSevenDays.map(day => day.count) ?? [];
    const max = Math.max(1, ...values);
    return values.map((value, index) => ({ x: 25 + index * 108, y: 185 - (value / max) * 155 }));
  }
  get chartPoints(): string { return this.chartDots.map(point => `${point.x},${point.y}`).join(' '); }
  get areaPoints(): string { return `25,220 ${this.chartPoints} ${25 + Math.max(0, this.chartDots.length - 1) * 108},220`; }
  initials(name: string): string { return name.split(/\s+/).slice(0, 2).map(part => part[0] ?? '').join('').toUpperCase(); }
}
