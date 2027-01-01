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
  private video = viewChild<ElementRef<HTMLVideoElement>>('video');
  today = this.api.now().slice(0, 10);
  slotId = signal('');
  query = signal('');
  matches = signal<Booking[]>([]);
  ref = signal('');
  actual = signal(1);
  scanning = signal(false);
  walkInError = signal('');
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
      this.slots().find((s) => this.rules.slotEnd(s) > this.api.now()) ??
      this.slots()[0],
  );
  /** Two festivals can share a day; then each time slot also says which one it belongs to. */
  manyFestivals = computed(() => new Set(this.slots().map((s) => s.festivalId)).size > 1);
  private inSlot = computed(() =>
    this.db.bookings.filter((b) => b.slotId === this.slot()?.id && this.rules.isActive(b)),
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
  current = computed(() => this.db.bookings.find((b) => b.ref === this.ref()));
  verdict = computed<{ kind: 'yes' | 'warn' | 'no'; text: string }>(() => {
    const booking = this.current()!;
    if (booking.status === 'checkedin')
      return { kind: 'no', text: this.t('e_already_in', this.i18n.dateTime(booking.checkedInAt!)) };
    if (booking.status === 'pending') return { kind: 'no', text: this.t('e_not_approved') };
    if (booking.status !== 'confirmed') return { kind: 'no', text: this.t('e_not_active') };
    if (booking.date !== this.today)
      return { kind: 'no', text: this.t('otherDay', this.i18n.date(booking.date)) };
    return booking.slotId === this.slot()?.id
      ? { kind: 'yes', text: this.t('okEnter') }
      : { kind: 'warn', text: this.t('otherSlot', this.i18n.slot(this.slotOf(booking))) };
  });
  festivalOf(id: string) {
    const festival = this.db.festivals.find((f) => f.id === id);
    return festival ? this.localText(festival.name) : '';
  }
  slotOf(booking: Booking) {
    return this.db.slots.find((s) => s.id === booking.slotId)!;
  }
  hideMobile(mobile: string) {
    return '••••••' + mobile.slice(-4);
  }
  pick(booking: Booking) {
    this.stop();
    this.error.set('');
    this.matches.set([]);
    this.actual.set(booking.people);
    this.ref.set(booking.ref);
    setTimeout(() =>
      document.querySelector('.gate .card')?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
    );
  }
  search(text: string) {
    const wanted = text.trim().toUpperCase();
    this.error.set('');
    this.matches.set([]);
    const found = /^\d{10}$/.test(wanted)
      ? this.db.bookings
          .filter((b) => b.mobile === wanted)
          .sort((a, b) => Number(b.date === this.today) - Number(a.date === this.today))
      : this.db.bookings.filter(
          (b) => b.ref === (wanted.startsWith('OAT-') ? wanted : 'OAT-' + wanted),
        );
    if (found.length === 1) this.pick(found[0]);
    else if (found.length) this.matches.set(found);
    else this.error.set(this.t('e_not_found'));
  }
  async checkIn(booking: Booking) {
    if (
      await this.act(
        () => this.api.checkIn(booking.ref, this.actual()),
        this.t('inDone', booking.name),
      )
    )
      this.next();
  }
  next() {
    this.ref.set('');
    this.query.set('');
    this.error.set('');
    setTimeout(() => document.getElementById('q')?.focus());
  }
  async addWalkIns(count: number) {
    this.walkInError.set('');
    const earlierError = this.error();
    if (!(await this.act(() => this.api.walkIns(this.slot()!.id, count))))
      this.walkInError.set(this.error());
    this.error.set(earlierError);
  }
  signOut() {
    this.auth.set(null);
    void this.router.navigate(['/login']);
  }

  async scan() {
    this.error.set('');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      const video = this.video()!.nativeElement;
      video.srcObject = this.stream;
      await video.play();
      this.scanning.set(true);
      const canvas = document.createElement('canvas');
      const drawing = canvas.getContext('2d', { willReadFrequently: true })!;
      const tick = () => {
        if (!this.scanning()) return;
        if (video.videoWidth) {
          const scale = Math.min(1, 640 / video.videoWidth);
          canvas.width = video.videoWidth * scale;
          canvas.height = video.videoHeight * scale;
          drawing.drawImage(video, 0, 0, canvas.width, canvas.height);
          const code = jsQR(
            drawing.getImageData(0, 0, canvas.width, canvas.height).data,
            canvas.width,
            canvas.height,
          );
          if (code?.data) {
            this.stop();
            this.query.set(code.data);
            this.search(code.data);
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
    this.scanning.set(false);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
  }
  ngOnDestroy() {
    this.stop();
  }
}
