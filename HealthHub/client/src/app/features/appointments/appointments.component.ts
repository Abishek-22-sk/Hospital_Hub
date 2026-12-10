import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { environment } from '../../../environments/environment';

interface Lookup { id: number; name: string; }
interface Appointment { id: number; patientName: string; doctorName: string; startsAt: string; endsAt: string; status: string; reason?: string; }
@Component({ selector: 'app-appointments', standalone: true, imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule, MatSnackBarModule], template: `
  <header><div><h1>Appointments</h1><p>Schedule and track patient visits</p></div><button mat-flat-button color="primary" (click)="showForm = !showForm">{{ showForm ? 'Close' : 'Book appointment' }}</button></header>
  @if(showForm){<mat-card class="form"><form [formGroup]="form" (ngSubmit)="save()">
    <label>Patient<select formControlName="patientId"><option value="">Select a patient</option>@for(p of patients;track p.id){<option [value]="p.id">{{ p.name }}</option>}</select></label>
    <label>Doctor<select formControlName="doctorId"><option value="">Select a doctor</option>@for(d of doctors;track d.id){<option [value]="d.id">{{ d.name }}</option>}</select></label>
    <mat-form-field appearance="outline"><mat-label>Starts at</mat-label><input matInput type="datetime-local" formControlName="startsAt"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Ends at</mat-label><input matInput type="datetime-local" formControlName="endsAt"></mat-form-field>
    <mat-form-field appearance="outline" class="wide"><mat-label>Reason for visit</mat-label><input matInput formControlName="reason"></mat-form-field>
    <button mat-flat-button color="primary" [disabled]="form.invalid || saving">Save appointment</button>
  </form></mat-card>}
  <section class="list">@if(loading){<mat-spinner diameter="32"/>}@else if(!appointments.length){<mat-card class="empty">No appointments scheduled.</mat-card>}@else{@for(a of appointments;track a.id){<mat-card class="appointment"><div><strong>{{ a.patientName }}</strong><span>with {{ a.doctorName }}</span><small>{{ a.startsAt | date:'medium' }}</small></div><span class="status">{{ a.status }}</span></mat-card>}}</section>
  `, styles: [`header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}h1{font-size:28px;margin:0 0 6px}p{margin:0;color:#6a7894}.form{padding:20px;margin-bottom:18px;border-radius:14px}.form form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:center}.form mat-form-field{width:100%}.form label{display:grid;gap:7px;font-size:13px;color:#596983}.form select{height:56px;padding:0 12px;border:1px solid #aab3c3;border-radius:5px;background:white;font:inherit;color:#16223b}.wide{grid-column:span 2}.list{display:grid;gap:10px}.appointment{display:flex;justify-content:space-between;align-items:center;padding:18px 22px;border-radius:12px}.appointment div{display:grid;gap:5px}.appointment span,.appointment small{color:#6a7894}.status{border-radius:20px;background:#edf2ff;padding:6px 12px;color:#315ec8!important}.empty{padding:22px;text-align:center}@media(max-width:700px){header{align-items:flex-start;gap:12px;flex-direction:column}.form form{grid-template-columns:1fr}.wide{grid-column:auto}}`] })
export class AppointmentsComponent implements OnInit {
  private readonly http = inject(HttpClient); private readonly fb = inject(FormBuilder); private readonly snack = inject(MatSnackBar);
  patients: Lookup[] = []; doctors: Lookup[] = []; appointments: Appointment[] = []; loading = true; saving = false; showForm = false;
  readonly form = this.fb.nonNullable.group({ patientId: ['', Validators.required], doctorId: ['', Validators.required], startsAt: ['', Validators.required], endsAt: ['', Validators.required], reason: [''] });
  ngOnInit(): void {
    this.http.get<{items: Lookup[]}>(`${environment.apiUrl}/patients`, {params:{page:1,pageSize:100}}).subscribe(x=>this.patients=x.items);
    this.http.get<Lookup[]>(`${environment.apiUrl}/doctors`).subscribe(x=>this.doctors=x);
    this.load();
  }
  load(): void { this.http.get<{items: Appointment[]}>(`${environment.apiUrl}/appointments`).subscribe({next:x=>{this.appointments=x.items;this.loading=false;},error:()=>this.loading=false}); }
  save(): void {
    if(this.form.invalid)return; this.saving=true; const value=this.form.getRawValue();
    this.http.post(`${environment.apiUrl}/appointments`,{...value,patientId:+value.patientId,doctorId:+value.doctorId,startsAt:new Date(value.startsAt).toISOString(),endsAt:new Date(value.endsAt).toISOString()})
      .subscribe({next:()=>{this.saving=false;this.showForm=false;this.form.reset();this.snack.open('Appointment booked','Dismiss',{duration:2500});this.load();},error:e=>{this.saving=false;this.snack.open(e.error?.title??'Could not book appointment','Dismiss',{duration:3500});}});
  }
}
