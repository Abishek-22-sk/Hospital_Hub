import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../environments/environment';

interface Dashboard { appointmentsToday: number; totalPatients: number; pendingBills: number; revenueToday: number; appointmentsLastSevenDays: { date: string; count: number }[]; }
@Component({ selector: 'app-dashboard', standalone: true, imports: [CommonModule, MatCardModule, MatProgressSpinnerModule], template: `
  <header class="heading"><div><h1>Dashboard</h1><p>Your hospital at a glance</p></div></header>
  @if (loading) { <mat-spinner diameter="36" /> } @else if (data) {
    <section class="cards"><mat-card><span>Today's appointments</span><strong>{{ data.appointmentsToday }}</strong></mat-card><mat-card><span>Total patients</span><strong>{{ data.totalPatients }}</strong></mat-card><mat-card><span>Pending bills</span><strong>{{ data.pendingBills }}</strong></mat-card><mat-card><span>Revenue today</span><strong>{{ data.revenueToday | currency:'INR':'symbol-narrow':'1.0-0' }}</strong></mat-card></section>
    <mat-card class="chart"><h2>Appointments · last 7 days</h2><div class="bars">@for (day of data.appointmentsLastSevenDays; track day.date) { <div class="bar-wrap"><span>{{ day.count }}</span><div class="bar" [style.height.%]="height(day.count)"></div><small>{{ day.date | date:'EEE' }}</small></div> }</div></mat-card>
  }`, styles: [`.heading{margin-bottom:22px}h1{font-size:28px;margin:0 0 6px}p{margin:0;color:#6a7894}.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.cards mat-card{padding:22px;border-radius:14px}.cards span{color:#687690}.cards strong{display:block;font-size:30px;margin-top:14px;color:#244ca6}.chart{margin-top:20px;padding:22px;border-radius:14px}.chart h2{font-size:18px}.bars{height:220px;display:flex;align-items:end;justify-content:space-around;padding:18px 10px 0}.bar-wrap{height:100%;display:flex;flex-direction:column;justify-content:end;align-items:center;gap:7px;flex:1}.bar{width:min(38px,55%);min-height:3px;background:#5278d4;border-radius:7px 7px 0 0}.bar-wrap small,.bar-wrap span{color:#6a7894}@media(max-width:850px){.cards{grid-template-columns:repeat(2,1fr)}}@media(max-width:520px){.cards{grid-template-columns:1fr}}`] })
export class DashboardComponent implements OnInit {
  private readonly http = inject(HttpClient); data?: Dashboard; loading = true;
  ngOnInit(): void { this.http.get<Dashboard>(`${environment.apiUrl}/dashboard`).subscribe({ next: value => { this.data = value; this.loading = false; }, error: () => this.loading = false }); }
  height(value: number): number { const max = Math.max(1, ...(this.data?.appointmentsLastSevenDays.map(x => x.count) ?? [])); return Math.max(4, value / max * 100); }
}
