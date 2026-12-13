import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

interface User { id: number; userName: string; email: string; isActive: boolean; roles: string[]; }
interface UserPage { items?: User[]; Items?: User[]; }

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTableModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRATION</span>
        <h1>User management</h1>
        <p>Create staff logins and assign access roles</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-flat-button color="primary" (click)="toggleForm()">
          <mat-icon aria-hidden="true">{{ showForm() ? 'close' : 'person_add' }}</mat-icon>
          {{ showForm() ? 'Cancel' : 'Create user' }}
        </button>
      </div>
    </header>

    @if (showForm()) {
      <mat-card class="form-card">
        <div class="section-head">
          <div>
            <h2>Create staff account</h2>
            <p>Fill in login credentials and assign a role to grant workspace access.</p>
          </div>
        </div>
        <form [formGroup]="form" (ngSubmit)="create()">
          <mat-form-field appearance="outline">
            <mat-label>Username *</mat-label>
            <input matInput formControlName="userName" autocomplete="username" placeholder="e.g. dr.sharma">
            <mat-error>Enter a username.</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Email address *</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" placeholder="name@hospital.org">
            <mat-error>Enter a valid email address.</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Temporary password *</mat-label>
            <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" autocomplete="new-password">
            <button mat-icon-button matSuffix type="button" (click)="hidePassword.set(!hidePassword())" [attr.aria-label]="hidePassword() ? 'Show password' : 'Hide password'">
              <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-hint>Minimum 12 characters</mat-hint>
            <mat-error>Password must be at least 12 characters.</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Role *</mat-label>
            <mat-select formControlName="role">
              @for (role of roleOptions; track role) {
                <mat-option [value]="role">{{ role }}</mat-option>
              }
            </mat-select>
            <mat-error>Select a role.</mat-error>
          </mat-form-field>

          <div class="form-actions">
            <button mat-stroked-button type="button" (click)="cancelForm()">Cancel</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
              {{ saving() ? 'Creating…' : 'Create user' }}
            </button>
          </div>
        </form>
      </mat-card>
    }

    <mat-card class="table-card">
      @if (loadError()) {
        <div class="inline-banner"><span>{{ loadError() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
      }
      <div class="table-scroll">
        <table mat-table [dataSource]="users()">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>User</th>
            <td mat-cell *matCellDef="let user">
              <strong>{{ user.userName }}</strong>
              <small>{{ user.email }}</small>
            </td>
          </ng-container>
          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef>Role</th>
            <td mat-cell *matCellDef="let user">
              <mat-form-field appearance="outline" class="role-field" subscriptSizing="dynamic">
                <mat-select [value]="user.roles[0]" (selectionChange)="assignRole(user, $event.value)">
                  @for (role of roleOptions; track role) {
                    <mat-option [value]="role">{{ role }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>
            </td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let user">
              <span class="status-pill" [class.inactive]="!user.isActive">{{ user.isActive ? 'Active' : 'Disabled' }}</span>
            </td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let user" class="action-cell">
              <button mat-stroked-button color="warn" [disabled]="!user.isActive || disablingId() === user.id" (click)="disable(user)">
                {{ disablingId() === user.id ? 'Disabling…' : 'Disable' }}
              </button>
            </td>
          </ng-container>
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
    .head-actions button{display:inline-flex;align-items:center;gap:6px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .form-card,.table-card{padding:24px!important;margin-bottom:20px}
    .section-head{margin-bottom:18px}
    .section-head h2{margin:0 0 4px;font-size:18px;color:var(--ink)}
    .section-head p{margin:0;font-size:13px;color:var(--muted)}
    .form-card form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;align-items:start}
    .form-card mat-form-field{width:100%}
    .form-actions{grid-column:span 2;display:flex;justify-content:flex-end;gap:10px;margin-top:6px;padding-top:12px;border-top:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px}
    .table-scroll{min-height:220px;overflow:auto;max-height:66vh;border:1px solid var(--border);border-radius:12px}
    .table-card table{width:100%;background:transparent}
    .empty-row td{height:160px;border-bottom:0!important}
    td small{display:block;color:var(--muted);margin-top:3px;font-size:12px}
    .role-field{width:210px;margin:6px 0}
    .status-pill{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--success-bg);color:var(--success)}
    .status-pill.inactive{background:var(--danger-bg);color:var(--danger)}
    .action-cell{text-align:right}
    @media(max-width:750px){.form-card form{grid-template-columns:1fr}.form-actions{grid-column:auto}.role-field{width:160px}}
  `]
})
export class UsersComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly notices = inject(NotificationService);

  readonly roleOptions = ['Doctor', 'Receptionist', 'Nurse', 'Pharmacist', 'Billing', 'Laboratory Technician', 'Admin'];
  readonly columns = ['name', 'role', 'status', 'actions'];

  readonly users = signal<User[]>([]);
  readonly showForm = signal(false);
  readonly hidePassword = signal(true);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly disablingId = signal<number | undefined>(undefined);

  readonly form = this.fb.nonNullable.group({
    userName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
    role: ['Doctor', Validators.required]
  });

  ngOnInit(): void { this.load(); }

  toggleForm(): void {
    if (this.showForm()) this.cancelForm();
    else this.showForm.set(true);
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.form.reset({ userName: '', email: '', password: '', role: 'Doctor' });
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.http.get<UserPage>(`${environment.apiUrl}/users`, { params: { page: 1, pageSize: 100 } })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: x => this.users.set(x.items ?? x.Items ?? []),
        error: e => this.loadError.set(this.notices.errorMessage(e, 'Could not load users.'))
      });
  }

  create(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.http.post<User>(`${environment.apiUrl}/users`, this.form.getRawValue())
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: created => {
          if (created?.id) this.users.update(list => [created, ...list]);
          else this.load();
          this.cancelForm();
          this.notices.success('User created successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not create user.'))
      });
  }

  assignRole(user: User, role: string): void {
    this.http.put(`${environment.apiUrl}/users/${user.id}/role`, JSON.stringify(role), { headers: { 'Content-Type': 'application/json' } })
      .subscribe({
        next: () => {
          this.users.update(list => list.map(u => u.id === user.id ? { ...u, roles: [role] } : u));
          this.notices.success('User role updated');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not update user role.'))
      });
  }

  disable(user: User): void {
    this.disablingId.set(user.id);
    this.http.post(`${environment.apiUrl}/users/${user.id}/disable`, {})
      .pipe(finalize(() => this.disablingId.set(undefined)))
      .subscribe({
        next: () => {
          this.users.update(list => list.map(u => u.id === user.id ? { ...u, isActive: false } : u));
          this.notices.success('User disabled successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not disable user.'))
      });
  }
}
