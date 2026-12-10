import { Component, inject, OnInit } from '@angular/core';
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
  selector: 'app-patients', standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatPaginatorModule, MatSelectModule, MatTableModule],
  template: `
    <header class="page-heading"><div><span class="eyebrow">CARE DIRECTORY</span><h1>Patients</h1><p>Register and find patient records</p></div><div class="heading-actions"><button mat-stroked-button color="primary" (click)="export('xls')">Excel</button><button mat-stroked-button color="primary" (click)="export('pdf')">PDF</button><button mat-flat-button color="primary" (click)="showForm = !showForm">{{ showForm ? 'Cancel' : 'Register patient' }}</button></div></header>
    @if (showForm) {
      <mat-card class="form-card"><form [formGroup]="form" (ngSubmit)="save()">
        <mat-form-field appearance="outline"><mat-label>Full name</mat-label><input matInput formControlName="name" autocomplete="name"><mat-error>Enter the patient's full name.</mat-error></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Gender</mat-label><mat-select formControlName="gender"><mat-option value="Male">Male</mat-option><mat-option value="Female">Female</mat-option><mat-option value="Transgender">Transgender</mat-option></mat-select><mat-error>Select a gender.</mat-error></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Phone</mat-label><input matInput formControlName="phone" autocomplete="tel"><mat-error>Enter a phone number.</mat-error></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Email (optional)</mat-label><input matInput type="email" formControlName="email" autocomplete="email"><mat-error>Enter a valid email address.</mat-error></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Date of birth (optional)</mat-label><input matInput type="date" formControlName="dateOfBirth"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Address (optional)</mat-label><input matInput formControlName="address" autocomplete="street-address"></mat-form-field>
        <div class="form-actions"><button mat-button type="button" (click)="cancelForm()">Cancel</button><button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving">{{ saving ? 'Saving…' : 'Save patient' }}</button></div>
      </form></mat-card>
    }
    <mat-card class="table-card">
      <mat-form-field appearance="outline" class="search"><mat-label>Search name, phone, or MRN</mat-label><mat-icon matPrefix>search</mat-icon><input matInput [value]="search" (input)="searchChanged($event)"></mat-form-field>
      @if (loading) { <div class="skeleton-list" aria-label="Loading patients">@for (row of skeletonRows; track row) { <div class="skeleton-row"></div> }</div> }
      @else if (loadError) { <div class="empty-state error-state"><mat-icon>cloud_off</mat-icon><h2>Patients couldn't be loaded</h2><p>{{ loadError }}</p><button mat-stroked-button color="primary" (click)="load()">Retry</button></div> }
      @else if (!patients.length) { <div class="empty-state"><mat-icon>person_search</mat-icon><h2>No patients found</h2><p>Try another search or register a patient.</p><button mat-stroked-button color="primary" (click)="load()">Retry</button></div> }
      @else {
        <div class="table-scroll"><table mat-table [dataSource]="patients">
          <ng-container matColumnDef="mrn"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('mrn')">MRN</button></th><td mat-cell *matCellDef="let row"><span class="mrn-chip">{{ row.mrn }}</span></td></ng-container>
          <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('name')">Name</button></th><td mat-cell *matCellDef="let row">{{ row.name }}</td></ng-container>
          <ng-container matColumnDef="phone"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('phone')">Phone</button></th><td mat-cell *matCellDef="let row">{{ row.phone }}</td></ng-container>
          <ng-container matColumnDef="gender"><th mat-header-cell *matHeaderCellDef>Gender</th><td mat-cell *matCellDef="let row">{{ row.gender }}</td></ng-container>
          <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr><tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table></div>
        <mat-paginator [length]="total" [pageSize]="10" [pageIndex]="page - 1" (page)="changePage($event)" />
      }
    </mat-card>`,
  styles: [`
    .page-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px}.heading-actions{display:flex;gap:8px;align-items:center}.eyebrow{font-size:11px;letter-spacing:.12em;font-weight:700;color:var(--accent-strong)}h1{font-size:30px;margin:5px 0 6px;color:var(--ink)}.page-heading p{color:var(--muted);margin:0}
    .table-card,.form-card{padding:22px;margin-bottom:18px;border-radius:16px;background:var(--surface)}.search{width:min(460px,100%);display:block}.table-scroll{max-height:60vh;overflow:auto}.table-card table{width:100%;background:transparent}
    .form-card form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px;align-items:start}.form-actions{grid-column:span 2;display:flex;justify-content:flex-end;gap:8px;margin-top:4px}
    .mrn-chip{display:inline-flex;border-radius:8px;background:var(--mint);color:var(--teal-strong);padding:5px 9px;font:600 12px/1.2 Inter,Arial,sans-serif}
    .empty-state{min-height:250px;display:grid;place-content:center;justify-items:center;text-align:center;padding:24px}.empty-state mat-icon{color:var(--accent-strong);font-size:40px;width:40px;height:40px}.empty-state h2{font-size:18px;margin:14px 0 4px}.empty-state p{max-width:520px;color:var(--muted);margin:0 0 16px}.error-state mat-icon{color:var(--danger)}
    .skeleton-list{display:grid;gap:10px;padding:8px 0}.skeleton-row{height:52px;border-radius:10px;background:linear-gradient(90deg,#edf1f5 25%,#f8fafc 42%,#edf1f5 65%);background-size:400% 100%;animation:shimmer 1.3s ease infinite}@keyframes shimmer{to{background-position:-120% 0}}
    @media(max-width:700px){.form-card form{grid-template-columns:1fr}.form-actions{grid-column:auto}.page-heading{align-items:flex-start;gap:12px;flex-direction:column}}
  `]
})
export class PatientsComponent implements OnInit {
  private readonly service = inject(PatientService);
  private readonly fb = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);
  private readonly exports=inject(DataExportService);
  readonly columns = ['mrn', 'name', 'phone', 'gender'];
  readonly skeletonRows = [1, 2, 3, 4, 5];
  readonly genders: PatientGender[] = ['Male', 'Female', 'Transgender'];
  patients: Patient[] = [];
  loading = true;
  saving = false;
  showForm = false;
  loadError = '';
  page = 1;
  total = 0;
  search = '';
  sortBy = 'name';
  descending = false;
  private timer?: ReturnType<typeof setTimeout>;
  readonly form = this.fb.nonNullable.group({ name: ['', Validators.required], gender: ['', Validators.required], phone: ['', Validators.required], email: ['', Validators.email], dateOfBirth: [''], address: [''] });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true; this.loadError = '';
    this.service.list(this.search, this.page, this.sortBy, this.descending).pipe(finalize(() => this.loading = false)).subscribe({
      next: result => { this.patients = result.items; this.total = result.totalCount; },
      error: error => { this.patients = []; this.total = 0; this.loadError = this.notifications.errorMessage(error, 'Could not load patients.'); this.notifications.error(this.loadError); }
    });
  }

  sort(column: string): void { this.descending = this.sortBy === column ? !this.descending : false; this.sortBy = column; this.page = 1; this.load(); }
  searchChanged(event: Event): void { this.search = (event.target as HTMLInputElement).value; this.page = 1; clearTimeout(this.timer); this.timer = setTimeout(() => this.load(), 250); }
  changePage(event: PageEvent): void { this.page = event.pageIndex + 1; this.load(); }
  cancelForm(): void { this.showForm = false; this.form.reset({ name: '', gender: '', phone: '', email: '', dateOfBirth: '', address: '' }); }
  export(format:'xls'|'pdf'):void{const rows=this.patients.map(patient=>[patient.mrn,patient.name,patient.phone,patient.gender]);if(format==='xls')this.exports.excel('Patients',['MRN','Name','Phone','Gender'],rows);else this.exports.pdf('Patients',['MRN','Name','Phone','Gender'],rows);}

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true; const value = this.form.getRawValue();
    this.service.create({ ...value, gender: value.gender as PatientGender, email: value.email || null, dateOfBirth: value.dateOfBirth || null, address: value.address || null })
      .pipe(finalize(() => this.saving = false)).subscribe({
        next: () => { this.showForm = false; this.form.reset(); this.notifications.success('Patient registered successfully'); this.load(); },
        error: error => this.notifications.error(this.notifications.errorMessage(error, 'Could not register patient.'))
      });
  }
}
