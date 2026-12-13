import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { environment } from '../../environments/environment';
import { NotificationService } from '../core/services/notification.service';

interface RolePermissions { name: string; permissions: string[]; }
interface PermissionResponse { roles: RolePermissions[]; availablePermissions: string[]; }

@Component({
  selector: 'app-access-control',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatSelectModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRATION</span>
        <h1>Role permissions</h1>
        <p>Control which API-backed capabilities each staff role can access.</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-stroked-button color="primary" (click)="load()">Reload</button>
      </div>
    </header>
    @if (error()) {
      <div class="inline-banner"><span>{{ error() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
    }
    <mat-card class="editor">
      <mat-form-field appearance="outline" class="role" subscriptSizing="dynamic">
        <mat-label>Role</mat-label>
        <mat-select [value]="selectedRole()" (selectionChange)="selectRole($event.value)">
          @for (role of roles(); track role.name) {
            <mat-option [value]="role.name">{{ role.name }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <p class="hint">Changes affect new sign-ins and refreshes. Existing access tokens keep their claims until they expire.</p>
      <div class="permissions">
        @for (permission of available(); track permission) {
          <label class="perm-card" [class.checked]="selected().has(permission)">
            <input type="checkbox" [checked]="selected().has(permission)" (change)="toggle(permission, $any($event.target).checked)">
            <span>{{ permission }}</span>
          </label>
        }
      </div>
      <div class="editor-actions">
        <button mat-flat-button color="primary" [disabled]="saving() || !selectedRole()" (click)="save()">{{ saving() ? 'Saving…' : 'Save role permissions' }}</button>
      </div>
    </mat-card>
  `,
  styles: [`
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p,.hint{color:var(--muted);margin:0;font-size:14px}
    .head-actions{display:flex;align-items:center;gap:10px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px;background:var(--surface)}
    .hint{margin-top:12px}
    .editor{padding:24px!important}
    .role{width:min(360px,100%)}
    .permissions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:20px 0 24px;min-height:120px}
    .perm-card{display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid var(--border);border-radius:10px;font-size:13px;color:var(--ink);background:var(--surface-subtle);cursor:pointer;transition:border-color .16s,background .16s}
    .perm-card:hover{background:var(--hover-bg)}
    .perm-card.checked{border-color:var(--accent-strong);background:var(--mint);color:var(--teal-strong);font-weight:600}
    .perm-card input{accent-color:var(--accent-strong)}
    .editor-actions{display:flex;justify-content:flex-end;padding-top:14px;border-top:1px solid var(--border)}
    @media(max-width:850px){.permissions{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:550px){.permissions{grid-template-columns:1fr}}
  `]
})
export class AccessControlComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NotificationService);

  readonly roles = signal<RolePermissions[]>([]);
  readonly available = signal<string[]>([]);
  readonly selectedRole = signal('');
  readonly selected = signal(new Set<string>());
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.http.get<PermissionResponse>(`${environment.apiUrl}/users/roles/permissions`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: r => {
          this.roles.set(r.roles);
          this.available.set(r.availablePermissions);
          const current = this.selectedRole() || r.roles[0]?.name || '';
          this.selectRole(current);
        },
        error: e => this.error.set(this.notices.errorMessage(e, 'Could not load role permissions.'))
      });
  }

  selectRole(name: string): void {
    this.selectedRole.set(name);
    this.selected.set(new Set(this.roles().find(role => role.name === name)?.permissions ?? []));
  }

  toggle(permission: string, checked: boolean): void {
    this.selected.update(set => {
      const next = new Set(set);
      if (checked) next.add(permission);
      else next.delete(permission);
      return next;
    });
  }

  save(): void {
    this.saving.set(true);
    this.http.put(`${environment.apiUrl}/users/roles/${encodeURIComponent(this.selectedRole())}/permissions`, [...this.selected()])
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => { this.notices.success('Role permissions saved'); this.load(); },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not save role permissions.'))
      });
  }
}
