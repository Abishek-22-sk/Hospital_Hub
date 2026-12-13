import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth/auth.service';
import { NotificationService } from '../core/services/notification.service';

interface Order { id: number; testName: string; instructions?: string; status: string; orderedAt: string; appointmentId: number; patientName: string; patientMrn: string; doctorName: string; result?: { resultText: string; reportReference?: string }; }
interface Visit { id: number; patientName: string; doctorName: string; startsAt: string; }

@Component({
  selector: 'app-laboratory',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">LABORATORY</span>
        <h1>Laboratory orders</h1>
        <p>Track specimens and publish results to the patient record.</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-stroked-button color="primary" (click)="load()">Refresh</button>
      </div>
    </header>
    @if (canOrder) {
      <mat-card class="new-order">
        <h2>Order a test</h2>
        <form (ngSubmit)="create()">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Appointment</mat-label>
            <mat-select [(ngModel)]="newOrder.appointmentId" name="appointment">
              <mat-option [value]="0">Select visit</mat-option>
              @for (visit of visits(); track visit.id) { <mat-option [value]="visit.id">{{ visit.patientName }} · {{ visit.doctorName }} · {{ visit.startsAt | date:'short' }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Test name</mat-label><input matInput [(ngModel)]="newOrder.testName" name="testName" required maxlength="160"></mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Instructions</mat-label><input matInput [(ngModel)]="newOrder.instructions" name="instructions"></mat-form-field>
          <button mat-flat-button color="primary" [disabled]="savingOrder() || !newOrder.appointmentId || !newOrder.testName">Create order</button>
        </form>
      </mat-card>
    }
    @if (error()) {
      <div class="inline-banner"><span>{{ error() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
    }
    @if (!orders().length) {
      <mat-card class="blank-card"></mat-card>
    } @else {
      <section class="orders">
        @for (order of orders(); track order.id) {
          <mat-card class="order">
            <div class="order-head">
              <div>
                <h2>{{ order.testName }}</h2>
                <p>{{ order.patientName }} · MRN {{ order.patientMrn }}</p>
                <small>Ordered by Dr. {{ order.doctorName }} · {{ order.orderedAt | date:'medium' }}</small>
              </div>
              <strong class="status">{{ order.status }}</strong>
            </div>
            @if (order.instructions) { <p class="inst">Instructions: {{ order.instructions }}</p> }
            @if (order.result) {
              <div class="result">
                <b>Result</b>
                <p>{{ order.result.resultText }}</p>
                @if (order.result.reportReference) { <small>Report reference: {{ order.result.reportReference }}</small> }
              </div>
            }
            @if (order.status === 'Ordered') {
              <div class="collect-row"><button mat-stroked-button color="primary" (click)="collect(order)">Mark sample collected</button></div>
            }
            @if (order.status === 'Ordered' || order.status === 'SampleCollected') {
              <div class="result-form">
                <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Result</mat-label><textarea matInput rows="2" [(ngModel)]="drafts[order.id].resultText"></textarea></mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Report reference (optional)</mat-label><input matInput [(ngModel)]="drafts[order.id].reportReference"></mat-form-field>
                <button mat-flat-button color="primary" [disabled]="!drafts[order.id].resultText" (click)="saveResult(order)">Publish result</button>
              </div>
            }
          </mat-card>
        }
      </section>
    }
  `,
  styles: [`
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p,.order p{margin:0;color:var(--muted);font-size:14px}
    .head-actions{display:flex;align-items:center;gap:10px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px;background:var(--surface)}
    .new-order,.order{padding:22px!important;margin-bottom:16px}
    .blank-card{min-height:200px}
    .new-order h2,.order h2{font-size:17px;margin:0 0 12px;color:var(--ink)}
    .new-order form{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:10px;align-items:center}
    .new-order form button{height:48px}
    .new-order mat-form-field,.result-form mat-form-field{width:100%}
    .order-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
    .order-head h2{margin-bottom:4px}
    .order-head p{margin:0 0 4px}
    .order-head small,.result small{color:var(--muted);font-size:12px}
    .inst{margin-top:10px!important}
    .status{padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);font-size:12px}
    .result{padding:14px 16px;margin:14px 0;background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px}
    .result b{color:var(--ink)}
    .result p{white-space:pre-wrap;margin:6px 0}
    .collect-row{margin-top:12px}
    .result-form{display:grid;grid-template-columns:minmax(200px,2fr) minmax(180px,1fr) auto;gap:10px;align-items:center;margin-top:14px}
    .result-form button{height:48px}
    @media(max-width:850px){.new-order form,.result-form{grid-template-columns:1fr}.order-head{flex-direction:column}}
  `]
})
export class LaboratoryComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NotificationService);
  readonly auth = inject(AuthService);

  readonly canOrder = this.auth.permissions().includes('laboratory.write') && this.auth.permissions().includes('appointments.read');
  readonly orders = signal<Order[]>([]);
  readonly visits = signal<Visit[]>([]);
  drafts: Record<number, { resultText: string; reportReference: string }> = {};
  readonly loading = signal(false);
  readonly savingOrder = signal(false);
  readonly error = signal('');
  newOrder = { appointmentId: 0, testName: '', instructions: '' };

  ngOnInit(): void {
    this.load();
    if (this.canOrder) this.loadVisits();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.http.get<Order[]>(`${environment.apiUrl}/laboratory/orders`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: rows => {
          for (const row of rows) this.drafts[row.id] ??= { resultText: '', reportReference: '' };
          this.orders.set(rows);
        },
        error: e => this.error.set(this.notices.errorMessage(e, 'Could not load laboratory orders.'))
      });
  }

  loadVisits(): void {
    this.http.get<{ items?: Visit[]; Items?: Visit[] }>(`${environment.apiUrl}/appointments`, { params: { page: 1, pageSize: 100 } })
      .subscribe({ next: r => this.visits.set(r.items ?? r.Items ?? []), error: () => this.visits.set([]) });
  }

  create(): void {
    this.savingOrder.set(true);
    this.http.post<Order>(`${environment.apiUrl}/laboratory/orders`, this.newOrder)
      .pipe(finalize(() => this.savingOrder.set(false)))
      .subscribe({
        next: created => {
          this.newOrder = { appointmentId: 0, testName: '', instructions: '' };
          if (created?.id) {
            this.drafts[created.id] ??= { resultText: '', reportReference: '' };
            this.orders.update(list => [created, ...list]);
          } else {
            this.load();
          }
          this.notices.success('Laboratory order created');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not create order.'))
      });
  }

  collect(order: Order): void {
    this.http.post(`${environment.apiUrl}/laboratory/orders/${order.id}/collect`, {}).subscribe({
      next: () => { this.notices.success('Sample marked collected'); this.load(); },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not update sample status.'))
    });
  }

  saveResult(order: Order): void {
    const draft = this.drafts[order.id];
    this.http.post(`${environment.apiUrl}/laboratory/orders/${order.id}/results`, draft).subscribe({
      next: () => { this.notices.success('Result published to the patient record'); this.load(); },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not save laboratory result.'))
    });
  }
}
