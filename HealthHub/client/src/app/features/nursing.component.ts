import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { environment } from '../../environments/environment';
import { NotificationService } from '../core/services/notification.service';

interface Visit { id: number; patientId: number; patientName: string; doctorName: string; startsAt: string; status: string; }

@Component({
  selector: 'app-nursing',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">NURSING</span>
        <h1>Patient vitals</h1>
        <p>Record observations for visits assigned to you.</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-stroked-button color="primary" (click)="load()">Refresh</button>
      </div>
    </header>
    @if (error()) {
      <div class="inline-banner"><span>{{ error() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
    }
    <div class="layout">
      <mat-card class="visit-list">
        <h2>Assigned visits</h2>
        @for (visit of visits(); track visit.id) {
          <button type="button" class="visit" [class.selected]="selected()?.id === visit.id" (click)="select(visit)">
            <strong>{{ visit.patientName }}</strong>
            <span>{{ visit.startsAt | date:'medium' }}</span>
            <small>{{ visit.doctorName }} · {{ visit.status }}</small>
          </button>
        }
      </mat-card>
      <mat-card class="form-card">
        @if (selected(); as sel) {
          <h2>{{ sel.patientName }}</h2>
          <p>Appointment {{ sel.startsAt | date:'medium' }} · {{ sel.doctorName }}</p>
        } @else {
          <h2>Patient vitals</h2>
          <p>Select an assigned visit from the list to record observations.</p>
        }
        <form (ngSubmit)="save()">
          <mat-form-field appearance="outline"><mat-label>Blood pressure</mat-label><input matInput [(ngModel)]="vitals.bloodPressure" name="bloodPressure" placeholder="120/80"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Temperature (°C)</mat-label><input matInput type="number" step="0.1" min="25" max="45" [(ngModel)]="vitals.temperatureCelsius" name="temperature"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Pulse (bpm)</mat-label><input matInput type="number" min="20" max="250" [(ngModel)]="vitals.pulseBpm" name="pulse"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Weight (kg)</mat-label><input matInput type="number" step="0.1" min="0.2" [(ngModel)]="vitals.weightKg" name="weight"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Height (cm)</mat-label><input matInput type="number" step="0.1" min="20" [(ngModel)]="vitals.heightCm" name="height"></mat-form-field>
          <mat-form-field appearance="outline" class="wide"><mat-label>Preliminary assessment notes</mat-label><textarea matInput rows="3" maxlength="2000" [(ngModel)]="vitals.assessmentNotes" name="notes"></textarea></mat-form-field>
          <div class="form-actions wide">
            <button mat-flat-button color="primary" [disabled]="saving() || !selected()">{{ saving() ? 'Saving…' : 'Submit vitals to doctor' }}</button>
          </div>
        </form>
      </mat-card>
    </div>
  `,
  styles: [`
    h1{margin:6px 0 4px;font-size:30px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p,.form-card>p{margin:0;color:var(--muted);font-size:14px}
    .head-actions{display:flex;align-items:center;gap:10px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px;background:var(--surface)}
    .layout{display:grid;grid-template-columns:minmax(250px,.85fr) minmax(0,1.5fr);gap:18px;align-items:start}
    .visit-list,.form-card{padding:22px!important;min-height:260px}
    .visit-list h2,.form-card h2{margin:0 0 12px;font-size:18px;color:var(--ink)}
    .visit{display:grid;width:100%;text-align:left;gap:4px;padding:13px 14px;border:1px solid transparent;border-bottom:1px solid var(--border);background:transparent;color:var(--ink);cursor:pointer;border-radius:10px;margin-bottom:4px}
    .visit:hover{background:var(--hover-bg)}
    .visit span,.visit small{font-size:12px;color:var(--muted)}
    .visit.selected{background:var(--mint);border-color:var(--accent-strong)}
    .visit.selected strong{color:var(--teal-strong)}
    .form-card form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px;margin-top:20px}
    .form-card mat-form-field{width:100%}
    .wide{grid-column:1/-1}
    .form-actions{display:flex;justify-content:flex-end;padding-top:10px;border-top:1px solid var(--border)}
    @media(max-width:750px){.layout{grid-template-columns:1fr}.form-card form{grid-template-columns:1fr}.wide{grid-column:auto}}
  `]
})
export class NursingComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NotificationService);

  readonly visits = signal<Visit[]>([]);
  readonly selected = signal<Visit | undefined>(undefined);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  vitals: { bloodPressure: string; temperatureCelsius: number | null; pulseBpm: number | null; weightKg: number | null; heightCm: number | null; assessmentNotes: string } = {
    bloodPressure: '', temperatureCelsius: null, pulseBpm: null, weightKg: null, heightCm: null, assessmentNotes: ''
  };

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.http.get<Visit[]>(`${environment.apiUrl}/nursing/appointments`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: rows => {
          this.visits.set(rows);
          this.selected.set(rows[0]);
        },
        error: e => this.error.set(this.notices.errorMessage(e, 'Could not load assigned visits.'))
      });
  }

  select(visit: Visit): void {
    this.selected.set(visit);
    this.vitals = { bloodPressure: '', temperatureCelsius: null, pulseBpm: null, weightKg: null, heightCm: null, assessmentNotes: '' };
  }

  save(): void {
    const sel = this.selected();
    if (!sel) return;
    this.saving.set(true);
    this.http.post(`${environment.apiUrl}/nursing/vitals`, { ...this.vitals, appointmentId: sel.id })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.notices.success('Vitals submitted to the doctor');
          this.select(sel);
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not save vitals.'))
      });
  }
}
