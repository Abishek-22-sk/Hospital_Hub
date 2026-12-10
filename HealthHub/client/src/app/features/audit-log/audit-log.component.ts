import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

interface AuditEntry { id:number; actor:string; action:string; entityName:string; entityId:number; changedFieldsJson:string; changedAt:string; }
@Component({
  selector:'app-audit-log',standalone:true,imports:[CommonModule,MatButtonModule,MatCardModule,MatIconModule,MatTableModule],
  template:`<header><div><span class="eyebrow">ADMINISTRATION</span><h1>Audit log</h1><p>Recent changes made in the workspace.</p></div></header><mat-card>@if(loading){<div class="skeleton"></div>}@else if(error){<div class="empty"><p>{{error}}</p><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>}@else if(!entries.length){<div class="empty"><mat-icon>history</mat-icon><h2>No changes recorded yet</h2></div>}@else{<div class="table-scroll"><table mat-table [dataSource]="entries"><ng-container matColumnDef="when"><th mat-header-cell *matHeaderCellDef>When</th><td mat-cell *matCellDef="let row">{{row.changedAt|date:'medium'}}</td></ng-container><ng-container matColumnDef="actor"><th mat-header-cell *matHeaderCellDef>Who</th><td mat-cell *matCellDef="let row">{{row.actor}}</td></ng-container><ng-container matColumnDef="action"><th mat-header-cell *matHeaderCellDef>Action</th><td mat-cell *matCellDef="let row">{{row.action}}</td></ng-container><ng-container matColumnDef="entity"><th mat-header-cell *matHeaderCellDef>Record</th><td mat-cell *matCellDef="let row">{{row.entityName}} #{{row.entityId}}</td></ng-container><ng-container matColumnDef="fields"><th mat-header-cell *matHeaderCellDef>Fields</th><td mat-cell *matCellDef="let row">{{row.changedFieldsJson}}</td></ng-container><tr mat-header-row *matHeaderRowDef="columns;sticky:true"></tr><tr mat-row *matRowDef="let row;columns:columns"></tr></table></div>}</mat-card>`,
  styles:[`header{margin-bottom:20px}.eyebrow{color:var(--accent-strong);font-weight:700;font-size:11px;letter-spacing:.13em}h1{font-size:30px;margin:5px 0}header p{margin:0;color:var(--muted)}mat-card{padding:18px;border-radius:15px}.table-scroll{overflow:auto;max-height:72vh}table{width:100%;background:transparent}.empty{min-height:250px;display:grid;place-content:center;justify-items:center}.empty mat-icon{color:var(--accent-strong)}.skeleton{height:240px;background:linear-gradient(90deg,#edf1f5 25%,#f8fafc 42%,#edf1f5 65%);background-size:400% 100%;animation:shimmer 1.3s ease infinite}@keyframes shimmer{to{background-position:-120% 0}}`]
})
export class AuditLogComponent implements OnInit {
  private readonly http=inject(HttpClient);private readonly notices=inject(NotificationService);entries:AuditEntry[]=[];columns=['when','actor','action','entity','fields'];loading=true;error='';
  ngOnInit():void{this.load();}
  load():void{this.loading=true;this.error='';this.http.get<{items?:AuditEntry[];Items?:AuditEntry[]}>(`${environment.apiUrl}/audit-log`).pipe(finalize(()=>this.loading=false)).subscribe({next:r=>this.entries=r.items??r.Items??[],error:e=>{this.entries=[];this.error=this.notices.errorMessage(e,'Could not load the audit log.');this.notices.error(this.error);}});}
}
