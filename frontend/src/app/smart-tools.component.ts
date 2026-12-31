import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, Input, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { InboxItem } from './inbox.service';
import { caseElements, seriousText } from './rules';
import { pendingLines } from './pending-results.component';

@Component({
  selector: 'app-smart-tools',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="stats">
    <div class="stat"><b>{{ items.length }}</b>Total</div>
    <div class="stat amber"><b>{{ pending }}</b>Pending</div>
    <div class="stat green"><b>{{ items.length - pending }}</b>Reviewed</div>
    <div class="stat pink"><b>{{ overridden }}</b>Overridden</div>
  </div>

  <section class="card">
    <h3>⚡ AI Auto-Triage</h3>
    <p class="hint">AI checks up to 5 new pending cases and adds a task for each. A person still makes the decision.</p>
    <button type="button" class="btn" (click)="triage()" [disabled]="triaging">{{ triaging ? 'Working…' : 'Run now' }}</button>
    <label> <input type="checkbox" [checked]="auto" (change)="setAuto($event)"> Run automatically while the app is open</label>
    <p class="note" *ngIf="triageNote">{{ triageNote }}</p>
  </section>

  <section class="card">
    <h3>📋 Shift handover</h3>
    <p class="hint">Urgent cases, pending cases, awaited reports and open tasks on one sheet.</p>
    <button type="button" class="btn" (click)="handover()">Print / Save handover</button>
    <p class="note" *ngIf="printError">{{ printError }}</p>
  </section>

  <section class="card">
    <h3>📊 Category overview</h3>
    <div class="bar" *ngFor="let c of categories">
      <span>{{ label(c) }}</span>
      <div class="track"><div class="fill" [style.width.%]="100 * count(c) / (items.length || 1)"></div></div>
      <b>{{ count(c) }}</b>
    </div>
  </section>

  <section class="card">
    <h3>🔎 Search and priority</h3>
    <div class="tools">
      <input [(ngModel)]="query" (ngModelChange)="refresh()" placeholder="Search patient, product, subject…">
      <select [(ngModel)]="category" (ngModelChange)="refresh()"><option value="">All categories</option>
        <option *ngFor="let c of categories" [value]="c">{{ label(c) }}</option></select>
      <select [(ngModel)]="status" (ngModelChange)="refresh()"><option value="">All status</option>
        <option value="pending">Pending</option><option value="reviewed">Reviewed</option></select>
      <label>From <input type="date" [(ngModel)]="from" (ngModelChange)="refresh()"></label>
      <label>To <input type="date" [(ngModel)]="to" (ngModelChange)="refresh()"></label>
      <button type="button" class="btn" (click)="exportCsv()">⬇ Export CSV</button>
      <button type="button" class="btn" (click)="exportPdf()">⬇ Export PDF</button>
    </div>
    <p *ngIf="!filtered.length">No matching items.</p>
    <div class="item" *ngFor="let i of filtered">
      <span class="pill {{ priority(i) }}">{{ priority(i) }}</span>
      <div class="grow"><strong>{{ i.subject }}</strong>
        <small>#{{ i.id }} · {{ label(i.classification) }} · {{ reviewed(i) ? 'Reviewed' : 'Pending' }}
          <span *ngIf="urgent(i)"> · {{ daysLeft(i) < 0 ? 'Overdue by ' + -daysLeft(i) + ' days' : daysLeft(i) + ' days left' }}</span>
          <span *ngIf="duplicate(i)"> · ⚠️ Possible duplicate</span></small>
        <div class="note" *ngIf="i.classification === 'SAFETY_REPORT'">
          <span *ngFor="let e of elements(i)">{{ e.ok ? '✅' : '❌' }} {{ e.name }} &nbsp;</span>
          <a *ngIf="missing(i)" [href]="followUp(i)">Draft follow-up email</a></div>
        <div *ngIf="opinions[i.id]" class="note">{{ opinions[i.id] }}</div>
      </div>
      <button type="button" class="btn ghost" (click)="check(i)">✨ Second opinion</button>
      <button type="button" class="btn ghost" (click)="explain(i)">🗣️ हिंदी summary</button>
      <div class="hindi" *ngIf="hindi[i.id] as h">
        <p>{{ h.text }}</p>
        <ng-container *ngIf="h.ok"><small>AI ka likha hua hai. Patient ko dene se pehle doctor check kare.</small>
          <button type="button" class="btn ghost" (click)="printHindi(i)">Print</button></ng-container>
      </div>
    </div>
  </section>

  <section class="card">
    <h3>🤖 Ask AI <small>English / हिंदी / Hinglish</small></h3>
    <div class="window">
      <p *ngIf="!chat.length" class="hint">Namaste! Neeche se sawal chuno ya apna likho.</p>
      <p class="msg" [class.me]="m.role === 'user'" *ngFor="let m of chat">{{ m.text }}</p>
      <p class="msg" *ngIf="busy">Soch raha hoon…</p>
    </div>
    <div class="chips">
      <button type="button" *ngFor="let s of suggestions" (click)="ask(s)" [disabled]="busy">{{ s }}</button>
    </div>
    <div class="tools">
      <input [(ngModel)]="question" (keyup.enter)="ask()" placeholder="Kuch bhi puchho…">
      <button type="button" class="btn" (click)="ask()" [disabled]="busy">Send ➤</button>
    </div>
    <small>Sample data only. Inbox text is sent to Gemini.</small>
  </section>`,
  styles: [`
    .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:16px 0}
    .stat{padding:16px;border-radius:16px;color:#fff;background:linear-gradient(135deg,#2563eb,#4f46e5)}
    .stat b{display:block;font-size:30px}.amber{background:linear-gradient(135deg,#d97706,#b45309)}
    .green{background:linear-gradient(135deg,#0f766e,#0891b2)}.pink{background:linear-gradient(135deg,#7c3aed,#be185d)}
    .card{background:#fff;color:#1e293b;border-radius:18px;padding:20px;margin:16px 0;box-shadow:0 8px 28px #1e1b4b1a}
    h3{margin:0 0 14px;color:#1e1b4b}
    .bar{display:grid;grid-template-columns:150px 1fr 30px;gap:10px;align-items:center;margin:8px 0}
    .track{height:10px;border-radius:9px;background:#e2e8f0}
    .fill{height:100%;border-radius:9px;background:linear-gradient(90deg,#0891b2,#4f46e5)}
    .tools{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
    input,select{padding:11px 14px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc}
    input{flex:1;min-width:180px}
    .btn{padding:10px 16px;border:0;border-radius:12px;color:#fff;background:linear-gradient(135deg,#2563eb,#4f46e5);cursor:pointer}
    .ghost{background:#eef2ff;color:#3730a3}
    .item{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px;margin:8px 0;border:1px solid #e2e8f0;border-radius:14px}
    .grow{flex:1;min-width:180px}.grow small{display:block;color:#64748b}.note{margin-top:6px;color:#3730a3}
    .pill{width:62px;text-align:center;padding:4px;border-radius:20px;font-size:12px}
    .High{background:#fee2e2;color:#b91c1c}.Medium{background:#fef3c7;color:#92400e}.Low{background:#dcfce7;color:#166534}
    .window{max-height:340px;overflow-y:auto;padding:12px;border-radius:14px;background:#f1f5f9}
    .msg{white-space:pre-wrap;width:fit-content;max-width:85%;padding:10px 14px;border-radius:14px;background:#fff;margin:8px 0}
    .hindi{flex-basis:100%;white-space:pre-wrap;padding:10px;border-radius:10px;background:#f5f3ff}
    .me{margin-left:auto;background:#4f46e5;color:#fff}.hint{color:#64748b}
    .chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
    .chips button{border:1px solid #c7d2fe;background:#eef2ff;color:#3730a3;border-radius:20px;padding:7px 14px;cursor:pointer}
  `]
})
export class SmartToolsComponent {
  @Input() items: InboxItem[] = [];
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  suggestions = ['Inbox mein kitne reports pending hain?', 'Safety report ka summary batao',
    'What is an adverse event?', 'PDF kaise upload karu?', 'डॉक्टर का नाम क्या है?'];
  label(c: string) { return (c || '').replace('_', ' '); }
  priority(i: InboxItem) {
    if (this.urgent(i)) return 'High';
    return !this.reviewed(i) || i.classification === 'SAFETY_REPORT' ? 'Medium' : 'Low';
  }
  private api = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/assistant';

  categories = ['SAFETY_REPORT', 'QUALITY_COMPLAINT', 'INFO_REQUEST', 'NOT_RELEVANT'];
  from = ''; to = ''; printError = '';
  hindi: Record<number, { text: string; ok?: boolean }> = {};
  query = ''; category = ''; status = ''; question = ''; busy = false;
  opinions: Record<number, string> = {};
  chat: { role: string; text: string; failed?: boolean }[] = [];

  // Redraw the list as soon as a filter changes.
  refresh() { this.cdr.detectChanges(); }

  reviewed(i: InboxItem) { return ['ACCEPTED', 'OVERRIDDEN'].includes(i.reviewerDecision); }
  get pending() { return this.items.filter(i => !this.reviewed(i)).length; }
  get overridden() { return this.items.filter(i => i.reviewerDecision === 'OVERRIDDEN').length; }
  count(c: string) { return this.items.filter(i => i.classification === c).length; }
  private text(i: InboxItem) { return i.extractedText || i.body || ''; }

  // Demo rule: serious wording that is not negated, with a 15 day review window.
  urgent(i: InboxItem) {
    if (i.classification !== 'SAFETY_REPORT' || this.reviewed(i)) return false;
    return seriousText(this.text(i));
  }
  daysLeft(i: InboxItem) {
    return 15 - Math.floor((Date.now() - new Date(i.createdAt).getTime()) / 86400000);
  }
  duplicate(i: InboxItem) {
    const t = this.text(i).trim();
    return !!t && this.items.some(o => o.id !== i.id && this.text(o).trim() === t);
  }
  get filtered() {
    const q = this.query.toLowerCase();
    return this.items.filter(i =>
      (!this.from || this.day(i.createdAt) >= this.from) &&
      (!this.to || this.day(i.createdAt) <= this.to) &&
      (!this.category || i.classification === this.category) &&
      (!this.status || this.reviewed(i) === (this.status === 'reviewed')) &&
      [i.subject, i.sender, this.text(i), i.extractedFacts].join(' ').toLowerCase().includes(q))
      .sort((a, b) => Number(this.urgent(b)) - Number(this.urgent(a)));
  }

  exportCsv() {
    const cell = (v: unknown) => '"' + String(v ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    const rows = [['ID', 'Sender', 'Subject', 'Category', 'Decision', 'Created'],
      ...this.filtered.map(i => [i.id, i.sender, i.subject, i.classification, i.reviewerDecision, i.createdAt])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'inbox.csv'; link.click();
    URL.revokeObjectURL(url);
  }

  // Opens a plain page and the print dialog, where "Save as PDF" can be chosen.
  private sheet() {
    const page = window.open('', '_blank');
    this.printError = page ? '' : 'Allow pop-ups for this site, then try again.';
    return page;
  }

  private print(page: Window, title: string, sections: [string, string[]][]) {
    const doc = page.document;
    // textContent keeps document text from running as HTML.
    const add = (parent: Element, tag: string, text = '', css = '') => {
      const el = doc.createElement(tag);
      el.textContent = text;
      el.className = css;
      parent.appendChild(el);
      return el;
    };
    doc.title = title;
    add(doc.head, 'style', `
      *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{margin:0;padding:24px;font-family:'Segoe UI',system-ui,sans-serif;color:#1e293b;background:#f1f5f9}
      main{max-width:860px;margin:auto}
      header{padding:22px 26px;border-radius:16px;color:#fff;background:linear-gradient(135deg,#0f766e,#0891b2)}
      h1{margin:0;font-size:26px}header p{margin:4px 0 0;opacity:.85}
      section{margin-top:16px;padding:18px 20px;border-radius:14px;background:#fff;border-left:6px solid #4f46e5}
      section.urgent{border-color:#dc2626}
      h2{display:flex;justify-content:space-between;margin:0 0 10px;font-size:17px}
      h2 span{padding:2px 12px;border-radius:20px;font-size:13px;background:#eef2ff;color:#3730a3}
      table{width:100%;border-collapse:collapse;font-size:14px}
      tr{break-inside:avoid}td{padding:8px 6px;border-top:1px solid #e2e8f0;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}
      tr.late td{color:#b91c1c;background:#fef2f2}.none{margin:0;color:#64748b}
      button{margin-top:16px;padding:10px 20px;border:0;border-radius:10px;color:#fff;background:#4f46e5;cursor:pointer}
      @media print{body{padding:0;background:#fff}section{border:1px solid #cbd5e1;border-left:6px solid #4f46e5}section.urgent{border-left-color:#dc2626}button{display:none}}`);
    const main = add(doc.body, 'main');
    const header = add(main, 'header');
    add(header, 'h1', title);
    add(header, 'p', 'Smart Inbox Assistant · Printed ' + new Date().toLocaleString('en-IN'));
    for (const [heading, lines] of sections) {
      const box = add(main, 'section', '', heading.startsWith('Urgent') ? 'urgent' : '');
      const h = add(box, 'h2', heading);
      add(h, 'span', String(lines.length));
      if (!lines.length) add(box, 'p', 'None', 'none');
      const table = add(box, 'table');
      for (const line of lines) {
        const row = add(table, 'tr', '', line.startsWith('LATE') ? 'late' : '');
        line.split(' | ').forEach(cell => add(row, 'td', cell));
      }
    }
    add(main, 'button', 'Print / Save as PDF').addEventListener('click', () => page.print());
    page.focus();
    page.print();
  }

  // Date in the viewer's own time zone.
  private day(time?: string) { return time ? new Date(time).toLocaleDateString('en-CA') : ''; }

  private line(i: InboxItem) {
    return `#${i.id} ${i.subject} | ${this.label(i.classification)} | ${this.reviewed(i) ? 'Reviewed' : 'Pending'} | ${this.day(i.createdAt)}`;
  }

  exportPdf() {
    const page = this.sheet();
    if (page) this.print(page, 'Inbox report', [['Cases', this.filtered.map(i => this.line(i))]]);
  }

  handover() {
    const page = this.sheet();
    if (!page) return;
    const pending = this.items.filter(i => !this.reviewed(i));
    const awaited = this.items.flatMap(i => pendingLines(this.text(i)).map(l => `#${i.id} ${i.subject}: ${l}`));
    const make = (tasks: string[]) => this.print(page, 'Shift handover', [
      ['Urgent cases', pending.filter(i => this.urgent(i)).map(i => this.line(i))],
      ['Other pending cases', pending.filter(i => !this.urgent(i)).map(i => this.line(i))],
      ['Reports mentioned as awaited', awaited],
      ['Open tasks', tasks]
    ]);
    const today = new Date().toLocaleDateString('en-CA');
    this.http.get<any[]>(this.api.replace('/assistant', '/tasks')).subscribe({
      next: list => make(list.filter(t => t.status !== 'DONE').sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .map(t => `${t.dueDate < today ? 'LATE: ' : ''}${t.title} | ${t.assignee} | due ${t.dueDate}`)),
      error: () => make(['Could not load tasks. Check the Tasks tab.'])
    });
  }

  explain(i: InboxItem) {
    this.hindi[i.id] = { text: 'Likh raha hoon…' };
    const done = (text: string, ok = false) => { this.hindi[i.id] = { text, ok }; this.cdr.detectChanges(); };
    const ask = 'इस रिपोर्ट को मरीज़ के लिए आसान हिंदी (देवनागरी) में 5-6 छोटी पंक्तियों में समझाइए। ' +
      'सिर्फ़ रिपोर्ट में लिखी बातें बताइए। नई सलाह, दवा या निदान मत जोड़िए।';
    this.http.post<any>(this.api + '/chat', { messages: [{ role: 'user', text: ask }], context: this.text(i).slice(0, 8000) }).subscribe({
      next: r => done(r.reply || r.error, !!r.reply),
      error: () => done('Request failed.')
    });
  }

  printHindi(i: InboxItem) {
    const page = this.sheet();
    if (page) this.print(page, 'रिपोर्ट की जानकारी', [['सारांश', [this.hindi[i.id].text]]]);
  }

  triaging = false; triageNote = '';
  auto = localStorage.getItem('autoTriage') === 'on';

  ngOnChanges() { if (this.auto) this.triage(); }

  setAuto(event: Event) {
    this.auto = (event.target as HTMLInputElement).checked;
    localStorage.setItem('autoTriage', this.auto ? 'on' : 'off');
    if (this.auto) this.triage();
  }

  async triage() {
    if (this.triaging || !this.items.length) return;
    this.triaging = true; this.triageNote = '';
    const url = this.api.replace('/assistant', '/tasks');
    let added = 0;
    try {
      const tasks = await firstValueFrom(this.http.get<any[]>(url));
      // A case that already has a triage task is skipped, so it is never done twice.
      const todo = this.items.filter(i => !this.reviewed(i) && !tasks.some(t => t.title.startsWith(`Triage #${i.id}:`)))
        .sort((a, b) => Number(this.urgent(b)) - Number(this.urgent(a))).slice(0, 5);
      for (const i of todo) {
        const r = await firstValueFrom(this.http.post<any>(this.api + '/second-opinion', { text: this.text(i) }));
        if (r.error || !r.category) { this.triageNote = r.error || 'AI gave no answer.'; break; }
        const differs = r.category !== i.classification;
        const soon = differs || this.urgent(i);
        const what = differs ? `check category, AI says ${this.label(r.category)}` : this.urgent(i) ? 'urgent review' : 'review';
        const due = new Date(Date.now() + (soon ? 0 : 3 * 86400000)).toLocaleDateString('en-CA');
        await firstValueFrom(this.http.post(url, { title: `Triage #${i.id}: ${what} - ${i.subject}`.slice(0, 200), assignee: 'doctor', dueDate: due }));
        added++;
      }
    } catch {
      this.triageNote = 'Triage stopped: request failed.';
    }
    this.triaging = false;
    this.triageNote = `${added} task(s) added. ${this.triageNote}`;
    this.cdr.detectChanges();
  }

  elements(i: InboxItem) { return caseElements(i.extractedFacts || ''); }
  missing(i: InboxItem) { return this.elements(i).filter(e => !e.ok).map(e => e.name).join(', '); }
  followUp(i: InboxItem) {
    const body = `Hello,\n\nThank you for your report (reference #${i.id}). To process it we still need: ${this.missing(i)}.\n\nRegards,\nSafety team`;
    return `mailto:?subject=${encodeURIComponent('More information needed: report #' + i.id)}&body=${encodeURIComponent(body)}`;
  }

  // Saves a disagreement as a task, so it is still there after a reload.
  private flag(i: InboxItem, category: string) {
    const url = this.api.replace('/assistant', '/tasks');
    const title = `AI disagrees on #${i.id}: AI says ${this.label(category)}`;
    const failed = () => { this.opinions[i.id] += ' (Could not save the review task.)'; this.cdr.markForCheck(); };
    this.http.get<any[]>(url).subscribe({
      next: tasks => {
        if (tasks.some(t => t.title === title)) return;
        this.http.post(url, { title, assignee: 'doctor', dueDate: new Date().toLocaleDateString('en-CA') })
          .subscribe({ error: failed });
      },
      error: failed
    });
  }

  check(i: InboxItem) {
    this.opinions[i.id] = 'Checking…';
    const done = (t: string) => { this.opinions[i.id] = t; this.cdr.markForCheck(); };
    this.http.post<any>(this.api + '/second-opinion', { text: this.text(i) }).subscribe({
      next: r => {
        done(r.error || (r.category === i.classification
          ? '✅ AI agrees: ' : '🚩 Human review (task added): AI says ' + r.category + '. ') + r.reason);
        if (!r.error && r.category && r.category !== i.classification) this.flag(i, r.category);
      },
      error: () => done('Request failed.')
    });
  }

  ask(preset?: string) {
    const q = (preset ?? this.question).trim();
    if (!q || this.busy) return;
    this.chat.push({ role: 'user', text: q });
    this.question = ''; this.busy = true;
    const totals = `Total ${this.items.length}, pending ${this.pending}, reviewed ${this.items.length - this.pending}. ` +
      this.categories.map(c => `${c}: ${this.count(c)}`).join(', ');
    const context = totals + '\n\n' + this.items.slice(-10).map(i =>
      `#${i.id} ${i.subject} | ${i.classification} | ${this.reviewed(i) ? 'reviewed' : 'pending'}\n${this.text(i).slice(0, 1000)}`).join('\n\n');
    const done = (text: string, failed = false) => { this.chat.push({ role: 'ai', text, failed }); this.busy = false; this.cdr.markForCheck(); };
    this.http.post<any>(this.api + '/chat', { messages: this.chat.filter(m => !m.failed), context }).subscribe({
      next: r => done(r.reply || r.error, !r.reply),
      error: () => done('Request failed.', true)
    });
  }
}
