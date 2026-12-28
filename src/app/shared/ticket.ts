import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Screen } from '../core/base';
import { inFrame, saveFile } from '../core/files';
import type { Key } from '../core/strings';
import { Icon } from './icon';
import { Qr, qrCells } from './qr';

@Component({
  selector: 'app-ticket', imports: [Qr, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <article class="ticket" [class.off]="!live()">
    <header><strong>{{ b(db.temple.name) }}</strong><span>{{ b(db.temple.place) }}</span></header>
    <div class="body">
      <div class="code">@if (live()) { <app-qr [text]="ref()" /> } <p class="ref">{{ ref() }}</p>@if (live()) { <p class="hint">{{ t('showGate') }}</p><button class="copy noprint" type="button" (click)="copy()">{{ t('copy') }}</button> }</div>
      <dl>
        <div><dt>{{ t('status') }}</dt><dd><span class="tag {{ bk().status }}">{{ t(st()) }}</span></dd></div>
        <div><dt>{{ t('festival') }}</dt><dd>{{ b(fest().name) }}</dd></div>
        <div><dt>{{ t('date') }}</dt><dd>{{ i.date(bk().date) }}</dd></div>
        <div><dt>{{ t('time') }}</dt><dd>{{ i.slot(slot()) }}</dd></div>
        <div><dt>{{ t('name') }}</dt><dd>{{ bk().name }}</dd></div>
        <div><dt>{{ t('count') }}</dt><dd>{{ i.people(bk().people) }}</dd></div>
      </dl>
    </div>
  </article>
  @if (live()) {
    <div class="row noprint">
      <button class="btn" type="button" (click)="download()"><app-icon name="download" />{{ t('download') }}</button>
      @if (!framed) { <button class="btn line" type="button" (click)="print()"><app-icon name="print" />{{ t('print') }}</button> }
      <a class="btn line" [href]="share()" target="_blank" rel="noopener"><app-icon name="share" />{{ t('whatsapp') }}</a>
    </div>
  }`,
})
export class Ticket extends Screen {
  ref = input.required<string>();
  framed = inFrame;
  bk = computed(() => this.db.bookings.find(b => b.ref === this.ref())!);
  fest = computed(() => this.db.festivals.find(f => f.id === this.bk().festivalId)!);
  slot = computed(() => this.db.slots.find(s => s.id === this.bk().slotId)!);
  live = computed(() => ['confirmed', 'pending', 'checkedin'].includes(this.bk().status));
  st = computed(() => ('s_' + this.bk().status) as Key);
  lines() { const b = this.bk(); return [this.b(this.fest().name), this.i.date(b.date), this.i.slot(this.slot()), `${b.name}, ${this.i.people(b.people)}`, this.t(this.st())]; }
  share() { return 'https://wa.me/?text=' + encodeURIComponent([this.b(this.db.temple.name), ...this.lines(), `${this.t('ref')}: ${this.ref()}`].join('\n')); }
  print() { window.print(); }
  async copy() {
    try { await navigator.clipboard.writeText(this.ref()); this.toast.show(this.t('copied')); }
    catch { /* clipboard is blocked: the number stays on screen */ }
  }

  async download() {
    await document.fonts.ready;
    const W = 720, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!, sans = '"Inter","Hind Madurai",sans-serif', serif = '"Manrope","Noto Serif Tamil",serif';
    const text = (s: string, y: number, font: string, size: number, color: string) => { do { g.font = `${font.startsWith('700') ? '700 ' : ''}${size}px ${font.replace('700 ', '')}`; size--; } while (g.measureText(s).width > W - 80); g.fillStyle = color; g.textAlign = 'center'; g.fillText(s, W / 2, y); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#171c35'; g.fillRect(0, 0, W, 140); g.fillStyle = '#c5a568'; g.fillRect(0, 140, W, 4);
    text(this.b(this.db.temple.name), 72, serif, 36, '#f7f5ef'); text(this.b(this.db.temple.place), 114, sans, 24, '#e2cd9c');
    const cells = qrCells(this.ref()), u = Math.floor(400 / cells.length), x0 = (W - u * cells.length) / 2;
    g.fillStyle = '#000'; cells.forEach((r, y) => r.forEach((d, x) => d && g.fillRect(x0 + x * u, 190 + y * u, u, u)));
    text(this.ref(), 665, '700 ' + sans, 56, '#000');
    this.lines().forEach((l, k) => text(l, 735 + k * 52, sans, 32, '#252638'));
    g.fillStyle = '#171c35'; g.fillRect(0, H - 40, W, 40); g.fillStyle = '#c5a568'; g.fillRect(0, H - 44, W, 4);
    const blob = await new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/png'));
    if (!(await saveFile(`${this.ref()}.png`, blob))) this.toast.show(this.t('cantSave'));
  }
}
