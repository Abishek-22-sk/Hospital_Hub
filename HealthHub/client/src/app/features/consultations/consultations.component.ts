import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

interface Appointment { id: number; patientName: string; doctorName: string; startsAt: string; status: string; }
@Component({ selector:'app-consultations',standalone:true,imports:[CommonModule,ReactiveFormsModule,MatButtonModule,MatCardModule,MatFormFieldModule,MatInputModule],template:`
  <h1>Consultation</h1><p class="sub">Record diagnosis, notes, vitals, and prescriptions</p>
  <mat-card class="panel"><form [formGroup]="form" (ngSubmit)="save()">
    <label>Appointment<select formControlName="appointmentId"><option value="">Select a visit</option>@for(a of appointments;track a.id){<option [value]="a.id">{{ a.patientName }} · {{ a.doctorName }} · {{ a.startsAt | date:'short' }}</option>}</select></label>
    <mat-form-field appearance="outline"><mat-label>Diagnosis</mat-label><input matInput formControlName="diagnosis"></mat-form-field>
    <mat-form-field appearance="outline" class="wide"><mat-label>Clinical notes</mat-label><textarea matInput rows="4" formControlName="notes"></textarea></mat-form-field>
    <h2>Vitals</h2><div class="vitals"><mat-form-field appearance="outline"><mat-label>Blood pressure</mat-label><input matInput formControlName="bloodPressure"></mat-form-field><mat-form-field appearance="outline"><mat-label>Temperature</mat-label><input matInput formControlName="temperature"></mat-form-field><mat-form-field appearance="outline"><mat-label>Pulse</mat-label><input matInput formControlName="pulse"></mat-form-field></div>
    <h2>Prescription (optional)</h2><div class="vitals"><mat-form-field appearance="outline"><mat-label>Medicine</mat-label><input matInput formControlName="medicine"></mat-form-field><mat-form-field appearance="outline"><mat-label>Dose</mat-label><input matInput formControlName="dose"></mat-form-field><mat-form-field appearance="outline"><mat-label>Frequency</mat-label><input matInput formControlName="frequency"></mat-form-field><mat-form-field appearance="outline"><mat-label>Duration</mat-label><input matInput formControlName="duration"></mat-form-field></div>
    <button mat-flat-button color="primary" [disabled]="form.invalid||saving">Save consultation</button>
  </form></mat-card>`,styles:[`h1{font-size:28px;margin:0 0 6px}.sub{color:#6a7894;margin:0 0 18px}.panel{padding:22px;border-radius:14px}form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}label{display:grid;gap:8px;font-size:13px;color:#596983}select{height:56px;border:1px solid #aab3c3;border-radius:5px;background:white;padding:0 12px;font:inherit}.wide{grid-column:span 2}h2{grid-column:span 2;font-size:17px;margin:4px 0}.vitals{grid-column:span 2;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.vitals mat-form-field{width:100%}button{justify-self:start}@media(max-width:700px){form{grid-template-columns:1fr}.wide,.vitals,h2{grid-column:auto}.vitals{grid-template-columns:repeat(2,1fr)}}`]})
export class ConsultationsComponent implements OnInit{
  private readonly http=inject(HttpClient);private readonly fb=inject(FormBuilder);private readonly notices=inject(NotificationService);appointments:Appointment[]=[];saving=false;loading=true;
  readonly form=this.fb.nonNullable.group({appointmentId:['',Validators.required],diagnosis:[''],notes:[''],bloodPressure:[''],temperature:[''],pulse:[''],medicine:[''],dose:[''],frequency:[''],duration:['']});
  ngOnInit():void{this.http.get<{items:Appointment[]}>(`${environment.apiUrl}/appointments`,{params:{page:1,pageSize:100}}).pipe(finalize(()=>this.loading=false)).subscribe({next:x=>this.appointments=x.items.filter(a=>a.status!=='Cancelled'&&a.status!=='NoShow'),error:e=>this.notices.error(this.notices.errorMessage(e,'Could not load appointments.'))});}
  save():void{if(this.form.invalid)return;this.saving=true;const v=this.form.getRawValue();const prescriptions=v.medicine.trim()?[{medicine:v.medicine,dose:v.dose,frequency:v.frequency,duration:v.duration}]:[];const vitals={...(v.bloodPressure?{'Blood pressure':v.bloodPressure}:{}),...(v.temperature?{Temperature:v.temperature}:{}),...(v.pulse?{Pulse:v.pulse}:{})};
    this.http.post(`${environment.apiUrl}/consultations`,{appointmentId:+v.appointmentId,diagnosis:v.diagnosis,notes:v.notes,vitals:Object.keys(vitals).length?vitals:null,prescriptions}).pipe(finalize(()=>this.saving=false)).subscribe({next:()=>{this.notices.success('Consultation saved successfully');this.form.reset();},error:e=>this.notices.error(this.notices.errorMessage(e,'Could not save consultation.'))});}
}
