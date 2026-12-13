import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

interface AuditEntry { id: number; actor: string; action: string; entityName: string; entityId: number; changedFieldsJson: string; changedAt: string; }

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule, MatIconModule, MatTableModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRATION</span>
        <h1>Audit log</h1>
        <p>Recent changes made in the workspace.</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-stroked-button color="primary" (click)="load()">Refresh</button>
      </div>
    </header>
    <mat-card class="table-card">
      @if (error()) {
        <div class="inline-banner"><span>{{ error() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
      }
      <div class="table-scroll">
        <table mat-table [dataSource]="entries()">
          <ng-container matColumnDef="when"><th mat-header-cell *matHeaderCellDef>When</th><td mat-cell *matCellDef="let row">{{ row.changedAt | date:'medium' }}</td></ng-container>
          <ng-container matColumnDef="actor"><th mat-header-cell *matHeaderCellDef>Who</th><td mat-cell *matCellDef="let row"><strong>{{ row.actor }}</strong></td></ng-container>
          <ng-container matColumnDef="action"><th mat-header-cell *matHeaderCellDef>Action</th><td mat-cell *matCellDef="let row"><span class="action-pill">{{ row.action }}</span></td></ng-container>
          <ng-container matColumnDef="entity"><th mat-header-cell *matHeaderCellDef>Record</th><td mat-cell *matCellDef="let row">{{ row.entityName }} #{{ row.entityId }}</td></ng-container>
          <ng-container matColumnDef="fields"><th mat-header-cell *matHeaderCellDef>Fields</th><td mat-cell *matCellDef="let row" class="fields-cell">{{ row.changedFieldsJson }}</td></ng-container>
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
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px}
    .table-card{padding:22px!important}
    .table-scroll{min-height:220px;overflow:auto;max-height:70vh;border:1px solid var(--border);border-radius:12px}
    table{width:100%;background:transparent}
    .empty-row td{height:160px;border-bottom:0!important}
    .action-pill{display:inline-flex;padding:4px 10px;border-radius:999px;background:var(--mint);color:var(--teal-strong);font-size:12px;font-weight:600}
    .fields-cell{max-width:320px;overflow-wrap:anywhere;color:var(--muted);font-size:12px}
  `]
})
export class AuditLogComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NotificationService);

  readonly entries = signal<AuditEntry[]>([]);
  readonly columns = ['when', 'actor', 'action', 'entity', 'fields'];
  readonly loading = signal(false);
  readonly error = signal('');

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.http.get<{ items?: AuditEntry[]; Items?: AuditEntry[] }>(`${environment.apiUrl}/audit-log`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: r => this.entries.set(r.items ?? r.Items ?? []),
        error: e => this.error.set(this.notices.errorMessage(e, 'Could not load the audit log.'))
      });
  }
}
