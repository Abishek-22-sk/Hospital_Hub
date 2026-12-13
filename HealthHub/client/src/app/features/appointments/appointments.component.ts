import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { finalize, forkJoin } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';
import { DataExportService } from '../../core/services/data-export.service';

interface Lookup { id: number; name: string; }
interface NurseLookup { id: number; name: string; }
interface Appointment { id: number; patientName: string; doctorName: string; startsAt: string; endsAt: string; status: string; reason?: string; }

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatIconModule, MatSelectModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">SCHEDULING</span>
        <h1>Appointments</h1>
        <p>Schedule and track patient visits</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-stroked-button color="primary" (click)="export('xls')"><mat-icon aria-hidden="true">table_view</mat-icon>Excel</button>
        <button mat-stroked-button color="primary" (click)="export('pdf')"><mat-icon aria-hidden="true">picture_as_pdf</mat-icon>PDF</button>
        <button mat-flat-button color="primary" (click)="showForm.set(!showForm())">{{ showForm() ? 'Cancel' : 'Book appointment' }}</button>
      </div>
    </header>

    @if (lookupError()) {
      <div class="inline-banner"><span>{{ lookupError() }}</span><button mat-stroked-button color="primary" (click)="loadLookups()">Retry booking options</button></div>
    }

    <nav class="view-bar">
      <div class="view-tabs">
        <button mat-button [class.chosen]="viewMode() === 'list'" (click)="setView('list')">List</button>
        <button mat-button [class.chosen]="viewMode() === 'day'" (click)="setView('day')">Day</button>
        <button mat-button [class.chosen]="viewMode() === 'week'" (click)="setView('week')">Week</button>
        <button mat-button [class.chosen]="viewMode() === 'month'" (click)="setView('month')">Month</button>
      </div>
      @if (viewMode() !== 'list') {
        <div class="date-nav">
          <button mat-icon-button (click)="moveDate(-1)" aria-label="Previous period"><mat-icon>chevron_left</mat-icon></button>
          <strong>{{ selectedDate() | date:'MMMM yyyy' }}</strong>
          <button mat-icon-button (click)="moveDate(1)" aria-label="Next period"><mat-icon>chevron_right</mat-icon></button>
          <input aria-label="Select calendar date" type="date" [value]="dateValue()" (change)="selectDate($event)">
        </div>
      }
    </nav>

    @if (showForm()) {
      <mat-card class="form">
        <div class="section-head">
          <div><h2>New appointment</h2><p>Assign patient, doctor, optional nurse, and visit window.</p></div>
        </div>
        <form [formGroup]="form" (ngSubmit)="save()">
          <mat-form-field appearance="outline"><mat-label>Patient <span class="required-marker" aria-hidden="true">*</span></mat-label><mat-select formControlName="patientId" placeholder="Select a patient" required>@for (p of patients(); track p.id) { <mat-option [value]="p.id">{{ p.name }}</mat-option> }</mat-select><mat-error>Select a patient.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Doctor <span class="required-marker" aria-hidden="true">*</span></mat-label><mat-select formControlName="doctorId" placeholder="Select a doctor" required>@for (d of doctors(); track d.id) { <mat-option [value]="d.id">{{ d.name }}</mat-option> }</mat-select><mat-error>Select a doctor.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Assign nurse</mat-label><mat-select formControlName="assignedNurseUserId"><mat-option [value]="null">No nurse assigned</mat-option>@for (n of nurses(); track n.id) { <mat-option [value]="n.id">{{ n.name }}</mat-option> }</mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Start date and time <span class="required-marker" aria-hidden="true">*</span></mat-label><input matInput type="datetime-local" [min]="minDateTime" formControlName="startsAt" required><mat-error>Choose a future start time.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>End date and time <span class="required-marker" aria-hidden="true">*</span></mat-label><input matInput type="datetime-local" [min]="minDateTime" formControlName="endsAt" required><mat-error>Choose an end time after the start time.</mat-error></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Reason / notes (optional)</mat-label><input matInput formControlName="reason" placeholder="Add details about the visit"></mat-form-field>
          @if (form.hasError('startInPast') && form.controls.startsAt.touched) { <p class="form-error wide">Start time must be in the future.</p> }
          @if (form.hasError('endBeforeStart') && form.controls.endsAt.touched) { <p class="form-error wide">End time must be after start time.</p> }
          <div class="form-actions wide">
            <button mat-stroked-button type="button" (click)="showForm.set(false)">Cancel</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving() || loadingLookups() || !!lookupError()">
              {{ saving() ? 'Saving appointment…' : 'Save appointment' }}
            </button>
          </div>
        </form>
      </mat-card>
    }

    @if (viewMode() !== 'list') {
      <section class="calendar" [class.month-view]="viewMode() === 'month'">
        @for (day of calendarDays(); track day.toDateString()) {
          <article class="calendar-day" [class.today]="sameDay(day, today)">
            <strong>{{ day | date:(viewMode() === 'day' ? 'EEEE, d MMM' : 'EEE d') }}</strong>
            @for (a of appointmentsFor(day); track a.id) {
              <div class="calendar-event"><b>{{ a.startsAt | date:'shortTime' }}</b> {{ a.patientName }}<small>{{ a.doctorName }}</small></div>
            }
          </article>
        }
      </section>
    }

    <section class="list">
      @if (loadError()) {
        <div class="inline-banner"><span>{{ loadError() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
      }
      @if (viewMode() === 'list' && !appointments().length) {
        <mat-card class="blank-list"></mat-card>
      } @else if (viewMode() === 'list') {
        @for (a of appointments(); track a.id) {
          <mat-card class="appointment">
            <div class="appt-main">
              <strong>{{ a.patientName }}</strong>
              <span>with Dr. {{ a.doctorName }}</span>
              <small>{{ a.startsAt | date:'medium' }}</small>
            </div>
            <span class="status">{{ a.status }}</span>
          </mat-card>
        }
      }
    </section>
  `,
  styles: [`
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p{margin:0;color:var(--muted);font-size:14px}
    .head-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    .head-actions button{display:inline-flex;align-items:center;gap:6px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px;background:var(--surface)}
    .view-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}
    .view-tabs{display:inline-flex;align-items:center;gap:4px;padding:4px;background:var(--surface);border:1px solid var(--border);border-radius:12px}
    .view-tabs .chosen{background:var(--mint);color:var(--teal-strong)!important;font-weight:600}
    .date-nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .date-nav strong{color:var(--ink);min-width:120px;text-align:center}
    .date-nav input{height:38px;border:1px solid var(--border);border-radius:8px;padding:0 10px;background:var(--surface);color:var(--ink);font:inherit}
    .calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px;margin-bottom:20px}
    .calendar-day{min-height:130px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:12px;color:var(--ink);overflow:hidden}
    .calendar-day.today{border-color:var(--accent-strong);box-shadow:0 0 0 1px var(--accent-strong)}
    .calendar-day>strong{font-size:12px;color:var(--muted)}
    .calendar-event{font-size:11px;padding:8px;margin-top:8px;border-radius:8px;background:var(--mint);color:var(--teal-strong);overflow:hidden}
    .calendar-event small{display:block;opacity:.85}
    .calendar:not(.month-view){grid-template-columns:1fr}
    .calendar:not(.month-view) .calendar-day{min-height:150px}
    .form{padding:24px!important;margin-bottom:20px}
    .section-head{margin-bottom:18px}
    .section-head h2{margin:0 0 4px;font-size:18px;color:var(--ink)}
    .section-head p{margin:0;font-size:13px;color:var(--muted)}
    .form form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px;align-items:start}
    .form mat-form-field{width:100%}
    .wide{grid-column:span 2}
    .form-error{color:var(--danger);font-size:12px;margin:0}
    .form-actions{display:flex;justify-content:flex-end;gap:10px;padding-top:12px;border-top:1px solid var(--border)}
    .list{display:grid;gap:12px}
    .blank-list{min-height:220px}
    .appointment{display:flex;justify-content:space-between;align-items:center;padding:18px 22px!important;gap:16px}
    .appt-main{display:grid;gap:4px}
    .appt-main strong{color:var(--ink);font-size:15px}
    .appt-main span,.appt-main small{color:var(--muted);font-size:13px}
    .status{border-radius:999px;background:var(--mint);padding:6px 14px;color:var(--teal-strong);font-size:12px;font-weight:600;white-space:nowrap}
    @media(max-width:700px){.form form{grid-template-columns:1fr}.wide{grid-column:auto}.form-actions{flex-direction:column-reverse;align-items:stretch}.calendar,.month-view{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `]
})
export class AppointmentsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly notices = inject(NotificationService);
  private readonly exports = inject(DataExportService);

  readonly patients = signal<Lookup[]>([]);
  readonly doctors = signal<Lookup[]>([]);
  readonly nurses = signal<NurseLookup[]>([]);
  readonly appointments = signal<Appointment[]>([]);
  readonly loading = signal(false);
  readonly loadingLookups = signal(false);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly loadError = signal('');
  readonly lookupError = signal('');
  readonly viewMode = signal<'list' | 'day' | 'week' | 'month'>('list');
  readonly selectedDate = signal(new Date());
  readonly today = new Date();
  readonly minDateTime = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  readonly dateValue = computed(() => {
    const d = this.selectedDate();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  });

  readonly calendarDays = computed(() => {
    const d = this.selectedDate();
    const mode = this.viewMode();
    if (mode === 'day') return [new Date(d)];
    if (mode === 'week') {
      const start = new Date(d);
      start.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
    }
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    first.setDate(1 - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  });

  readonly form = this.fb.group({
    patientId: this.fb.nonNullable.control('', Validators.required),
    doctorId: this.fb.nonNullable.control('', Validators.required),
    startsAt: this.fb.nonNullable.control('', Validators.required),
    endsAt: this.fb.nonNullable.control('', Validators.required),
    reason: this.fb.nonNullable.control(''),
    assignedNurseUserId: this.fb.control<number | null>(null)
  }, { validators: appointmentRangeValidator });

  ngOnInit(): void {
    this.loadLookups();
    this.load();
  }

  loadLookups(): void {
    this.loadingLookups.set(true);
    this.lookupError.set('');
    forkJoin({
      patients: this.http.get<{ items?: Lookup[]; Items?: Lookup[] }>(`${environment.apiUrl}/patients`, { params: { page: 1, pageSize: 100 } }),
      doctors: this.http.get<Lookup[]>(`${environment.apiUrl}/doctors`),
      nurses: this.http.get<NurseLookup[]>(`${environment.apiUrl}/staff-directory/nurses`)
    })
      .pipe(finalize(() => this.loadingLookups.set(false)))
      .subscribe({
        next: x => {
          this.patients.set(x.patients.items ?? x.patients.Items ?? []);
          this.doctors.set(x.doctors);
          this.nurses.set(x.nurses);
        },
        error: e => this.lookupError.set(this.notices.errorMessage(e, 'Could not load booking options.'))
      });
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    const range = this.range();
    const params = { page: 1, pageSize: 100, ...(range ? { from: range.from.toISOString(), to: range.to.toISOString() } : {}) };
    this.http.get<{ items?: Appointment[]; Items?: Appointment[] }>(`${environment.apiUrl}/appointments`, { params })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: x => this.appointments.set(x.items ?? x.Items ?? []),
        error: e => this.loadError.set(this.notices.errorMessage(e, 'Could not load appointments.'))
      });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const value = this.form.getRawValue();
    this.http.post<Appointment>(`${environment.apiUrl}/appointments`, {
      ...value,
      patientId: +value.patientId,
      doctorId: +value.doctorId,
      assignedNurseUserId: value.assignedNurseUserId || null,
      startsAt: new Date(value.startsAt).toISOString(),
      endsAt: new Date(value.endsAt).toISOString()
    })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: created => {
          if (created?.id) this.appointments.update(list => [created, ...list]);
          else this.load();
          this.showForm.set(false);
          this.form.reset();
          this.notices.success('Appointment booked successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not book appointment.'))
      });
  }

  setView(mode: 'list' | 'day' | 'week' | 'month'): void {
    this.viewMode.set(mode);
    this.load();
  }

  selectDate(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) this.selectedDate.set(new Date(`${value}T12:00:00`));
    this.load();
  }

  moveDate(amount: number): void {
    const d = this.selectedDate();
    const mode = this.viewMode();
    this.selectedDate.set(new Date(d.getFullYear(), d.getMonth() + (mode === 'month' ? amount : 0), d.getDate() + (mode === 'month' ? 0 : amount * (mode === 'week' ? 7 : 1))));
    this.load();
  }

  appointmentsFor(day: Date): Appointment[] {
    return this.appointments().filter(a => new Date(a.startsAt).toDateString() === day.toDateString());
  }

  sameDay(a: Date, b: Date): boolean { return a.toDateString() === b.toDateString(); }

  private range(): { from: Date; to: Date } | null {
    if (this.viewMode() === 'list') return null;
    const days = this.calendarDays();
    const from = new Date(days[0]);
    from.setHours(0, 0, 0, 0);
    const to = new Date(days[days.length - 1]);
    to.setDate(to.getDate() + 1);
    to.setHours(0, 0, 0, 0);
    return { from, to };
  }

  export(format: 'xls' | 'pdf'): void {
    const rows = this.appointments().map(item => [item.patientName, item.doctorName, new Date(item.startsAt).toLocaleString(), new Date(item.endsAt).toLocaleString(), item.status, item.reason ?? '']);
    if (format === 'xls') this.exports.excel('Appointments', ['Patient', 'Doctor', 'Start', 'End', 'Status', 'Reason'], rows);
    else this.exports.pdf('Appointments', ['Patient', 'Doctor', 'Start', 'End', 'Status', 'Reason'], rows);
  }
}

export const appointmentRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const start = control.get('startsAt')?.value as string | undefined;
  const end = control.get('endsAt')?.value as string | undefined;
  if (!start || !end) return null;
  if (new Date(start) <= new Date()) return { startInPast: true };
  return new Date(end) <= new Date(start) ? { endBeforeStart: true } : null;
};
