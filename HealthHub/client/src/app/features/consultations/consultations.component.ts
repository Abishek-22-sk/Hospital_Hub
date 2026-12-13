import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

interface Appointment { id: number; patientId: number; patientName: string; doctorName: string; startsAt: string; status: string; }
interface PrescriptionDraft { medicine: string; genericName: string; strength: string; dose: string; frequency: string; duration: string; quantity: number; route: string; foodInstruction: string; instructions: string; }

@Component({
  selector: 'app-consultations',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">CLINICAL NOTES</span>
        <h1>Consultation</h1>
        <p>Review patient history and record today's diagnosis, vitals, tests, and prescription.</p>
      </div>
      @if (loading()) { <span class="sync-pill">Syncing…</span> }
    </header>
    @if (loadError()) {
      <div class="inline-banner"><span>{{ loadError() }}</span><button mat-stroked-button color="primary" (click)="loadAppointments()">Retry</button></div>
    }
    <mat-card class="panel">
      <form [formGroup]="form" (ngSubmit)="save()">
        <mat-form-field appearance="outline">
          <mat-label>Appointment *</mat-label>
          <mat-select formControlName="appointmentId" (selectionChange)="loadHistory($event.value)">
            <mat-option value="">Select a visit</mat-option>
            @for (a of appointments(); track a.id) {
              <mat-option [value]="a.id">{{ a.patientName }} · {{ a.doctorName }} · {{ a.startsAt | date:'short' }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Diagnosis</mat-label><input matInput formControlName="diagnosis"></mat-form-field>
        @if (historyLoading()) {
          <p class="wide muted">Loading patient history…</p>
        } @else if (history(); as h) {
          <details class="wide history">
            <summary>Patient history · {{ h.patient.mrn }} · {{ h.patient.name }}</summary>
            <p><b>Allergies:</b> {{ h.patient.allergies || 'None recorded' }}</p>
            @for (visit of h.visits; track visit.appointmentId) {
              <article>
                <b>{{ visit.startsAt | date:'medium' }} · Dr. {{ visit.doctor }} · {{ visit.status }}</b>
                <p>{{ visit.diagnosis || 'No diagnosis' }} — {{ visit.notes || 'No notes' }}</p>
                @for (rx of visit.prescriptions; track rx.id) {
                  <small>{{ rx.medicine }} · {{ rx.dose }} · {{ rx.frequency }} · {{ rx.duration }}</small>
                }
              </article>
            }
            @for (vital of h.vitals; track vital.recordedAt) {
              <article>
                <b>Nurse vitals · {{ vital.recordedAt | date:'short' }}</b>
                <p>BP {{ vital.bloodPressure || '—' }} · Temp {{ vital.temperatureCelsius ?? '—' }} °C · Pulse {{ vital.pulseBpm ?? '—' }} · Weight {{ vital.weightKg ?? '—' }} kg · Height {{ vital.heightCm ?? '—' }} cm</p>
                <small>{{ vital.assessmentNotes }}</small>
              </article>
            }
            @for (lab of h.laboratoryResults; track lab.testName + lab.orderedAt) {
              <article><b>{{ lab.testName }} · {{ lab.status }}</b><p>{{ lab.result || 'Result pending' }}</p></article>
            }
          </details>
        }
        <mat-form-field appearance="outline" class="wide"><mat-label>Clinical notes</mat-label><textarea matInput rows="4" formControlName="notes"></textarea></mat-form-field>
        <h2>Vitals</h2>
        <div class="vitals">
          <mat-form-field appearance="outline"><mat-label>Blood pressure</mat-label><input matInput formControlName="bloodPressure" placeholder="120/80"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Temperature (°C)</mat-label><input matInput formControlName="temperature"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Pulse (bpm)</mat-label><input matInput formControlName="pulse"></mat-form-field>
        </div>
        <h2>Prescription · {{ medicines().length }} medicine(s)</h2>
        @for (med of medicines(); track $index; let i = $index) {
          <div class="medicine-row">
            <mat-form-field appearance="outline"><mat-label>Medicine</mat-label><input matInput [(ngModel)]="med.medicine" [ngModelOptions]="{standalone:true}" [name]="'med'+i"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Generic name</mat-label><input matInput [(ngModel)]="med.genericName" [ngModelOptions]="{standalone:true}" [name]="'generic'+i"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Strength</mat-label><input matInput [(ngModel)]="med.strength" [ngModelOptions]="{standalone:true}" [name]="'strength'+i"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Dosage</mat-label><input matInput [(ngModel)]="med.dose" [ngModelOptions]="{standalone:true}" [name]="'dose'+i"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Frequency</mat-label><input matInput [(ngModel)]="med.frequency" [ngModelOptions]="{standalone:true}" [name]="'frequency'+i"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Duration</mat-label><input matInput [(ngModel)]="med.duration" [ngModelOptions]="{standalone:true}" [name]="'duration'+i"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Quantity</mat-label><input matInput type="number" min="1" [(ngModel)]="med.quantity" [ngModelOptions]="{standalone:true}" [name]="'quantity'+i"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Route</mat-label><input matInput [(ngModel)]="med.route" [ngModelOptions]="{standalone:true}" [name]="'route'+i" placeholder="Oral"></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Food instruction</mat-label><input matInput [(ngModel)]="med.foodInstruction" [ngModelOptions]="{standalone:true}" [name]="'food'+i" placeholder="After food"></mat-form-field>
            <mat-form-field appearance="outline" class="med-wide"><mat-label>Additional instructions</mat-label><input matInput [(ngModel)]="med.instructions" [ngModelOptions]="{standalone:true}" [name]="'instructions'+i"></mat-form-field>
            @if (medicines().length > 1) {
              <div class="med-remove"><button mat-button color="warn" type="button" (click)="removeMedicine(i)">Remove medicine</button></div>
            }
          </div>
        }
        <div class="rx-footer wide">
          <button mat-stroked-button type="button" (click)="addMedicine()"><mat-icon aria-hidden="true">add</mat-icon>Add another medicine</button>
          <label class="sign"><input type="checkbox" [(ngModel)]="finalizePrescription" [ngModelOptions]="{standalone:true}" name="finalize"> Sign prescription and send it to pharmacy</label>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">{{ saving() ? 'Saving…' : 'Complete consultation' }}</button>
        </div>
      </form>
    </mat-card>

    <mat-card class="panel lab-order">
      <h2>Request laboratory test</h2>
      <form (ngSubmit)="orderLab()">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Test name</mat-label><input matInput [(ngModel)]="labTestName" name="labTestName" required></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Instructions</mat-label><input matInput [(ngModel)]="labInstructions" name="labInstructions"></mat-form-field>
        <button mat-flat-button color="primary" [disabled]="!form.controls.appointmentId.value || !labTestName">Create lab order</button>
      </form>
    </mat-card>
  `,
  styles: [`
    h1{font-size:30px;color:var(--ink);margin:6px 0 4px;letter-spacing:-.03em}
    .page-heading p,.muted{color:var(--muted);margin:0;font-size:14px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px;background:var(--surface)}
    .panel{padding:24px!important;margin-bottom:18px}
    form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px;color:var(--ink)}
    form>mat-form-field{width:100%}
    .wide{grid-column:span 2}
    form h2,.lab-order h2{grid-column:span 2;font-size:16px;margin:8px 0 4px;color:var(--ink)}
    .vitals{grid-column:span 2;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    .vitals mat-form-field{width:100%}
    .medicine-row{grid-column:span 2;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:16px;border:1px solid var(--border);border-radius:12px;background:var(--surface-subtle)}
    .medicine-row mat-form-field{width:100%}
    .med-wide{grid-column:1/-1}
    .med-remove{grid-column:1/-1;display:flex;justify-content:flex-end}
    .history{grid-column:span 2;padding:16px;border:1px solid var(--border);border-radius:12px;background:var(--surface-subtle)}
    .history summary{cursor:pointer;font-weight:600;color:var(--teal-strong)}
    .history article{padding:10px 0;border-top:1px solid var(--border);margin-top:8px}
    .history p{margin:4px 0;color:var(--muted)}
    .history small{display:block;color:var(--muted)}
    .rx-footer{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-top:12px;border-top:1px solid var(--border)}
    .sign{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--ink)}
    .sign input{accent-color:var(--accent-strong)}
    .lab-order h2{margin:0 0 14px}
    .lab-order form{grid-template-columns:1fr 1fr auto;align-items:center}
    .lab-order button{height:48px}
    @media(max-width:750px){form{grid-template-columns:1fr}.wide,form h2,.vitals,.medicine-row,.history{grid-column:auto}.vitals,.medicine-row{grid-template-columns:1fr}.lab-order form{grid-template-columns:1fr}}
  `]
})
export class ConsultationsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly notices = inject(NotificationService);

  readonly appointments = signal<Appointment[]>([]);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly historyLoading = signal(false);
  readonly history = signal<any>(undefined);
  readonly medicines = signal<PrescriptionDraft[]>([emptyPrescription()]);
  finalizePrescription = true;
  labTestName = '';
  labInstructions = '';

  readonly form = this.fb.nonNullable.group({
    appointmentId: ['', Validators.required],
    diagnosis: [''],
    notes: [''],
    bloodPressure: [''],
    temperature: [''],
    pulse: ['']
  });

  ngOnInit(): void { this.loadAppointments(); }

  loadAppointments(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.http.get<{ items?: Appointment[]; Items?: Appointment[] }>(`${environment.apiUrl}/appointments`, { params: { page: 1, pageSize: 100 } })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: r => this.appointments.set((r.items ?? r.Items ?? []).filter(a => a.status !== 'Cancelled' && a.status !== 'NoShow')),
        error: e => this.loadError.set(this.notices.errorMessage(e, 'Could not load appointments.'))
      });
  }

  loadHistory(id: number): void {
    const appointment = this.appointments().find(x => x.id === +id);
    if (!appointment) return;
    this.historyLoading.set(true);
    this.http.get(`${environment.apiUrl}/patients/${appointment.patientId}/medical-record`)
      .pipe(finalize(() => this.historyLoading.set(false)))
      .subscribe({
        next: r => this.history.set(r),
        error: e => {
          this.history.set(undefined);
          this.notices.error(this.notices.errorMessage(e, 'Could not load patient history.'));
        }
      });
  }

  addMedicine(): void { this.medicines.update(list => [...list, emptyPrescription()]); }
  removeMedicine(index: number): void { this.medicines.update(list => list.filter((_, i) => i !== index)); }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const prescriptions = this.medicines().filter(m => m.medicine.trim()).map(m => ({ ...m, quantity: +m.quantity }));
    if (prescriptions.some(m => !m.dose || !m.frequency || !m.duration || m.quantity < 1)) {
      this.notices.warn('Complete dosage, frequency, duration, and positive quantity for each medicine.');
      return;
    }
    this.saving.set(true);
    const vitals = {
      ...(v.bloodPressure ? { 'Blood pressure': v.bloodPressure } : {}),
      ...(v.temperature ? { Temperature: v.temperature } : {}),
      ...(v.pulse ? { Pulse: v.pulse } : {})
    };
    this.http.post(`${environment.apiUrl}/consultations`, {
      appointmentId: +v.appointmentId,
      diagnosis: v.diagnosis,
      notes: v.notes,
      vitals: Object.keys(vitals).length ? vitals : null,
      prescriptions,
      finalizePrescription: this.finalizePrescription
    })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.notices.success(this.finalizePrescription ? 'Consultation completed and prescription sent to pharmacy' : 'Consultation saved; prescription remains a draft');
          this.form.reset();
          this.medicines.set([emptyPrescription()]);
          this.finalizePrescription = true;
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not save consultation.'))
      });
  }

  orderLab(): void {
    const appointmentId = +this.form.controls.appointmentId.value;
    if (!appointmentId || !this.labTestName.trim()) return;
    this.http.post(`${environment.apiUrl}/laboratory/orders`, { appointmentId, testName: this.labTestName, instructions: this.labInstructions })
      .subscribe({
        next: () => {
          this.notices.success('Laboratory test ordered');
          this.labTestName = '';
          this.labInstructions = '';
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not order laboratory test.'))
      });
  }
}

function emptyPrescription(): PrescriptionDraft {
  return { medicine: '', genericName: '', strength: '', dose: '', frequency: '', duration: '', quantity: 1, route: '', foodInstruction: '', instructions: '' };
}
