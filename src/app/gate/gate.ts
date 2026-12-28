import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import jsQR from 'jsqr';
import { Access } from '../core/access';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import { Radio, RadioGroup, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import type { Booking } from '../core/models';
import { Icon } from '../shared/icon';
import { Count } from '../shared/motion';
import { Qty } from '../shared/qty';

@Component({
  selector: 'app-gate',
  imports: [FormsModule, RouterLink, Qty, Icon, Count, TextField, Radio, RadioGroup, LoadingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'gate' },
  templateUrl: './gate.html',
})
export class Gate extends Screen implements OnDestroy {
  auth = inject(Auth);
  access = inject(Access);
  private router = inject(Router);
  private v = viewChild<ElementRef<HTMLVideoElement>>('v');
  today = this.api.now().slice(0, 10);
  slotId = signal('');
  q = signal('');
  hits = signal<Booking[]>([]);
  ref = signal('');
  actual = signal(1);
  cam = signal(false);
  werr = signal('');
  private stream?: MediaStream;
  slots = computed(() =>
    this.db.slots
      .filter(
        (s) =>
          s.date === this.today &&
          this.db.festivals.some((f) => f.id === s.festivalId && f.status === 'published'),
      )
      .sort((a, b) => a.start.localeCompare(b.start)),
  );
  slot = computed(
    () =>
      this.slots().find((s) => s.id === this.slotId()) ??
      this.slots().find((s) => this.R.slotEnd(s) > this.api.now()) ??
      this.slots()[0],
  );
  /** Two festivals can share a day; then each time slot also says which one it belongs to. */
  manyFestivals = computed(() => new Set(this.slots().map((s) => s.festivalId)).size > 1);
  private inSlot = computed(() =>
    this.db.bookings.filter((b) => b.slotId === this.slot()?.id && this.R.isActive(b)),
  );
  booked = computed(() => this.inSlot().reduce((n, b) => n + b.people, 0));
  came = computed(() => this.inSlot().reduce((n, b) => n + (b.actual ?? 0), 0));
  /** The latest check-ins for today's slots, newest first. */
  arrivals = computed(() =>
    this.db.bookings
      .filter((b) => b.status === 'checkedin' && b.date === this.today && !!b.checkedInAt)
      .sort((a, b) => b.checkedInAt!.localeCompare(a.checkedInAt!))
      .slice(0, 8),
  );
  cur = computed(() => this.db.bookings.find((b) => b.ref === this.ref()));
  verdict = computed<{ kind: 'yes' | 'warn' | 'no'; text: string }>(() => {
    const b = this.cur()!;
    if (b.status === 'checkedin')
      return { kind: 'no', text: this.t('e_already_in', this.i.dateTime(b.checkedInAt!)) };
    if (b.status === 'pending') return { kind: 'no', text: this.t('e_not_approved') };
    if (b.status !== 'confirmed') return { kind: 'no', text: this.t('e_not_active') };
    if (b.date !== this.today) return { kind: 'no', text: this.t('otherDay', this.i.date(b.date)) };
    return b.slotId === this.slot()?.id
      ? { kind: 'yes', text: this.t('okEnter') }
      : { kind: 'warn', text: this.t('otherSlot', this.i.slot(this.slotOf(b))) };
  });
  festivalOf(id: string) {
    const festival = this.db.festivals.find((f) => f.id === id);
    return festival ? this.b(festival.name) : '';
  }
  slotOf(b: Booking) {
    return this.db.slots.find((s) => s.id === b.slotId)!;
  }
  mask(m: string) {
    return '••••••' + m.slice(-4);
  }
  pick(b: Booking) {
    this.stop();
    this.error.set('');
    this.hits.set([]);
    this.actual.set(b.people);
    this.ref.set(b.ref);
    setTimeout(() =>
      document.querySelector('.gate .card')?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
    );
  }
  look(text: string) {
    const q = text.trim().toUpperCase();
    this.error.set('');
    this.hits.set([]);
    const found = /^\d{10}$/.test(q)
      ? this.db.bookings
          .filter((b) => b.mobile === q)
          .sort((a, b) => Number(b.date === this.today) - Number(a.date === this.today))
      : this.db.bookings.filter((b) => b.ref === (q.startsWith('OAT-') ? q : 'OAT-' + q));
    if (found.length === 1) this.pick(found[0]);
    else if (found.length) this.hits.set(found);
    else this.error.set(this.t('e_not_found'));
  }
  async enter(b: Booking) {
    if (await this.act(() => this.api.checkIn(b.ref, this.actual()), this.t('inDone', b.name)))
      this.next();
  }
  next() {
    this.ref.set('');
    this.q.set('');
    this.error.set('');
    setTimeout(() => document.getElementById('q')?.focus());
  }
  async walk(n: number) {
    this.werr.set('');
    const keep = this.error();
    if (!(await this.act(() => this.api.walkIns(this.slot()!.id, n)))) this.werr.set(this.error());
    this.error.set(keep);
  }
  out() {
    this.auth.set(null);
    void this.router.navigate(['/login']);
  }

  async scan() {
    this.error.set('');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      const v = this.v()!.nativeElement;
      v.srcObject = this.stream;
      await v.play();
      this.cam.set(true);
      const c = document.createElement('canvas'),
        g = c.getContext('2d', { willReadFrequently: true })!;
      const tick = () => {
        if (!this.cam()) return;
        if (v.videoWidth) {
          const k = Math.min(1, 640 / v.videoWidth);
          c.width = v.videoWidth * k;
          c.height = v.videoHeight * k;
          g.drawImage(v, 0, 0, c.width, c.height);
          const hit = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
          if (hit?.data) {
            this.stop();
            this.q.set(hit.data);
            this.look(hit.data);
            return;
          }
        }
        setTimeout(tick, 120);
      };
      tick();
    } catch {
      this.stop();
      this.error.set(this.t('noCam'));
    }
  }
  stop() {
    this.cam.set(false);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
  }
  ngOnDestroy() {
    this.stop();
  }
}
