import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { environment } from '../../environments/environment';
import { NotificationService } from '../core/services/notification.service';

interface Visit { id:number; patientId:number; patientName:string; doctorName:string; startsAt:string; status:string; }
@Component({ selector:'app-nursing', standalone:true, imports:[CommonModule,FormsModule,DatePipe,MatButtonModule,MatCardModule,MatFormFieldModule,MatInputModule], template:`
  <header><div><span class="eyebrow">NURSING</span><h1>Patient vitals</h1><p>Record observations for visits assigned to you.</p></div><button mat-stroked-button color="primary" (click)="load()">Refresh</button></header>
  @if(loading){<mat-card class="state">Loading assigned visits…</mat-card>}
  @else if(error){<mat-card class="state error">{{error}}<button mat-stroked-button color="primary" (click)="load()">Retry</button></mat-card>}
  @else if(!visits.length){<mat-card class="state">No visits are assigned to you yet. Ask reception to assign a nurse when booking.</mat-card>}
  @else {<div class="layout"><mat-card class="visit-list"><h2>Assigned visits</h2>@for(visit of visits;track visit.id){<button class="visit" [class.selected]="selected?.id===visit.id" (click)="select(visit)"><strong>{{visit.patientName}}</strong><span>{{visit.startsAt|date:'medium'}}</span><small>{{visit.doctorName}} · {{visit.status}}</small></button>}</mat-card>
    <mat-card class="form-card">@if(selected){<h2>{{selected.patientName}}</h2><p>Appointment {{selected.startsAt|date:'medium'}} · {{selected.doctorName}}</p><form (ngSubmit)="save()"><mat-form-field appearance="outline"><mat-label>Blood pressure</mat-label><input matInput [(ngModel)]="vitals.bloodPressure" name="bloodPressure" placeholder="120/80"></mat-form-field><mat-form-field appearance="outline"><mat-label>Temperature (°C)</mat-label><input matInput type="number" step="0.1" min="25" max="45" [(ngModel)]="vitals.temperatureCelsius" name="temperature"></mat-form-field><mat-form-field appearance="outline"><mat-label>Pulse (bpm)</mat-label><input matInput type="number" min="20" max="250" [(ngModel)]="vitals.pulseBpm" name="pulse"></mat-form-field><mat-form-field appearance="outline"><mat-label>Weight (kg)</mat-label><input matInput type="number" step="0.1" min="0.2" [(ngModel)]="vitals.weightKg" name="weight"></mat-form-field><mat-form-field appearance="outline"><mat-label>Height (cm)</mat-label><input matInput type="number" step="0.1" min="20" [(ngModel)]="vitals.heightCm" name="height"></mat-form-field><mat-form-field appearance="outline" class="wide"><mat-label>Preliminary assessment notes</mat-label><textarea matInput rows="3" maxlength="2000" [(ngModel)]="vitals.assessmentNotes" name="notes"></textarea></mat-form-field><button mat-flat-button color="primary" [disabled]="saving">{{saving?'Saving…':'Submit vitals to doctor'}}</button></form>}</mat-card></div>}
  `, styles:[`header{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.eyebrow{font-size:11px;letter-spacing:.13em;color:var(--accent-strong);font-weight:700}h1{margin:5px 0;font-size:28px}header p,.form-card>p{margin:0;color:var(--muted)}.layout{display:grid;grid-template-columns:minmax(240px,.8fr) minmax(0,1.5fr);gap:16px}.visit-list,.form-card{padding:20px;border-radius:14px}.visit-list h2,.form-card h2{margin:0 0 14px;font-size:17px}.visit{display:grid;width:100%;text-align:left;gap:5px;padding:12px;border:0;border-bottom:1px solid var(--border);background:transparent;color:var(--ink);cursor:pointer}.visit span,.visit small{font-size:12px;color:var(--muted)}.visit.selected{background:var(--mint);border-radius:9px}.form-card form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:18px}.form-card mat-form-field{width:100%}.wide{grid-column:1/-1}.state{padding:28px;display:grid;justify-items:center;gap:12px}.error{color:var(--danger)}@media(max-width:750px){.layout{grid-template-columns:1fr}.form-card form{grid-template-columns:1fr}.wide{grid-column:auto}header{align-items:flex-start;gap:12px;flex-direction:column}}`]})
export class NursingComponent implements OnInit {
  private readonly http=inject(HttpClient); private readonly notices=inject(NotificationService);
  visits:Visit[]=[]; selected?:Visit; loading=true; saving=false; error='';
  vitals:{bloodPressure:string;temperatureCelsius:number|null;pulseBpm:number|null;weightKg:number|null;heightCm:number|null;assessmentNotes:string}={bloodPressure:'',temperatureCelsius:null,pulseBpm:null,weightKg:null,heightCm:null,assessmentNotes:''};
  ngOnInit():void{this.load();}
  load():void{this.loading=true;this.error='';this.http.get<Visit[]>(`${environment.apiUrl}/nursing/appointments`).pipe(finalize(()=>this.loading=false)).subscribe({next:rows=>{this.visits=rows;this.selected=rows[0];},error:e=>{this.visits=[];this.error=this.notices.errorMessage(e,'Could not load assigned visits.');}});}
  select(visit:Visit):void{this.selected=visit;this.vitals={bloodPressure:'',temperatureCelsius:null,pulseBpm:null,weightKg:null,heightCm:null,assessmentNotes:''};}
  save():void{if(!this.selected)return;this.saving=true;this.http.post(`${environment.apiUrl}/nursing/vitals`,{...this.vitals,appointmentId:this.selected.id}).pipe(finalize(()=>this.saving=false)).subscribe({next:()=>{this.notices.success('Vitals submitted to the doctor');this.select(this.selected!);},error:e=>this.notices.error(this.notices.errorMessage(e,'Could not save vitals.'))});}
}
