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
import { RouterLink } from '@angular/router';
import jsQR from 'jsqr';
import { Access } from '../core/access';
import { Screen } from '../core/base';
import { Radio, RadioGroup, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import type { GateBooking, GateDay } from '../core/models';
import { Icon } from '../shared/icon';
import { Count } from '../shared/motion';
import { Qty } from '../shared/qty';

const REFRESH_EVERY = 15_000;

@Component({
  selector: 'app-gate',
  imports: [FormsModule, RouterLink, Qty, Icon, Count, TextField, Radio, RadioGroup, LoadingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'gate' },
  templateUrl: './gate.html',
})
export class Gate extends Screen implements OnDestroy {
  access = inject(Access);
  private video = viewChild<ElementRef<HTMLVideoElement>>('video');
  /** Read from the server again and again, because several gates work at the same time. */
  day = signal<GateDay | null>(null);
  dayError = signal('');
  today = computed(() => this.day()?.date ?? this.api.now().slice(0, 10));
  slotId = signal('');
  query = signal('');
  matches = signal<GateBooking[]>([]);
  current = signal<GateBooking | null>(null);
  actual = signal(1);
  scanning = signal(false);
  walkInError = signal('');
  private stream?: MediaStream;
  private timer = window.setInterval(() => {
    if (!document.hidden) void this.refreshDay();
  }, REFRESH_EVERY);
  private latestRead = 0;

  slots = computed(() => this.day()?.slots ?? []);
  arrivals = computed(() => this.day()?.arrivals ?? []);
  slot = computed(
    () =>
      this.slots().find((slot) => slot.id === this.slotId()) ??
      this.slots().find((slot) => this.rules.slotEnd(slot) > this.api.now()) ??
      this.slots()[0],
  );
  /** Two festivals can share a day; then each time slot also says which one it belongs to. */
  manyFestivals = computed(() => new Set(this.slots().map((slot) => slot.festivalId)).size > 1);
  verdict = computed<{ kind: 'yes' | 'warn' | 'no'; text: string }>(() => {
    const booking = this.current()!;
    if (booking.status === 'checkedin')
      return { kind: 'no', text: this.t('e_already_in', this.i18n.dateTime(booking.checkedInAt!)) };
    if (booking.status === 'pending') return { kind: 'no', text: this.t('e_not_approved') };
    if (booking.status !== 'confirmed') return { kind: 'no', text: this.t('e_not_active') };
    if (booking.date !== this.today())
      return { kind: 'no', text: this.t('otherDay', this.i18n.date(booking.date)) };
    return booking.slotId === this.slot()?.id
      ? { kind: 'yes', text: this.t('okEnter') }
      : { kind: 'warn', text: this.t('otherSlot', this.i18n.slot(booking)) };
  });

  constructor() {
    super();
    void this.refreshDay();
  }
  /** Keeps the last counts when the connection is gone, and says that they may be old. */
  async refreshDay() {
    const read = ++this.latestRead;
    try {
      const day = await this.api.gateDay();
      if (read !== this.latestRead) return;
      this.day.set(day);
      this.dayError.set('');
    } catch (problem) {
      if (read === this.latestRead) this.dayError.set(this.message(problem));
    }
  }
  pick(booking: GateBooking) {
    this.stop();
    this.error.set('');
    this.matches.set([]);
    this.actual.set(booking.people);
    this.current.set(booking);
    setTimeout(() =>
      document.querySelector('.gate .card')?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
    );
  }
  async search(text: string) {
    this.matches.set([]);
    const found = await this.act(() => this.api.searchGate(text));
    if (!found) return;
    const bookings = found.value;
    if (bookings.length === 1) this.pick(bookings[0]);
    else if (bookings.length) this.matches.set(bookings);
    else this.error.set(this.t('e_not_found'));
  }
  async checkIn(booking: GateBooking) {
    const done = await this.act(
      () => this.api.checkIn(booking.ref, this.actual()),
      this.t('inDone', booking.name),
    );
    void this.refreshDay();
    if (done) this.next();
  }
  next() {
    this.current.set(null);
    this.query.set('');
    this.error.set('');
    setTimeout(() => document.getElementById('q')?.focus());
  }
  async addWalkIns(count: number) {
    this.walkInError.set('');
    const earlierError = this.error();
    const done = await this.act(async () => {
      await this.api.walkIns(this.slot()!.id, count);
      await this.refreshDay();
    });
    if (!done) this.walkInError.set(this.error());
    this.error.set(earlierError);
  }
  signOut() {
    void this.access.signOut();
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
            void this.search(code.data);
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
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
  }
  ngOnDestroy() {
    clearInterval(this.timer);
    this.stop();
  }
}
