import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { environment } from '../../../environments/environment';

interface Patient { id: number; name: string; mrn: string; }
interface Visit { id: number; patientName: string; diagnosis?: string; appointmentDate: string; }
interface Invoice { id:number;invoiceNumber:string;patientName:string;subtotal:number;tax:number;discount:number;total:number;paid:number;status:string;items:{description:string;quantity:number;unitPrice:number;amount:number}[];payments:{amount:number;method:string;paidAt:string}[]; }
@Component({selector:'app-billing',standalone:true,imports:[CommonModule,FormsModule,ReactiveFormsModule,MatButtonModule,MatCardModule,MatFormFieldModule,MatInputModule,MatSnackBarModule],template:`
  <h1>Billing</h1><p class="sub">Create invoices and record payments</p>
  <mat-card class="panel"><form [formGroup]="form" (ngSubmit)="createInvoice()">
    <label>Patient<select formControlName="patientId" (change)="loadVisits()"><option value="">Select a patient</option>@for(p of patients;track p.id){<option [value]="p.id">{{p.name}} · {{p.mrn}}</option>}</select></label>
    <label>Consultation<select formControlName="consultationId"><option value="">Select a visit</option>@for(v of visits;track v.id){<option [value]="v.id">{{v.appointmentDate|date:'short'}} · {{v.diagnosis||'Consultation'}}</option>}</select></label>
    <mat-form-field appearance="outline"><mat-label>Invoice item</mat-label><input matInput formControlName="description"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Amount (₹)</mat-label><input matInput type="number" min="0" formControlName="unitPrice"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Tax (%)</mat-label><input matInput type="number" min="0" max="100" formControlName="taxPercent"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Discount (₹)</mat-label><input matInput type="number" min="0" formControlName="discount"></mat-form-field>
    <button mat-flat-button color="primary" [disabled]="form.invalid||saving">Create invoice</button>
  </form></mat-card>
  @if(invoice){<mat-card class="invoice"><div class="invoice-head"><div><h2>Hospital Hub</h2><p>Invoice {{invoice.invoiceNumber}}</p><p>Patient: {{invoice.patientName}}</p></div><button mat-stroked-button class="no-print" (click)="print()">Print invoice</button></div>
    <table><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>@for(i of invoice.items;track $index){<tr><td>{{i.description}}</td><td>{{i.quantity}}</td><td>{{i.unitPrice|currency:'INR':'symbol-narrow'}}</td><td>{{i.amount|currency:'INR':'symbol-narrow'}}</td>}</tbody></table>
    <div class="totals"><p>Subtotal <b>{{invoice.subtotal|currency:'INR':'symbol-narrow'}}</b></p><p>Tax <b>{{invoice.tax|currency:'INR':'symbol-narrow'}}</b></p><p>Discount <b>−{{invoice.discount|currency:'INR':'symbol-narrow'}}</b></p><h3>Total <b>{{invoice.total|currency:'INR':'symbol-narrow'}}</b></h3><p>Paid <b>{{invoice.paid|currency:'INR':'symbol-narrow'}}</b></p><p>Balance <b>{{(invoice.total-invoice.paid)|currency:'INR':'symbol-narrow'}}</b></p><strong>{{invoice.status}}</strong></div>
    @if(invoice.total>invoice.paid){<div class="payment no-print"><mat-form-field appearance="outline"><mat-label>Payment amount</mat-label><input matInput type="number" min="0.01" [(ngModel)]="paymentAmount" [ngModelOptions]="{standalone:true}"></mat-form-field><mat-form-field appearance="outline"><mat-label>Method</mat-label><select matNativeControl [(ngModel)]="paymentMethod" [ngModelOptions]="{standalone:true}"><option value="Cash">Cash</option><option value="Card">Card</option><option value="Upi">UPI</option></select></mat-form-field><button mat-flat-button color="primary" (click)="pay()">Record payment</button></div>}
  </mat-card>}`,styles:[`h1{font-size:28px;margin:0 0 6px}.sub{color:#6a7894;margin:0 0 18px}.panel,.invoice{padding:22px;border-radius:14px;margin-bottom:18px}.panel form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:center}.panel mat-form-field{width:100%}label{display:grid;gap:7px;font-size:13px;color:#596983}select{height:56px;border:1px solid #aab3c3;border-radius:5px;padding:0 12px;background:white;font:inherit}.invoice-head{display:flex;justify-content:space-between;align-items:flex-start}.invoice h2{margin:0}.invoice table{border-collapse:collapse;width:100%;margin:20px 0}.invoice th,.invoice td{text-align:left;padding:12px;border-bottom:1px solid #e7eaf0}.totals{width:min(320px,100%);margin-left:auto}.totals p,.totals h3{display:flex;justify-content:space-between}.payment{display:flex;align-items:center;gap:12px;margin-top:20px}.payment mat-form-field{width:180px}@media(max-width:750px){.panel form{grid-template-columns:1fr}.payment{align-items:stretch;flex-direction:column}.payment mat-form-field{width:100%}}@media print{body{background:white}.no-print,.topbar,.sidebar,.panel{display:none!important}.page{padding:0!important}.invoice{box-shadow:none!important}}`]})
export class BillingComponent implements OnInit{
  private readonly http=inject(HttpClient);private readonly fb=inject(FormBuilder);private readonly snack=inject(MatSnackBar);patients:Patient[]=[];visits:Visit[]=[];invoice?:Invoice;saving=false;paymentAmount=0;paymentMethod='Cash';
  readonly form=this.fb.nonNullable.group({patientId:['',Validators.required],consultationId:['',Validators.required],description:['Consultation fee',Validators.required],unitPrice:[0,[Validators.required,Validators.min(0.01)]],taxPercent:[0,[Validators.min(0),Validators.max(100)]],discount:[0,Validators.min(0)]});
  ngOnInit():void{this.http.get<{items:Patient[]}>(`${environment.apiUrl}/patients`,{params:{page:1,pageSize:100}}).subscribe(x=>this.patients=x.items);}
  loadVisits():void{const id=this.form.controls.patientId.value;if(!id){this.visits=[];return;}this.http.get<Visit[]>(`${environment.apiUrl}/consultations/patient/${id}/history`).subscribe(x=>this.visits=x);}
  createInvoice():void{if(this.form.invalid)return;this.saving=true;const v=this.form.getRawValue();this.http.post<Invoice>(`${environment.apiUrl}/billing/invoices`,{consultationId:+v.consultationId,taxPercent:+v.taxPercent,discount:+v.discount,items:[{description:v.description,quantity:1,unitPrice:+v.unitPrice}]}).subscribe({next:x=>{this.invoice=x;this.paymentAmount=x.total-x.paid;this.saving=false;this.snack.open('Invoice created','Dismiss',{duration:2500});},error:e=>{this.saving=false;this.snack.open(e.error?.title??'Could not create invoice','Dismiss',{duration:3500});}});}
  pay():void{if(!this.invoice||this.paymentAmount<=0)return;this.http.post<{invoice:Invoice}>(`${environment.apiUrl}/billing/invoices/${this.invoice.id}/payments`,{amount:+this.paymentAmount,method:this.paymentMethod}).subscribe({next:x=>{this.invoice=x.invoice;this.paymentAmount=this.invoice.total-this.invoice.paid;this.snack.open('Payment recorded','Dismiss',{duration:2500});},error:e=>this.snack.open(e.error?.title??'Could not record payment','Dismiss',{duration:3500})});}
  print():void{window.print();}
}
