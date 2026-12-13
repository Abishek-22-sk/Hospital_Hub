import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { Patient, PatientGender, PatientService } from './patient.service';
import { DataExportService } from '../../core/services/data-export.service';

@Component({
  selector: 'app-patients',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatPaginatorModule, MatSelectModule, MatTableModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">CARE DIRECTORY</span>
        <h1>Patients</h1>
        <p>Register and find patient records</p>
      </div>
      <div class="heading-actions">
        <button mat-stroked-button color="primary" (click)="export('xls')"><mat-icon aria-hidden="true">table_view</mat-icon>Excel</button>
        <button mat-stroked-button color="primary" (click)="export('pdf')"><mat-icon aria-hidden="true">picture_as_pdf</mat-icon>PDF</button>
        <button mat-flat-button color="primary" (click)="showForm.set(!showForm())">{{ showForm() ? 'Cancel' : 'Register patient' }}</button>
      </div>
    </header>
    @if (showForm()) {
      <mat-card class="form-card">
        <div class="section-head">
          <div><h2>New patient registration</h2><p>Create a patient profile with medical record number.</p></div>
        </div>
        <form [formGroup]="form" (ngSubmit)="save()">
          <mat-form-field appearance="outline"><mat-label>Full name <span class="required-marker" aria-hidden="true">*</span></mat-label><input matInput formControlName="name" autocomplete="name" required><mat-error>Enter the patient's full name.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Gender <span class="required-marker" aria-hidden="true">*</span></mat-label><mat-select formControlName="gender" required><mat-option value="Male">Male</mat-option><mat-option value="Female">Female</mat-option><mat-option value="Transgender">Transgender</mat-option></mat-select><mat-error>Select a gender.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Phone <span class="required-marker" aria-hidden="true">*</span></mat-label><input matInput formControlName="phone" autocomplete="tel" required><mat-error>Enter a phone number.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Email (optional)</mat-label><input matInput type="email" formControlName="email" autocomplete="email"><mat-error>Enter a valid email address.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Date of birth (optional)</mat-label><input matInput type="date" formControlName="dateOfBirth"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Address (optional)</mat-label><input matInput formControlName="address" autocomplete="street-address"></mat-form-field>
          <div class="form-actions"><button mat-stroked-button type="button" (click)="cancelForm()">Cancel</button><button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">{{ saving() ? 'Saving…' : 'Save patient' }}</button></div>
        </form>
      </mat-card>
    }
    <mat-card class="table-card">
      <div class="table-toolbar">
        <mat-form-field appearance="outline" class="search" subscriptSizing="dynamic">
          <mat-label>Search name, phone, or MRN</mat-label>
          <mat-icon matPrefix aria-hidden="true">search</mat-icon>
          <input matInput [value]="search()" (input)="searchChanged($event)">
        </mat-form-field>
        <div class="toolbar-meta">
          @if (loading()) { <span class="sync-pill">Syncing…</span> }
          <span class="record-count">{{ total() }} total</span>
        </div>
      </div>
      @if (loadError()) {
        <div class="inline-banner"><span>{{ loadError() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
      }
      <div class="table-scroll">
        <table mat-table [dataSource]="patients()">
          <ng-container matColumnDef="mrn"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('mrn')">MRN</button></th><td mat-cell *matCellDef="let row"><span class="mrn-chip">{{ row.mrn }}</span></td></ng-container>
          <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('name')">Name</button></th><td mat-cell *matCellDef="let row"><strong>{{ row.name }}</strong></td></ng-container>
          <ng-container matColumnDef="phone"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('phone')">Phone</button></th><td mat-cell *matCellDef="let row">{{ row.phone }}</td></ng-container>
          <ng-container matColumnDef="gender"><th mat-header-cell *matHeaderCellDef>Gender</th><td mat-cell *matCellDef="let row">{{ row.gender }}</td></ng-container>
          <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
          <tr class="mat-row empty-row" *matNoDataRow><td class="mat-cell" [attr.colspan]="columns.length"></td></tr>
        </table>
      </div>
      <mat-paginator [length]="total()" [pageSize]="10" [pageIndex]="page() - 1" (page)="changePage($event)" />
    </mat-card>
  `,
  styles: [`
    .heading-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    .heading-actions button{display:inline-flex;align-items:center;gap:6px}
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p{color:var(--muted);margin:0;font-size:14px}
    .table-card,.form-card{padding:24px!important;margin-bottom:20px}
    .section-head{margin-bottom:18px}
    .section-head h2{margin:0 0 4px;font-size:18px;color:var(--ink)}
    .section-head p{margin:0;font-size:13px;color:var(--muted)}
    .table-toolbar{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:18px;flex-wrap:wrap}
    .toolbar-meta{display:flex;align-items:center;gap:8px}
    .search{width:min(440px,100%)}
    .record-count,.sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--surface-subtle);color:var(--muted);border:1px solid var(--border)}
    .sync-pill{background:var(--mint);color:var(--teal-strong)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px}
    .table-scroll{min-height:220px;max-height:60vh;overflow:auto;border:1px solid var(--border);border-radius:12px}
    .table-card table{width:100%;background:transparent}
    .empty-row td{height:160px;border-bottom:0!important}
    .form-card form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px;align-items:start}
    .form-card mat-form-field{width:100%}
    .form-actions{grid-column:span 2;display:flex;justify-content:flex-end;gap:10px;margin-top:6px;padding-top:12px;border-top:1px solid var(--border)}
    .mrn-chip{display:inline-flex;border-radius:8px;background:var(--mint);color:var(--teal-strong);padding:5px 10px;font:600 12px/1.2 Inter,Arial,sans-serif}
    @media(max-width:700px){.form-card form{grid-template-columns:1fr}.form-actions{grid-column:auto}.page-heading{align-items:flex-start;flex-direction:column}}
  `]
})
export class PatientsComponent implements OnInit {
  private readonly service = inject(PatientService);
  private readonly fb = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);
  private readonly exports = inject(DataExportService);

  readonly columns = ['mrn', 'name', 'phone', 'gender'];
  readonly genders: PatientGender[] = ['Male', 'Female', 'Transgender'];
  readonly patients = signal<Patient[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly loadError = signal('');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly search = signal('');
  sortBy = 'name';
  descending = false;
  private timer?: ReturnType<typeof setTimeout>;
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    gender: ['', Validators.required],
    phone: ['', Validators.required],
    email: ['', Validators.email],
    dateOfBirth: [''],
    address: ['']
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.service.list(this.search(), this.page(), this.sortBy, this.descending)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: result => {
          this.patients.set(result.items);
          this.total.set(result.totalCount);
        },
        error: error => {
          const msg = this.notifications.errorMessage(error, 'Could not load patients.');
          this.loadError.set(msg);
        }
      });
  }

  sort(column: string): void {
    this.descending = this.sortBy === column ? !this.descending : false;
    this.sortBy = column;
    this.page.set(1);
    this.load();
  }

  searchChanged(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(), 250);
  }

  changePage(event: PageEvent): void {
    this.page.set(event.pageIndex + 1);
    this.load();
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.form.reset({ name: '', gender: '', phone: '', email: '', dateOfBirth: '', address: '' });
  }

  export(format: 'xls' | 'pdf'): void {
    const rows = this.patients().map(patient => [patient.mrn, patient.name, patient.phone, patient.gender]);
    if (format === 'xls') this.exports.excel('Patients', ['MRN', 'Name', 'Phone', 'Gender'], rows);
    else this.exports.pdf('Patients', ['MRN', 'Name', 'Phone', 'Gender'], rows);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const value = this.form.getRawValue();
    this.service.create({
      ...value,
      gender: value.gender as PatientGender,
      email: value.email || null,
      dateOfBirth: value.dateOfBirth || null,
      address: value.address || null
    })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: created => {
          this.patients.update(list => [created, ...list].slice(0, 10));
          this.total.update(n => n + 1);
          this.cancelForm();
          this.notifications.success('Patient registered successfully');
        },
        error: error => this.notifications.error(this.notifications.errorMessage(error, 'Could not register patient.'))
      });
  }
}
