import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnChanges, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

// [key, label, kind or list of choices]
type Field = [string, string, (string | string[])?];
interface Module { type: string; title: string; fields: Field[]; flow?: string[]; ai: string; aiLabel: string; }

const DOCTORS = ['Dr. Mehra', 'Dr. Sharma', 'Dr. Khan', 'Dr. Verma'];
const PATIENT: Field = ['patient', 'Patient', 'patient'];

export const MODULES: Module[] = [
  { type: 'patient', title: '🧑 Patients', aiLabel: 'History summary', ai: 'Summarise this patient history in short points.',
    fields: [['name', 'Name'], ['age', 'Age', 'number'], ['gender', 'Gender', ['Female', 'Male', 'Other']], ['phone', 'Phone'], ['allergy', 'Allergies']] },
  { type: 'queue', title: '🎫 OPD queue', flow: ['Waiting', 'With doctor', 'Done'], aiLabel: 'Suggest department',
    ai: 'Suggest which hospital department should see these symptoms, and say if it sounds urgent.',
    fields: [PATIENT, ['doctor', 'Doctor', DOCTORS], ['symptoms', 'Symptoms', 'area']] },
  { type: 'prescription', title: '💊 Prescriptions', aiLabel: 'Safety check',
    ai: 'List possible allergy conflicts, duplicate medicines or interactions for the doctor to verify.',
    fields: [PATIENT, ['doctor', 'Doctor', DOCTORS], ['diagnosis', 'Diagnosis'], ['medicines', 'Medicines and dose', 'area']] },
  { type: 'lab', title: '🧪 Lab', flow: ['Ordered', 'Sample taken', 'Report ready'], aiLabel: 'Hindi explanation',
    ai: 'इस लैब रिपोर्ट को मरीज़ के लिए आसान हिंदी में समझाइए। नया निदान या दवा मत बताइए।',
    fields: [PATIENT, ['test', 'Test'], ['value', 'Result value', 'number'], ['low', 'Normal from', 'number'], ['high', 'Normal to', 'number']] },
  { type: 'bed', title: '🛏️ Beds', flow: ['Admitted', 'Discharged'], aiLabel: 'Discharge summary draft',
    ai: 'Draft a short discharge summary. Write "ask doctor" for anything not given.',
    fields: [PATIENT, ['bed', 'Bed number'], ['ward', 'Ward', ['General', 'ICU', 'Private']], ['notes', 'Notes', 'area']] },
  { type: 'pharmacy', title: '🏪 Pharmacy', aiLabel: 'Reorder advice',
    ai: 'From stock, daily use and expiry, say when to reorder. Show the simple calculation.',
    fields: [['name', 'Medicine'], ['stock', 'Stock', 'number'], ['daily', 'Used per day', 'number'], ['expiry', 'Expiry', 'date']] },
  { type: 'bill', title: '🧾 Billing', flow: ['Unpaid', 'Paid'], aiLabel: 'Check claim documents',
    ai: 'For this hospital bill and insurer, list documents usually needed for a claim that are not mentioned.',
    fields: [PATIENT, ['items', 'Services', 'area'], ['amount', 'Amount (₹)', 'number'], ['insurer', 'Insurer'], ['documents', 'Documents attached']] }
];

export function warning(type: string, d: any): string {
  const num = (v: any) => v === '' || v == null ? NaN : Number(v);
  if (type === 'lab' && (num(d.value) < num(d.low) || num(d.value) > num(d.high))) return 'Outside normal range';
  if (type === 'pharmacy') {
    if (d.expiry && new Date(d.expiry).getTime() < Date.now() + 30 * 86400000) return 'Expired or expires within 30 days';
    if (num(d.stock) <= num(d.daily) * 7) return 'Less than 7 days of stock';
  }
  return '';
}

@Component({
  selector: 'app-his',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card">
    <h3>🏥 Hospital management</h3>
    <div class="row"><button type="button" *ngFor="let m of modules" [class.off]="m !== current()" (click)="open(m)">{{ m.title }}</button></div>
    <form class="row" #form (submit)="$event.preventDefault(); add(form)">
      <ng-container *ngFor="let f of current().fields">
        <select *ngIf="f[2] === 'patient'" [name]="f[0]" required>
          <option value="">Choose patient</option>
          <option *ngFor="let p of patients()" [value]="'P-' + p.id + ' ' + p.d.name">P-{{ p.id }} {{ p.d.name }}</option>
        </select>
        <select *ngIf="isList(f[2])" [name]="f[0]"><option *ngFor="let o of f[2]">{{ o }}</option></select>
        <textarea *ngIf="f[2] === 'area'" [name]="f[0]" [placeholder]="f[1]"></textarea>
        <label *ngIf="f[2] === 'date'">{{ f[1] }} <input type="date" [name]="f[0]"></label>
        <input *ngIf="!f[2] || f[2] === 'number'" [name]="f[0]" [type]="f[2] || 'text'" step="any" [placeholder]="f[1]">
      </ng-container>
      <button>Add</button>
    </form>
    <p class="warn" *ngIf="message()">{{ message() }}</p>
    <div class="item" *ngFor="let r of rows()">
      <b *ngIf="current().type === 'patient'">P-{{ r.id }}</b><b *ngIf="current().type === 'queue'">Token {{ r.id }}</b>
      <span *ngFor="let f of current().fields"><ng-container *ngIf="r.d[f[0]]">{{ f[1] }}: {{ r.d[f[0]] }}</ng-container></span>
      <span class="warn" *ngIf="warn(r)">⚠️ {{ warn(r) }}</span>
      <div class="row">
        <button type="button" *ngIf="next(r) as step" (click)="move(r, step)">{{ r.d.status }} → {{ step }}</button>
        <span *ngIf="current().flow && !next(r)">✓ {{ r.d.status }}</span>
        <button type="button" class="off" (click)="ask(r)">✨ {{ current().aiLabel }}</button>
      </div>
      <p class="ai" *ngIf="answers()[r.id]">{{ answers()[r.id] }}<br><small>AI draft. A qualified person must check it.</small></p>
    </div>
    <p *ngIf="!rows().length">No records yet. Use sample data only.</p>
  </section>`,
  styles: [`.card{background:#fff;color:#1e293b;border-radius:18px;padding:20px;margin:16px 0}
  .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}
  input,select,textarea{padding:10px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  button{padding:9px 14px;border:0;border-radius:10px;background:#4f46e5;color:#fff;cursor:pointer}
  button.off{background:#eef2ff;color:#3730a3}.item{border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin-top:10px}
  .item>span{margin-left:12px}.warn{color:#b91c1c;font-weight:600}.ai{white-space:pre-wrap;background:#f5f3ff;padding:10px;border-radius:10px}`]
})
export class HisComponent implements OnChanges {
  @Input() active = false;
  private http = inject(HttpClient);
  private base = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api';
  modules = MODULES;
  current = signal(MODULES[0]);
  rows = signal<any[]>([]);
  patients = signal<any[]>([]);
  message = signal('');
  answers = signal<Record<number, string>>({});

  ngOnChanges() { if (this.active) this.open(this.current()); }
  isList(kind: unknown) { return Array.isArray(kind); }
  warn(r: any) { return warning(this.current().type, r.d); }
  next(r: any) { const flow = this.current().flow; return flow ? flow[flow.indexOf(r.d.status) + 1] : ''; }

  private async list(type: string) {
    const all = await firstValueFrom(this.http.get<any[]>(`${this.base}/records/${type}`));
    return all.map(r => ({ id: r.id, d: JSON.parse(r.data) }));
  }

  async open(m: Module) {
    this.current.set(m); this.rows.set([]); this.answers.set({}); this.message.set('');
    try {
      this.patients.set(await this.list('patient'));
      const rows = await this.list(m.type);
      if (this.current() === m) this.rows.set(rows);
    } catch {
      this.message.set('Could not load records.');
    }
  }

  // Saving a prescription closes that patient's "With doctor" token.
  private async finishToken(patient: string) {
    try {
      const url = `${this.base}/records/queue`;
      for (const r of await firstValueFrom(this.http.get<any[]>(url))) {
        const d = JSON.parse(r.data);
        if (d.patient === patient && d.status === 'With doctor')
          await firstValueFrom(this.http.put(`${url}/${r.id}`, { data: JSON.stringify({ ...d, status: 'Done' }) }));
      }
    } catch {
      alert('Prescription saved, but the token was not updated. Mark it Done in OPD queue.');
    }
  }

  async add(form: HTMLFormElement) {
    const m = this.current();
    const d: any = Object.fromEntries(new FormData(form));
    if (!String(d[m.fields[0][0]] || '').trim()) { this.message.set(`${m.fields[0][1]} is needed.`); return; }
    if (m.type === 'bed' && this.rows().some(r => r.d.status === 'Admitted' && r.d.ward === d.ward && r.d.bed === d.bed)) {
      this.message.set('That bed is already occupied.'); return;
    }
    if (m.flow) d.status = m.flow[0];
    try {
      await firstValueFrom(this.http.post(`${this.base}/records/${m.type}`, { data: JSON.stringify(d) }));
      form.reset();
      if (m.type === 'prescription') await this.finishToken(d.patient);
      await this.open(m);
    } catch {
      this.message.set('Could not save.');
    }
  }

  async move(r: any, status: string) {
    const m = this.current();
    try {
      await firstValueFrom(this.http.put(`${this.base}/records/${m.type}/${r.id}`, { data: JSON.stringify({ ...r.d, status }) }));
      await this.open(m);
    } catch {
      this.message.set('Could not update.');
    }
  }

  async ask(r: any) {
    const m = this.current();
    const say = (text: string) => this.answers.update(a => ({ ...a, [r.id]: text }));
    say('AI likh raha hai…');
    try {
      let info: any = { ...r.d };
      // For a patient, include their records from the other modules.
      if (m.type === 'patient') {
        for (const other of ['prescription', 'lab', 'bed']) {
          info[other] = (await this.list(other)).filter(x => x.d.patient?.startsWith(`P-${r.id} `)).map(x => x.d);
        }
      } else if (r.d.patient) {
        info.allergy = this.patients().find(p => r.d.patient.startsWith(`P-${p.id} `))?.d.allergy;
      }
      // Name and phone are not needed by the AI.
      const context = JSON.stringify(info, (key, v) => ['name', 'phone', 'patient'].includes(key) && m.type !== 'pharmacy' ? undefined : v);
      const res = await firstValueFrom(this.http.post<any>(this.base + '/assistant/chat', { messages: [{ role: 'user', text: m.ai }], context }));
      say(res.reply || res.error || 'AI gave no answer.');
    } catch {
      say('AI request failed.');
    }
  }
}
