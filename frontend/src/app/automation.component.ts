import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnChanges, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-automation',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section class="card">
    <div class="row"><button type="button" *ngFor="let t of tabs; let n = index" [class.off]="view !== n" (click)="view = n; msg.set('')">{{ t }}</button></div>
    <div class="row" *ngIf="view < 8 && view !== 2">
      <select [(ngModel)]="pid"><option value="">Choose patient</option>
        <option *ngFor="let p of of('patient')" [value]="'P-' + p.id + ' ' + p.d.name">P-{{ p.id }} {{ p.d.name }}</option></select>
    </div>
    <p class="warn">{{ msg() }}</p>

    <div *ngIf="view === 0">
      <p *ngFor="let l of billLines()">{{ l.text }}: ₹{{ l.amount }}</p>
      <b>Total ₹{{ total() }}</b> <small>(demo rates)</small>
      <div class="row"><button type="button" (click)="makeBill()">Create bill</button></div>
    </div>

    <div *ngIf="view === 1">
      <div class="row"><select (change)="pick($event)"><option value="">Uploaded report chuno</option>
        <option *ngFor="let i of items" [value]="i.id">{{ i.subject }}</option></select></div>
      <textarea [(ngModel)]="report" rows="5" placeholder="Hemoglobin: 9.5 g/dL (12-16)"></textarea>
      <p *ngFor="let l of parsed()">{{ l.test }}: {{ l.value }} ({{ l.low }}-{{ l.high }}) <b class="warn" *ngIf="abnormal(l)">Abnormal</b></p>
      <button type="button" (click)="saveLab()">Save to Lab and create tasks</button>
    </div>

    <div *ngIf="view === 2">
      <div class="row">
        <select [(ngModel)]="med"><option value="">Medicine</option><option *ngFor="let m of of('pharmacy')" [value]="m.id">{{ m.d.name }} (stock {{ m.d.stock }})</option></select>
        <select [(ngModel)]="pid"><option value="">Patient</option><option *ngFor="let p of of('patient')" [value]="'P-' + p.id + ' ' + p.d.name">{{ p.d.name }}</option></select>
        <input type="number" [(ngModel)]="qty" placeholder="Quantity"><input type="number" [(ngModel)]="price" placeholder="Price per unit">
        <button type="button" (click)="dispense()">Dispense</button>
      </div>
      <h4>Reorder list</h4>
      <p *ngFor="let m of reorder()">{{ m.d.name }}: stock {{ m.d.stock }}</p>
    </div>

    <div *ngIf="view === 3">
      <div class="row"><input [(ngModel)]="email" placeholder="Patient email"><input type="date" [(ngModel)]="date">
        <a [href]="mail()" *ngIf="email && date && pid">📧 Open reminder email</a></div>
    </div>

    <div *ngIf="view === 4">
      <div class="row"><button type="button" (click)="listen()">🎤 Bolo</button><button type="button" (click)="fill()">✨ AI se form bharo</button></div>
      <textarea [(ngModel)]="speech" rows="3" placeholder="Doctor yahan bole ya type kare"></textarea>
      <input [(ngModel)]="diagnosis" placeholder="Diagnosis"><textarea [(ngModel)]="medicines" placeholder="Medicines and dose"></textarea>
      <button type="button" (click)="savePrescription()">Check karke save karo</button>
    </div>

    <div *ngIf="view === 5">
      <textarea [(ngModel)]="info" rows="3" placeholder="Hospital info: timing, doctors…"></textarea>
      <div class="row"><input [(ngModel)]="question" placeholder="Patient ka sawal (timing, appointment, report status)"><button type="button" (click)="help()">Jawab do</button></div>
      <p class="ai">{{ answer() }}</p>
    </div>

    <div *ngIf="view === 6">
      <div class="row">
        <input type="number" [(ngModel)]="v.bp" placeholder="BP upper"><input type="number" [(ngModel)]="v.pulse" placeholder="Pulse">
        <input type="number" [(ngModel)]="v.temp" placeholder="Temp °F"><input type="number" [(ngModel)]="v.spo2" placeholder="SpO2 %">
        <button type="button" (click)="saveVitals()">Save</button>
      </div>
      <div class="item" *ngFor="let r of mine('vitals')">{{ r.at | date:'short' }} · BP {{ r.d.bp }} · Pulse {{ r.d.pulse }} · Temp {{ r.d.temp }} · SpO2 {{ r.d.spo2 }}
        <meter min="50" max="100" low="92" optimum="99" [value]="r.d.spo2 || 0"></meter> <b class="warn">{{ alerts(r.d) }}</b></div>
    </div>

    <div *ngIf="view === 7">
      <div class="row"><input [(ngModel)]="med" placeholder="Medicine and dose"><input type="datetime-local" [(ngModel)]="date"><button type="button" (click)="addDose()">Schedule</button></div>
      <div class="item" *ngFor="let r of of('dose')">{{ r.d.patient }} · {{ r.d.medicine }} · {{ r.d.time | date:'short' }} · {{ r.d.status }}
        <b class="warn" *ngIf="missed(r)">Missed</b> <button type="button" *ngIf="r.d.status === 'Pending'" (click)="given(r)">Given</button></div>
    </div>

    <div *ngIf="view === 8" class="screen" #screen>
      <button type="button" (click)="screen.requestFullscreen()">Full screen</button>
      <h2>Abhi token</h2><p *ngIf="!queue('With doctor').length">Abhi koi token nahi</p><div class="big" *ngFor="let r of queue('With doctor')">{{ r.id }} · {{ r.d.doctor }}</div>
      <h3>Agle</h3><p>{{ nextTokens() }}</p>
    </div>
  </section>`,
  styles: [`.card{background:#fff;color:#1e293b;border-radius:18px;padding:20px;margin:16px 0}
  .row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
  input,select,textarea{padding:10px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  textarea{width:100%;box-sizing:border-box;margin:6px 0}
  button{padding:9px 14px;border:0;border-radius:10px;background:#4f46e5;color:#fff;cursor:pointer}
  .off{background:#eef2ff;color:#3730a3}.warn{color:#b91c1c}.ai{white-space:pre-wrap}
  .item{border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-top:8px}
  .screen{text-align:center;background:#1e1b4b;color:#fff;padding:24px;border-radius:14px}.big{font-size:56px}`]
})
export class AutomationComponent implements OnChanges, OnDestroy {
  @Input() active = false;
  @Input() items: any[] = [];
  private http = inject(HttpClient);
  private api = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api';
  tabs = ['🧾 Auto bill', '🧪 Lab auto-fill', '🏪 Stock', '⏰ Reminder', '🎤 Voice Rx', '💬 Help desk', '❤️ Vitals', '👩‍⚕️ Nurse', '🎫 Token screen'];
  view = 0;
  data = signal<Record<string, any[]>>({});
  msg = signal(''); answer = signal('');
  pid = ''; report = ''; med: any = ''; qty: any = ''; price: any = ''; email = ''; date = '';
  speech = ''; diagnosis = ''; medicines = ''; question = ''; info = 'OPD timing: 9 am to 5 pm.';
  v: any = {};
  private timer: any;

  ngOnChanges() {
    if (this.active) { this.load(); this.timer ??= setInterval(() => { if (this.active && this.view === 8) this.load(); }, 10000); }
  }
  ngOnDestroy() { clearInterval(this.timer); }

  async load() {
    const types = ['patient', 'prescription', 'lab', 'bed', 'pharmacy', 'bill', 'sale', 'vitals', 'dose', 'queue'];
    try {
      const lists = await Promise.all(types.map(t => firstValueFrom(this.http.get<any[]>(`${this.api}/records/${t}`))));
      this.data.set(Object.fromEntries(types.map((t, n) => [t, lists[n].map(r => ({ id: r.id, at: r.createdAt, d: JSON.parse(r.data) }))])));
    } catch { this.msg.set('Could not load records.'); }
  }
  of(type: string) { return this.data()[type] || []; }
  mine(type: string) { return this.of(type).filter(r => r.d.patient === this.pid); }

  private async save(type: string, d: any, id?: number) {
    const body = { data: JSON.stringify(d) };
    await firstValueFrom(id ? this.http.put(`${this.api}/records/${type}/${id}`, body) : this.http.post(`${this.api}/records/${type}`, body));
  }
  private async done(work: () => Promise<void>, ok = 'Saved.') {
    try { await work(); await this.load(); this.msg.set(ok); } catch { this.msg.set('Something failed. Check the records before retrying.'); }
  }
  private need() { if (!this.pid) this.msg.set('Choose a patient first.'); return !!this.pid; }

  billLines() {
    const billed = new Set(this.mine('bill').flatMap(b => b.d.refs || []));
    const line = (ref: string, text: string, amount: number) => ({ ref, text, amount });
    const rate: any = { General: 1000, ICU: 5000, Private: 3000 };
    return [
      ...this.mine('prescription').map(r => line('rx' + r.id, 'Doctor visit', 500)),
      ...this.mine('lab').map(r => line('lab' + r.id, 'Lab: ' + r.d.test, 300)),
      ...this.mine('bed').filter(r => r.d.status === 'Discharged' || r.d.status === 'Admitted').map(r => {
        const days = r.d.status === 'Admitted' ? Math.max(1, Math.ceil((Date.now() - Date.parse(r.at)) / 86400000)) : 1;
        return line('bed' + r.id, `${r.d.ward} bed, ${days} day`, days * rate[r.d.ward]);
      }),
      ...this.mine('sale').map(r => line('sale' + r.id, r.d.medicine + ' x ' + r.d.qty, r.d.qty * r.d.price))
    ].filter(l => !billed.has(l.ref));
  }
  total() { return this.billLines().reduce((s, l) => s + l.amount, 0); }
  makeBill() {
    const lines = this.billLines();
    if (!this.need() || !lines.length) return;
    this.done(() => this.save('bill', { patient: this.pid, items: lines.map(l => l.text).join(', '), amount: this.total(), refs: lines.map(l => l.ref), status: 'Unpaid' }), 'Bill created.');
  }

  pick(e: Event) {
    const i = this.items.find(x => String(x.id) === (e.target as HTMLSelectElement).value);
    this.report = i?.extractedText || i?.body || '';
  }
  parsed() {
    const re = /^[ \t]*([A-Za-z][\w %\/-]{1,30}?)\s*[:=]\s*(\d+(?:\.\d+)?)[^\d\n(]*\(\s*(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/gm;
    return [...this.report.matchAll(re)].map(m => ({ test: m[1], value: +m[2], low: +m[3], high: +m[4] }));
  }
  abnormal(l: any) { return l.value < l.low || l.value > l.high; }
  saveLab() {
    const rows = this.parsed();
    if (!this.need()) return;
    if (!rows.length) { this.msg.set('No values found. Format: Name: value (low-high)'); return; }
    this.done(async () => {
      for (const l of rows) {
        await this.save('lab', { patient: this.pid, ...l, status: 'Report ready' });
        if (this.abnormal(l)) await firstValueFrom(this.http.post(this.api + '/tasks',
          { title: `Abnormal ${l.test} ${l.value} for ${this.pid}`, assignee: 'doctor', dueDate: new Date().toISOString().slice(0, 10) }));
      }
      this.report = '';
    });
  }

  dispense() {
    const m = this.of('pharmacy').find(x => String(x.id) === String(this.med));
    const qty = Number(this.qty);
    if (!this.need() || !m || !(qty > 0) || qty > Number(m.d.stock)) { this.msg.set('Check patient, medicine and quantity.'); return; }
    this.done(async () => {
      await this.save('pharmacy', { ...m.d, stock: Number(m.d.stock) - qty }, m.id);
      await this.save('sale', { patient: this.pid, medicine: m.d.name, qty, price: Number(this.price) || 0 });
    });
  }
  reorder() { return this.of('pharmacy').filter(m => Number(m.d.stock) <= Number(m.d.daily) * 7); }

  mail() {
    const body = `Namaste, this is a reminder for your follow-up visit on ${this.date}.`;
    return `mailto:${encodeURIComponent(this.email)}?subject=Appointment%20reminder&body=${encodeURIComponent(body)}`;
  }

  listen() {
    const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Speech) { this.msg.set('Voice works in Chrome. Type instead.'); return; }
    const r = new Speech(); r.lang = 'en-IN';
    r.onresult = (e: any) => { this.speech += ' ' + e.results[0][0].transcript; this.msg.set('Heard.'); };
    r.onerror = () => this.msg.set('Could not hear. Allow the microphone.');
    r.start(); this.msg.set('Listening…');
  }
  private async ai(text: string, context: string) {
    const r = await firstValueFrom(this.http.post<any>(this.api + '/assistant/chat', { messages: [{ role: 'user', text }], context }));
    if (!r.reply) throw new Error(r.error);
    return r.reply as string;
  }
  async fill() {
    try {
      const reply = await this.ai('Return only JSON with string keys diagnosis and medicines, using only what the doctor said.', this.speech);
      const j = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
      this.diagnosis = String(j.diagnosis || ''); this.medicines = String(j.medicines || '');
      this.msg.set('AI draft. Check every medicine and dose.');
    } catch { this.msg.set('AI could not fill the form.'); }
  }
  savePrescription() {
    if (!this.need() || !this.medicines.trim()) return;
    this.done(async () => {
      await this.save('prescription', { patient: this.pid, doctor: '', diagnosis: this.diagnosis, medicines: this.medicines });
      for (const r of (await firstValueFrom(this.http.get<any[]>(this.api + '/records/queue')))) {
        const d = JSON.parse(r.data);
        if (d.patient === this.pid && d.status === 'With doctor') await this.save('queue', { ...d, status: 'Done' }, r.id);
      }
      this.speech = this.diagnosis = this.medicines = '';
    });
  }
  async help() {
    this.answer.set('Soch raha hoon…');
    const status = this.mine('lab').map(r => r.d.test + ': ' + r.d.status).join(', ');
    try { this.answer.set(await this.ai(this.question, `Hospital info: ${this.info}\nSelected patient report status: ${status || 'none'}`)); }
    catch { this.answer.set('AI is not available right now.'); }
  }

  alerts(d: any) {
    const a: string[] = [];
    if (d.bp && (d.bp >= 180 || d.bp < 90)) a.push('BP');
    if (d.pulse && (d.pulse > 120 || d.pulse < 50)) a.push('Pulse');
    if (d.temp && d.temp >= 102) a.push('Fever');
    if (d.spo2 && d.spo2 < 92) a.push('Low SpO2');
    return a.length ? '⚠️ ' + a.join(', ') : '';
  }
  saveVitals() {
    if (!this.need()) return;
    this.done(async () => { await this.save('vitals', { patient: this.pid, ...this.v }); this.v = {}; });
  }
  addDose() {
    if (!this.need() || !this.med || !this.date) return;
    this.done(async () => { await this.save('dose', { patient: this.pid, medicine: this.med, time: this.date, status: 'Pending' }); this.med = ''; });
  }
  missed(r: any) { return r.d.status === 'Pending' && Date.parse(r.d.time) < Date.now() - 1800000; }
  given(r: any) { this.done(() => this.save('dose', { ...r.d, status: 'Given' }, r.id)); }
  queue(status: string) { return this.of('queue').filter(r => r.d.status === status).reverse(); }
  nextTokens() { return this.queue('Waiting').slice(0, 5).map(r => r.id).join(', ') || 'Koi nahi'; }
}
