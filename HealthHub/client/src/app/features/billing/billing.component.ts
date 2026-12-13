import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { DataExportService } from '../../core/services/data-export.service';
import { ThemeService } from '../../core/services/theme.service';
import { environment } from '../../../environments/environment';

interface Patient { id: number; name: string; mrn: string; }
interface Visit { id: number; patientName: string; diagnosis?: string; appointmentDate: string; }
interface Invoice { id: number; invoiceNumber: string; patientName: string; subtotal: number; tax: number; discount: number; total: number; paid: number; status: string; items: { description: string; quantity: number; unitPrice: number; amount: number }[]; payments: { amount: number; method: string; paidAt: string }[]; }
interface PharmacyInvoice { id: number; invoiceNumber: string; patientName: string; patientMrn: string; total: number; paid: number; status: string; items: { medicine: string; quantity: number }[]; }

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">REVENUE CYCLE</span>
        <h1>Billing</h1>
        <p class="sub">Create invoices and record payments</p>
      </div>
      @if (loadingPatients() || pharmacyLoading()) { <span class="sync-pill">Syncing…</span> }
    </header>

    @if (patientError()) {
      <div class="inline-error"><mat-icon aria-hidden="true">cloud_off</mat-icon><span>{{ patientError() }}</span><button mat-stroked-button color="primary" (click)="loadPatients()">Retry</button></div>
    }

    <mat-card class="panel">
      <div class="section-head">
        <div><h2>New consultation invoice</h2><p>Select a patient and completed visit to issue an invoice.</p></div>
      </div>
      <form [formGroup]="form" (ngSubmit)="createInvoice()">
        <mat-form-field appearance="outline">
          <mat-label>Patient *</mat-label>
          <mat-select formControlName="patientId" (selectionChange)="loadVisits()">
            <mat-option value="">Select a patient</mat-option>
            @for (p of patients(); track p.id) { <mat-option [value]="p.id">{{ p.name }} · {{ p.mrn }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Consultation *</mat-label>
          <mat-select formControlName="consultationId">
            <mat-option value="">Select a visit</mat-option>
            @for (v of visits(); track v.id) { <mat-option [value]="v.id">{{ v.appointmentDate | date:'short' }} · {{ v.diagnosis || 'Consultation' }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Invoice item *</mat-label><input matInput formControlName="description"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Amount (₹) *</mat-label><input matInput type="number" min="0" formControlName="unitPrice"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Tax (%)</mat-label><input matInput type="number" min="0" max="100" formControlName="taxPercent"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Discount (₹)</mat-label><input matInput type="number" min="0" formControlName="discount"></mat-form-field>
        <div class="form-actions">
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">{{ saving() ? 'Creating…' : 'Create invoice' }}</button>
        </div>
      </form>
    </mat-card>

    @if (loadingVisits()) {
      <p class="inline-muted">Loading consultations…</p>
    } @else if (visitError()) {
      <div class="inline-error"><span>{{ visitError() }}</span><button mat-stroked-button color="primary" (click)="loadVisits()">Retry</button></div>
    } @else if (form.controls.patientId.value && !visits().length) {
      <p class="inline-muted">No consultations found for this patient.</p>
    }

    <mat-card class="panel pharmacy-invoices">
      <div class="section-head">
        <div><h2>Pharmacy invoices</h2><p>Collect balances on dispensed prescriptions.</p></div>
      </div>
      @if (pharmacyError()) {
        <div class="inline-error"><span>{{ pharmacyError() }}</span><button mat-stroked-button color="primary" (click)="loadPharmacyInvoices()">Retry</button></div>
      } @else if (pharmacyInvoices().length) {
        <div class="pharmacy-list">
          @for (pi of pharmacyInvoices(); track pi.id) {
            <div class="pharmacy-row">
              <div class="pharmacy-info">
                <strong>{{ pi.invoiceNumber }}</strong>
                <span>{{ pi.patientName }} · {{ pi.patientMrn }}</span>
                <small>{{ formatItems(pi.items) }}</small>
              </div>
              <div class="pharmacy-balance">
                <strong>{{ pi.total | currency:theme.settingsSignal().currency:'symbol-narrow' }}</strong>
                <span>Paid {{ pi.paid | currency:theme.settingsSignal().currency:'symbol-narrow' }} · {{ pi.status }}</span>
                @if (pi.paid < pi.total) {
                  <div class="pharmacy-pay">
                    <input aria-label="Pharmacy payment amount" type="number" min="0.01" [max]="pi.total - pi.paid" [(ngModel)]="pharmacyPaymentAmounts[pi.id]" [ngModelOptions]="{standalone:true}">
                    <button mat-stroked-button color="primary" [disabled]="payingPharmacyId() === pi.id" (click)="payPharmacyInvoice(pi)">Record payment</button>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }
    </mat-card>

    @if (invoice(); as inv) {
      <mat-card class="invoice">
        <div class="invoice-head">
          <div>
            <h2>{{ theme.settingsSignal().hospital.name || 'Hospital Hub' }}</h2>
            @if (theme.settingsSignal().hospital.invoiceHeader) { <p>{{ theme.settingsSignal().hospital.invoiceHeader }}</p> }
            <p>Invoice <strong>{{ inv.invoiceNumber }}</strong> · Patient: <strong>{{ inv.patientName }}</strong></p>
          </div>
          <div class="no-print head-btns">
            <button mat-stroked-button (click)="exportInvoice()">Excel</button>
            <button mat-stroked-button (click)="print()">Print / PDF</button>
          </div>
        </div>
        <table>
          <thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
          <tbody>
            @for (i of inv.items; track $index) {
              <tr><td>{{ i.description }}</td><td>{{ i.quantity }}</td><td>{{ i.unitPrice | currency:theme.settingsSignal().currency:'symbol-narrow' }}</td><td>{{ i.amount | currency:theme.settingsSignal().currency:'symbol-narrow' }}</td></tr>
            }
          </tbody>
        </table>
        <div class="totals">
          <p>Subtotal <b>{{ inv.subtotal | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b></p>
          <p>Tax <b>{{ inv.tax | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b></p>
          <p>Discount <b>−{{ inv.discount | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b></p>
          <h3>Total <b>{{ inv.total | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b></h3>
          <p>Paid <b>{{ inv.paid | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b></p>
          <p>Balance <b>{{ (inv.total - inv.paid) | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b></p>
          <span class="status-pill">{{ inv.status }}</span>
          @if (theme.settingsSignal().hospital.invoiceFooter) { <p class="footer-note">{{ theme.settingsSignal().hospital.invoiceFooter }}</p> }
        </div>
        @if (inv.total > inv.paid) {
          <div class="payment no-print">
            <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Payment amount</mat-label><input matInput type="number" min="0.01" [(ngModel)]="paymentAmount" [ngModelOptions]="{standalone:true}"></mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>Method</mat-label>
              <mat-select [(ngModel)]="paymentMethod" [ngModelOptions]="{standalone:true}">
                <mat-option value="Cash">Cash</mat-option>
                <mat-option value="Card">Card</mat-option>
                <mat-option value="Upi">UPI</mat-option>
              </mat-select>
            </mat-form-field>
            <button mat-flat-button color="primary" [disabled]="paying()" (click)="pay()">{{ paying() ? 'Recording…' : 'Record payment' }}</button>
          </div>
        }
      </mat-card>
    }
  `,
  styles: [`
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .sub{color:var(--muted);margin:0;font-size:14px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .panel,.invoice{padding:24px!important;margin-bottom:20px}
    .section-head{margin-bottom:18px}
    .section-head h2{margin:0 0 4px;font-size:18px;color:var(--ink)}
    .section-head p{margin:0;font-size:13px;color:var(--muted)}
    .panel form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 16px;align-items:start}
    .panel mat-form-field{width:100%}
    .form-actions{grid-column:1/-1;display:flex;justify-content:flex-end;padding-top:10px;border-top:1px solid var(--border)}
    .pharmacy-list{display:grid;gap:10px}
    .pharmacy-row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px 16px;border:1px solid var(--border);border-radius:12px;background:var(--surface-subtle);flex-wrap:wrap}
    .pharmacy-info{display:grid;gap:3px}
    .pharmacy-info strong{color:var(--ink)}
    .pharmacy-info span,.pharmacy-info small{color:var(--muted);font-size:12px}
    .pharmacy-balance{display:grid;justify-items:end;gap:4px}
    .pharmacy-balance strong{color:var(--ink);font-size:16px}
    .pharmacy-balance span{color:var(--muted);font-size:12px}
    .pharmacy-pay{display:flex;align-items:center;gap:8px;margin-top:6px}
    .pharmacy-pay input{width:110px;height:38px;border:1px solid var(--border);border-radius:8px;padding:0 10px;background:var(--surface);color:var(--ink);font:inherit}
    .invoice-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
    .invoice h2{margin:0 0 6px;color:var(--ink)}
    .invoice p{margin:2px 0;color:var(--muted);font-size:13px}
    .head-btns{display:flex;gap:8px}
    .invoice table{border-collapse:collapse;width:100%;margin:20px 0}
    .invoice th,.invoice td{text-align:left;padding:12px;border-bottom:1px solid var(--border);color:var(--ink)}
    .invoice th{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--teal-strong);background:var(--table-head)}
    .totals{width:min(340px,100%);margin-left:auto;display:grid;gap:6px}
    .totals p,.totals h3{display:flex;justify-content:space-between;margin:0;color:var(--ink)}
    .totals p{font-size:14px;color:var(--muted)}
    .totals h3{font-size:18px;padding:8px 0;border-top:1px solid var(--border);border-bottom:1px solid var(--border);margin:4px 0}
    .status-pill{justify-self:end;display:inline-flex;padding:5px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);font-size:12px;font-weight:600;margin-top:6px}
    .payment{display:flex;align-items:center;gap:12px;margin-top:20px;padding-top:16px;border-top:1px solid var(--border);flex-wrap:wrap}
    .payment mat-form-field{width:190px}
    .payment button{height:48px}
    @media(max-width:850px){.panel form{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:650px){.panel form{grid-template-columns:1fr}.pharmacy-balance{justify-items:start}.payment{align-items:stretch;flex-direction:column}.payment mat-form-field{width:100%}}
    @media print{body{background:white}.no-print,.topbar,.sidebar,.panel{display:none!important}.page{padding:0!important}.invoice{box-shadow:none!important;border:0!important}}
  `]
})
export class BillingComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly notices = inject(NotificationService);
  private readonly exports = inject(DataExportService);
  readonly theme = inject(ThemeService);

  readonly patients = signal<Patient[]>([]);
  readonly visits = signal<Visit[]>([]);
  readonly invoice = signal<Invoice | undefined>(undefined);
  readonly pharmacyInvoices = signal<PharmacyInvoice[]>([]);
  pharmacyPaymentAmounts: Record<number, number> = {};
  readonly pharmacyLoading = signal(true);
  readonly pharmacyError = signal('');
  readonly payingPharmacyId = signal<number | undefined>(undefined);
  readonly saving = signal(false);
  readonly paying = signal(false);
  readonly loadingPatients = signal(true);
  readonly loadingVisits = signal(false);
  readonly patientError = signal('');
  readonly visitError = signal('');
  paymentAmount = 0;
  paymentMethod = 'Cash';

  readonly form = this.fb.nonNullable.group({
    patientId: ['', Validators.required],
    consultationId: ['', Validators.required],
    description: ['Consultation fee', Validators.required],
    unitPrice: [0, [Validators.required, Validators.min(0.01)]],
    taxPercent: [0, [Validators.min(0), Validators.max(100)]],
    discount: [0, Validators.min(0)]
  });

  ngOnInit(): void {
    this.loadPatients();
    this.loadPharmacyInvoices();
  }

  formatItems(items: { medicine: string; quantity: number }[]): string {
    return items.map(i => `${i.medicine} × ${i.quantity}`).join(', ');
  }

  loadPharmacyInvoices(): void {
    this.pharmacyLoading.set(true);
    this.pharmacyError.set('');
    this.http.get<PharmacyInvoice[]>(`${environment.apiUrl}/billing/pharmacy-invoices`)
      .pipe(finalize(() => this.pharmacyLoading.set(false)))
      .subscribe({
        next: rows => {
          this.pharmacyInvoices.set(rows);
          for (const row of rows) this.pharmacyPaymentAmounts[row.id] ??= row.total - row.paid;
        },
        error: e => {
          this.pharmacyInvoices.set([]);
          this.pharmacyError.set(this.notices.errorMessage(e, 'Could not load pharmacy invoices.'));
        }
      });
  }

  payPharmacyInvoice(invoice: PharmacyInvoice): void {
    const amount = this.pharmacyPaymentAmounts[invoice.id];
    if (!amount || amount <= 0) return;
    this.payingPharmacyId.set(invoice.id);
    this.http.post<PharmacyInvoice>(`${environment.apiUrl}/billing/pharmacy-invoices/${invoice.id}/payments`, { amount, method: this.paymentMethod })
      .pipe(finalize(() => this.payingPharmacyId.set(undefined)))
      .subscribe({
        next: updated => {
          this.pharmacyInvoices.update(list => list.map(row => row.id === updated.id ? updated : row));
          this.pharmacyPaymentAmounts[updated.id] = updated.total - updated.paid;
          this.notices.success('Pharmacy payment recorded successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not record pharmacy payment.'))
      });
  }

  loadPatients(): void {
    this.loadingPatients.set(true);
    this.patientError.set('');
    this.http.get<{ items?: Patient[]; Items?: Patient[] }>(`${environment.apiUrl}/patients`, { params: { page: 1, pageSize: 100 } })
      .pipe(finalize(() => this.loadingPatients.set(false)))
      .subscribe({
        next: x => this.patients.set(x.items ?? x.Items ?? []),
        error: e => {
          this.patients.set([]);
          const msg = this.notices.errorMessage(e, 'Could not load patients.');
          this.patientError.set(msg);
          this.notices.error(msg);
        }
      });
  }

  loadVisits(): void {
    const id = this.form.controls.patientId.value;
    if (!id) { this.visits.set([]); this.visitError.set(''); return; }
    this.loadingVisits.set(true);
    this.visitError.set('');
    this.http.get<Visit[]>(`${environment.apiUrl}/consultations/patient/${id}/history`)
      .pipe(finalize(() => this.loadingVisits.set(false)))
      .subscribe({
        next: x => this.visits.set(x),
        error: e => {
          this.visits.set([]);
          const msg = this.notices.errorMessage(e, 'Could not load consultations.');
          this.visitError.set(msg);
          this.notices.error(msg);
        }
      });
  }

  createInvoice(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.http.post<Invoice>(`${environment.apiUrl}/billing/invoices`, {
      consultationId: +v.consultationId,
      taxPercent: +v.taxPercent,
      discount: +v.discount,
      items: [{ description: v.description, quantity: 1, unitPrice: +v.unitPrice }]
    })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: x => {
          this.invoice.set(x);
          this.paymentAmount = x.total - x.paid;
          this.notices.success('Invoice created successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not create invoice.'))
      });
  }

  pay(): void {
    const current = this.invoice();
    if (!current || this.paymentAmount <= 0) return;
    this.paying.set(true);
    this.http.post<{ invoice: Invoice }>(`${environment.apiUrl}/billing/invoices/${current.id}/payments`, { amount: +this.paymentAmount, method: this.paymentMethod })
      .pipe(finalize(() => this.paying.set(false)))
      .subscribe({
        next: x => {
          this.invoice.set(x.invoice);
          this.paymentAmount = x.invoice.total - x.invoice.paid;
          this.notices.success('Payment recorded successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not record payment.'))
      });
  }

  print(): void { window.print(); }

  exportInvoice(): void {
    const inv = this.invoice();
    if (!inv) return;
    const rows = inv.items.map(item => [item.description, item.quantity, item.unitPrice, item.amount]);
    this.exports.excel(`Invoice ${inv.invoiceNumber}`, ['Description', 'Quantity', 'Unit price', 'Amount'], rows);
  }
}
