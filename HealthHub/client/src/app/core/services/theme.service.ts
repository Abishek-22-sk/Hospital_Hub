import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type AccentName='Teal'|'Blue'|'Purple'|'Green'|'Orange'|'Rose';
export interface HubSettings {theme:'light'|'dark'|'system';accent:AccentName;fontSize:'S'|'M'|'L';density:'comfortable'|'compact';sidebarCollapsed:boolean;dateFormat:string;timeFormat:'12h'|'24h';currency:string;language:string;hospital:{name:string;logo:string;address:string;phone:string;invoiceHeader:string;invoiceFooter:string};}
const presets:Record<AccentName,[string,string,string]>={Teal:['#168c78','#0d3d4a','#ddf5ed'],Blue:['#3977cf','#173966','#e2edff'],Purple:['#7956c9','#3a285d','#eee7ff'],Green:['#38875c','#214834','#e1f2e7'],Orange:['#d47725','#704019','#fff0df'],Rose:['#c34f72','#682a3e','#ffe7ee']};
export const defaultHubSettings:HubSettings={theme:'system',accent:'Teal',fontSize:'M',density:'comfortable',sidebarCollapsed:false,dateFormat:'dd/MM/yyyy',timeFormat:'12h',currency:'INR',language:'en',hospital:{name:'Hospital Hub',logo:'',address:'',phone:'',invoiceHeader:'',invoiceFooter:''}};
const storageKey='hospitalHub.settings';
export function applyInitialTheme():void{try{const settings=JSON.parse(localStorage.getItem(storageKey)??'{}') as Partial<HubSettings>;const root=document.documentElement;const theme=settings.theme??'system';const dark=theme==='dark'||(theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);root.dataset['theme']=dark?'dark':'light';root.classList.toggle('theme-dark',dark);const [accent,primary,mint]=presets[settings.accent??'Teal']??presets.Teal;root.style.setProperty('--accent',accent);root.style.setProperty('--accent-strong',accent);root.style.setProperty('--teal-strong',primary);root.style.setProperty('--mint',mint);root.dataset['density']=settings.density??'comfortable';root.dataset['fontSize']=settings.fontSize??'M';}catch{}}
@Injectable({providedIn:'root'})
export class ThemeService{
  private readonly http=inject(HttpClient);settings:HubSettings={...defaultHubSettings,hospital:{...defaultHubSettings.hospital}};
  constructor(){applyInitialTheme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(this.settings.theme==='system')this.apply(this.settings);});}
  load(){return this.http.get<{settings:Partial<HubSettings>}>(`${environment.apiUrl}/settings/me`);}
  save(settings:HubSettings){this.settings=settings;localStorage.setItem(storageKey,JSON.stringify(settings));this.apply(settings);return this.http.put<void>(`${environment.apiUrl}/settings/me`,{settings});}
  apply(settings:HubSettings):void{this.settings=settings;localStorage.setItem(storageKey,JSON.stringify(settings));const root=document.documentElement;const dark=settings.theme==='dark'||(settings.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);root.dataset['theme']=dark?'dark':'light';root.classList.toggle('theme-dark',dark);const [accent,primary,mint]=presets[settings.accent]??presets.Teal;root.style.setProperty('--accent',accent);root.style.setProperty('--accent-strong',accent);root.style.setProperty('--teal-strong',primary);root.style.setProperty('--mint',mint);root.dataset['density']=settings.density;root.dataset['fontSize']=settings.fontSize;}
}
