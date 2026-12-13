import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { finalize, forkJoin } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

interface Department { id: number; name: string; description?: string; }
interface Doctor { id: number; name: string; specialization: string; qualification?: string; consultationFee: number; availability?: string; departmentId: number; departmentName: string; userId?: number | null; }
interface DoctorPage { items?: Doctor[]; Items?: Doctor[]; }
interface UserOption { id: number; userName: string; roles: string[]; }

@Component({
  selector: 'app-doctors',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTableModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">CLINICAL ROSTER</span>
        <h1>Doctors &amp; departments</h1>
        <p>Manage clinicians and clinic departments</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-flat-button color="primary" (click)="showForm.set(!showForm())">{{ showForm() ? 'Cancel' : 'Add doctor' }}</button>
      </div>
    </header>

    <mat-card class="departments">
      <div class="dept-top">
        <div>
          <h2>Departments</h2>
          <p>Organize specialties across your clinic.</p>
        </div>
        <form [formGroup]="departmentForm" (ngSubmit)="addDepartment()">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>New department</mat-label>
            <input matInput formControlName="name" placeholder="e.g. Cardiology">
          </mat-form-field>
          <button mat-stroked-button color="primary" [disabled]="departmentForm.invalid || departmentSaving()">
            {{ departmentSaving() ? 'Adding…' : 'Add' }}
          </button>
        </form>
      </div>
      <div class="chips">@for (d of departments(); track d.id) { <span>{{ d.name }}</span> }</div>
    </mat-card>

    @if (showForm()) {
      <mat-card class="form-card">
        <div class="section-head">
          <div><h2>Add clinician</h2><p>Register a doctor profile and link an optional user login.</p></div>
        </div>
        <form [formGroup]="form" (ngSubmit)="addDoctor()">
          <mat-form-field appearance="outline"><mat-label>Doctor name <span class="required-marker" aria-hidden="true">*</span></mat-label><input matInput formControlName="name" required><mat-error>Enter doctor name.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Specialization <span class="required-marker" aria-hidden="true">*</span></mat-label><input matInput formControlName="specialization" required><mat-error>Enter specialization.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Qualification</mat-label><input matInput formControlName="qualification"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Consultation fee <span class="required-marker" aria-hidden="true">*</span></mat-label><input matInput type="number" min="0" formControlName="consultationFee" required><mat-error>Enter a valid fee.</mat-error></mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Department *</mat-label>
            <mat-select formControlName="departmentId">
              @for (d of departments(); track d.id) { <mat-option [value]="d.id">{{ d.name }}</mat-option> }
            </mat-select>
            <mat-error>Select a department.</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Doctor login</mat-label>
            <mat-select formControlName="userId">
              <mat-option [value]="null">Not linked</mat-option>
              @for (u of doctorUsers(); track u.id) { <mat-option [value]="u.id">{{ u.userName }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="wide"><mat-label>Availability</mat-label><input matInput formControlName="availability" placeholder="Mon-Fri, 9am-1pm"></mat-form-field>
          <div class="form-actions">
            <button mat-stroked-button type="button" (click)="showForm.set(false)">Cancel</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">{{ saving() ? 'Saving…' : 'Save doctor' }}</button>
          </div>
        </form>
      </mat-card>
    }

    <mat-card class="table-card">
      @if (loadError()) {
        <div class="inline-banner"><span>{{ loadError() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
      }
      <div class="scroll">
        <table mat-table [dataSource]="doctors()">
          <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef>Doctor</th><td mat-cell *matCellDef="let d"><strong>{{ d.name }}</strong><small>{{ d.qualification }}</small></td></ng-container>
          <ng-container matColumnDef="specialization"><th mat-header-cell *matHeaderCellDef>Specialization</th><td mat-cell *matCellDef="let d">{{ d.specialization }}</td></ng-container>
          <ng-container matColumnDef="department"><th mat-header-cell *matHeaderCellDef>Department</th><td mat-cell *matCellDef="let d"><span class="dept-chip">{{ d.departmentName }}</span></td></ng-container>
          <ng-container matColumnDef="fee"><th mat-header-cell *matHeaderCellDef>Fee</th><td mat-cell *matCellDef="let d">{{ d.consultationFee | currency:'INR':'symbol-narrow' }}</td></ng-container>
          <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
          <tr class="mat-row empty-row" *matNoDataRow><td class="mat-cell" [attr.colspan]="columns.length"></td></tr>
        </table>
      </div>
    </mat-card>
  `,
  styles: [`
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p{margin:0;color:var(--muted);font-size:14px}
    .head-actions{display:flex;align-items:center;gap:10px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .departments,.form-card,.table-card{padding:24px!important;margin-bottom:20px}
    .dept-top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:14px}
    .dept-top h2,.section-head h2{margin:0 0 4px;font-size:18px;color:var(--ink)}
    .dept-top p,.section-head p{margin:0;font-size:13px;color:var(--muted)}
    .dept-top form{display:flex;align-items:center;gap:10px}
    .dept-top mat-form-field{width:min(280px,100%)}
    .dept-top button{height:44px}
    .chips{display:flex;gap:8px;flex-wrap:wrap}
    .chips span,.dept-chip{padding:6px 12px;background:var(--mint);border-radius:999px;color:var(--teal-strong);font-size:12px;font-weight:600;display:inline-flex}
    .section-head{margin-bottom:18px}
    .form-card form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 16px;align-items:start}
    .form-card mat-form-field{width:100%}
    .wide{grid-column:span 3}
    .form-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:10px;padding-top:12px;border-top:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px}
    .scroll{min-height:220px;overflow:auto;max-height:66vh;border:1px solid var(--border);border-radius:12px}
    .table-card table{width:100%;background:transparent}
    .empty-row td{height:160px;border-bottom:0!important}
    td small{display:block;color:var(--muted);margin-top:3px;font-size:12px}
    @media(max-width:850px){.form-card form{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:span 2}}
    @media(max-width:650px){.form-card form{grid-template-columns:1fr}.wide{grid-column:auto}.dept-top form{width:100%}.dept-top mat-form-field{flex:1}}
  `]
})
export class DoctorsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly notices = inject(NotificationService);

  readonly departments = signal<Department[]>([]);
  readonly doctors = signal<Doctor[]>([]);
  readonly doctorUsers = signal<UserOption[]>([]);
  readonly showForm = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly departmentSaving = signal(false);
  readonly loadError = signal('');
  readonly columns = ['name', 'specialization', 'department', 'fee'];

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', Validators.required),
    specialization: this.fb.nonNullable.control('', Validators.required),
    qualification: this.fb.nonNullable.control(''),
    consultationFee: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)]),
    availability: this.fb.nonNullable.control(''),
    departmentId: this.fb.control<number | null>(null, Validators.required),
    userId: this.fb.control<number | null>(null)
  });
  readonly departmentForm = this.fb.nonNullable.group({ name: ['', Validators.required] });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    forkJoin({
      departments: this.http.get<Department[]>(`${environment.apiUrl}/departments`),
      doctors: this.http.get<DoctorPage>(`${environment.apiUrl}/doctors`, { params: { page: 1, pageSize: 100, sortBy: 'name' } }),
      users: this.http.get<{ items?: UserOption[]; Items?: UserOption[] }>(`${environment.apiUrl}/users`, { params: { page: 1, pageSize: 100 } })
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: x => {
          this.departments.set(x.departments);
          this.doctors.set(x.doctors.items ?? x.doctors.Items ?? []);
          this.doctorUsers.set((x.users.items ?? x.users.Items ?? []).filter(u => u.roles.includes('Doctor')));
        },
        error: e => this.loadError.set(this.notices.errorMessage(e, 'Could not load doctors and departments.'))
      });
  }

  addDepartment(): void {
    if (this.departmentForm.invalid) return;
    this.departmentSaving.set(true);
    this.http.post<Department>(`${environment.apiUrl}/departments`, this.departmentForm.getRawValue())
      .pipe(finalize(() => this.departmentSaving.set(false)))
      .subscribe({
        next: created => {
          this.departments.update(list => [...list, created].sort((a, b) => a.name.localeCompare(b.name)));
          this.departmentForm.reset({ name: '' });
          this.notices.success('Department added successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not add department.'))
      });
  }

  addDoctor(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.http.post<Doctor>(`${environment.apiUrl}/doctors`, {
      ...v,
      departmentId: Number(v.departmentId),
      consultationFee: Number(v.consultationFee),
      userId: v.userId || null
    })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: created => {
          this.doctors.update(list => [created, ...list]);
          this.form.reset({ name: '', specialization: '', qualification: '', consultationFee: 0, availability: '', departmentId: null, userId: null });
          this.showForm.set(false);
          this.notices.success('Doctor added successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not add doctor.'))
      });
  }
}
