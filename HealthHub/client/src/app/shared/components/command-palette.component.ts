import { Component, HostListener, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, finalize, forkJoin, Observable, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

interface Page<T> { items?: T[]; Items?: T[]; }
interface PatientHit { id: number; name: string; mrn: string; }
interface DoctorHit { id: number; name: string; specialization: string; }
interface AppointmentHit { id: number; patientName: string; doctorName: string; startsAt: string; }
interface Hit { title: string; detail: string; path: string; }

@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [MatIconModule],
  template: `
    @if (open()) {
      <div class="scrim" (click)="close()">
        <section class="palette" (click)="$event.stopPropagation()">
          <div class="searchbox">
            <mat-icon aria-hidden="true">search</mat-icon>
            <input #query autofocus placeholder="Search patients, doctors, appointments…" [value]="term()" (input)="search($any($event.target).value)" (keydown.escape)="close()">
            <kbd>ESC</kbd>
          </div>
          @if (loading()) {
            <p class="hint">Searching…</p>
          } @else if (term().length > 1 && !hits().length) {
            <p class="hint">No matching records.</p>
          } @else {
            <div class="hits">
              @for (hit of hits(); track hit.title + hit.path) {
                <button (click)="go(hit)">
                  <span class="hit-icon"><mat-icon aria-hidden="true">{{ hit.path.includes('patients') ? 'person' : hit.path.includes('doctors') ? 'medical_services' : 'event' }}</mat-icon></span>
                  <span><strong>{{ hit.title }}</strong><small>{{ hit.detail }}</small></span>
                  <mat-icon class="arrow" aria-hidden="true">north_west</mat-icon>
                </button>
              }
            </div>
          }
          <footer><span>Search across patient, doctor and appointment records</span><kbd>CTRL K</kbd></footer>
        </section>
      </div>
    }
  `,
  styles: [`
    .scrim{position:fixed;inset:0;z-index:1000;background:rgba(8,22,28,.65);backdrop-filter:blur(4px);display:flex;justify-content:center;align-items:flex-start;padding:12vh 16px}
    .palette{width:min(680px,100%);background:var(--surface);color:var(--ink);border:1px solid var(--border);border-radius:18px;box-shadow:var(--shadow-card);overflow:hidden}
    .searchbox{height:64px;display:flex;align-items:center;gap:14px;padding:0 20px;border-bottom:1px solid var(--border)}
    .searchbox mat-icon{color:var(--accent-strong)}
    input{border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:16px;flex:1;min-width:0}
    kbd{padding:4px 7px;border:1px solid var(--border);border-radius:6px;color:var(--muted);font-size:10px;background:var(--surface-subtle)}
    .hint{padding:24px;color:var(--muted);text-align:center;margin:0}
    .hits{max-height:52vh;overflow:auto;padding:8px}
    .hits button{width:100%;display:flex;align-items:center;gap:12px;text-align:left;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:var(--ink);cursor:pointer}
    .hits button:hover{background:var(--hover-bg)}
    .hit-icon{width:38px;height:38px;display:grid;place-items:center;background:var(--mint);border-radius:10px;color:var(--teal-strong);flex:none}
    .hits strong,.hits small{display:block}
    .hits small{color:var(--muted);margin-top:3px}
    .arrow{margin-left:auto;color:var(--muted);font-size:17px}
    footer{padding:12px 18px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--muted);font-size:11px;background:var(--surface-subtle)}
  `]
})
export class CommandPaletteComponent {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly notices = inject(NotificationService);

  readonly open = signal(false);
  readonly term = signal('');
  readonly loading = signal(false);
  readonly hits = signal<Hit[]>([]);
  private timer?: ReturnType<typeof setTimeout>;

  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.openPalette();
    }
    if (event.key === 'Escape') this.close();
  }

  openPalette(): void {
    this.open.set(true);
    setTimeout(() => document.querySelector<HTMLInputElement>('.searchbox input')?.focus());
  }

  close(): void {
    this.open.set(false);
    this.term.set('');
    this.hits.set([]);
  }

  search(value: string): void {
    this.term.set(value);
    clearTimeout(this.timer);
    if (value.trim().length < 2) {
      this.hits.set([]);
      return;
    }
    this.timer = setTimeout(() => this.runSearch(value.trim()), 220);
  }

  private safeGet<T>(url: string, params: Record<string, string | number>): Observable<Page<T>> {
    return this.http.get<Page<T>>(url, { params }).pipe(catchError(() => of<Page<T>>({ items: [] })));
  }

  private runSearch(value: string): void {
    this.loading.set(true);
    forkJoin({
      patients: this.safeGet<PatientHit>(`${environment.apiUrl}/patients`, { search: value, pageSize: 6 }),
      doctors: this.safeGet<DoctorHit>(`${environment.apiUrl}/doctors`, { search: value, pageSize: 6 }),
      appointments: this.safeGet<AppointmentHit>(`${environment.apiUrl}/appointments`, { pageSize: 100 })
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: result => {
          const patients = result.patients.items ?? result.patients.Items ?? [];
          const doctors = result.doctors.items ?? result.doctors.Items ?? [];
          const appointments = result.appointments.items ?? result.appointments.Items ?? [];
          this.hits.set([
            ...patients.map(x => ({ title: x.name, detail: `Patient · ${x.mrn}`, path: '/patients' })),
            ...doctors.map(x => ({ title: x.name, detail: `Doctor · ${x.specialization}`, path: '/doctors' })),
            ...appointments
              .filter(x => `${x.patientName} ${x.doctorName}`.toLowerCase().includes(value.toLowerCase()))
              .slice(0, 5)
              .map(x => ({ title: `${x.patientName} · Dr. ${x.doctorName}`, detail: `Appointment · ${new Date(x.startsAt).toLocaleString()}`, path: '/appointments' }))
          ]);
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Search failed.'))
      });
  }

  go(hit: Hit): void {
    this.close();
    void this.router.navigate([hit.path]);
  }
}
