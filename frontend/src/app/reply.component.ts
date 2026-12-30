import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';

@Component({
  selector: 'app-reply',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="box">
    <b>✉️ Send reply</b>
    <p class="muted" *ngIf="!reviewed()">Accept or override the classification first.</p>
    <ng-container *ngIf="reviewed()">
      <input #to type="email" placeholder="Recipient email" [value]="address">
      <input #subject placeholder="Subject" [value]="'Re: ' + item.subject">
      <textarea #message rows="5">Hello,

We have received your message and our team has reviewed it.

Regards,
Clinevo team</textarea>
      <button type="button" [disabled]="busy()" (click)="send(to.value, subject.value, message.value)">
        {{ busy() ? 'Sending...' : 'Send email' }}
      </button>
    </ng-container>
    <p [class.bad]="failed()">{{ status() }}</p>
  </div>`,
  styles: [`.box{margin-top:14px;padding:14px;border:1px solid #e2e8f0;border-radius:12px;display:flex;flex-direction:column;gap:8px;color:#1e293b}
  input,textarea{padding:10px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  button{align-self:flex-start;padding:9px 16px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer}
  button:disabled{opacity:.5}.muted{color:#64748b}.bad{color:#b91c1c}`]
})
export class ReplyComponent implements OnInit {
  @Input() item: any;
  // passed on its own so the box refreshes as soon as Accept/Override changes it
  @Input() decision: string | undefined;
  private http = inject(HttpClient);
  address = '';
  busy = signal(false);
  status = signal('');
  failed = signal(false);

  ngOnInit() {
    this.address = (this.item.sender || '').match(/[^\s<>]+@[^\s<>]+/)?.[0] || '';
  }

  reviewed() {
    return ['ACCEPTED', 'OVERRIDDEN'].includes(this.decision ?? '');
  }

  send(to: string, subject: string, message: string) {
    const base = location.port === '4200' ? 'http://localhost:8080' : '';
    this.busy.set(true);
    this.status.set('');
    this.http.post(`${base}/api/inbox/${this.item.id}/reply`, { to: to.trim(), subject, message }).subscribe({
      next: () => this.done('Email sent.', false),
      error: e => this.done(
        e.status === 403 ? 'Only admin or doctor can send email.'
          : e.status === 503 ? 'Email is not set up on the server.'
          : 'Email not sent. Check the address and Render logs.', true)
    });
  }

  private done(text: string, failed: boolean) {
    this.busy.set(false);
    this.status.set(text);
    this.failed.set(failed);
  }
}
