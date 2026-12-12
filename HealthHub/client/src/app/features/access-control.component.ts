import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { finalize } from 'rxjs';
import { environment } from '../../environments/environment';
import { NotificationService } from '../core/services/notification.service';

interface RolePermissions {name:string;permissions:string[];}
interface PermissionResponse {roles:RolePermissions[];availablePermissions:string[];}
@Component({selector:'app-access-control',standalone:true,imports:[CommonModule,MatButtonModule,MatCardModule],template:`
<header><div><span class="eyebrow">ADMINISTRATION</span><h1>Role permissions</h1><p>Control which API-backed capabilities each staff role can access.</p></div><button mat-stroked-button color="primary" (click)="load()">Reload</button></header>
@if(loading){<mat-card class="state">Loading permissions…</mat-card>}@else if(error){<mat-card class="state error">{{error}}<button mat-stroked-button (click)="load()">Retry</button></mat-card>}@else{
<mat-card class="editor"><label class="role">Role<select [value]="selectedRole" (change)="selectRole($any($event.target).value)">@for(role of roles;track role.name){<option [value]="role.name">{{role.name}}</option>}</select></label><p>Changes affect new sign-ins and refreshes. Existing access tokens keep their claims until they expire.</p><div class="permissions">@for(permission of available;track permission){<label><input type="checkbox" [checked]="selected.has(permission)" (change)="toggle(permission,$any($event.target).checked)"><span>{{permission}}</span></label>}</div><button mat-flat-button color="primary" [disabled]="saving" (click)="save()">{{saving?'Saving…':'Save role permissions'}}</button></mat-card>}
`,styles:[`header{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:18px}.eyebrow{font-size:11px;letter-spacing:.13em;color:var(--accent-strong);font-weight:700}h1{font-size:28px;margin:5px 0}header p,.editor>p{color:var(--muted);margin:0 0 16px}.editor{padding:22px;border-radius:14px}.role{display:grid;gap:8px;max-width:360px;font-weight:600}.role select{height:44px;border:1px solid var(--border);border-radius:8px;padding:0 10px;background:var(--surface);color:var(--ink);font:inherit}.permissions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:18px 0 22px}.permissions label{display:flex;align-items:center;gap:9px;padding:10px;border:1px solid var(--border);border-radius:9px;font-size:13px}.permissions input{accent-color:var(--accent-strong)}.state{padding:24px;display:flex;align-items:center;justify-content:center;gap:10px}.error{color:var(--danger)}@media(max-width:800px){.permissions{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:550px){header{align-items:flex-start;flex-direction:column;gap:10px}.permissions{grid-template-columns:1fr}}`]})
export class AccessControlComponent implements OnInit {
  private readonly http=inject(HttpClient);private readonly notices=inject(NotificationService);
  roles:RolePermissions[]=[];available:string[]=[];selectedRole='';selected=new Set<string>();loading=true;saving=false;error='';
  ngOnInit():void{this.load();}
  load():void{this.loading=true;this.error='';this.http.get<PermissionResponse>(`${environment.apiUrl}/users/roles/permissions`).pipe(finalize(()=>this.loading=false)).subscribe({next:r=>{this.roles=r.roles;this.available=r.availablePermissions;if(!this.selectedRole)this.selectedRole=this.roles[0]?.name??'';this.selectRole(this.selectedRole);},error:e=>this.error=this.notices.errorMessage(e,'Could not load role permissions.')});}
  selectRole(name:string):void{this.selectedRole=name;this.selected=new Set(this.roles.find(role=>role.name===name)?.permissions??[]);}
  toggle(permission:string,checked:boolean):void{if(checked)this.selected.add(permission);else this.selected.delete(permission);}
  save():void{this.saving=true;this.http.put(`${environment.apiUrl}/users/roles/${encodeURIComponent(this.selectedRole)}/permissions`,[...this.selected]).pipe(finalize(()=>this.saving=false)).subscribe({next:()=>{this.notices.success('Role permissions saved');this.load();},error:e=>this.notices.error(this.notices.errorMessage(e,'Could not save role permissions.'))});}
}
