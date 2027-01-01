import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Screen } from '../core/base';
import { saveFile } from '../core/files';
import type { Key } from '../core/strings';
import { Icon } from './icon';
import { LoadingButton } from './loading-button';
import { Qr, qrCells } from './qr';
import { WhatsappLink } from './whatsapp-link';

@Component({
  selector: 'app-ticket',
  imports: [Qr, Icon, LoadingButton, WhatsappLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ticket.html',
})
export class Ticket extends Screen {
  ref = input.required<string>();
  booking = computed(() => this.db.bookings.find((booking) => booking.ref === this.ref())!);
  // Both can be missing for an old booking whose festival or day was taken off the website.
  festival = computed(() =>
    this.db.festivals.find((festival) => festival.id === this.booking().festivalId),
  );
  slot = computed(() => this.db.slots.find((slot) => slot.id === this.booking().slotId));
  festivalName = computed(() => this.localText(this.festival()?.name ?? this.db.temple.name));
  time = computed(() => (this.slot() ? this.i18n.slot(this.slot()!) : '–'));
  live = computed(() => ['confirmed', 'pending', 'checkedin'].includes(this.booking().status));
  statusKey = computed(() => ('s_' + this.booking().status) as Key);
  lines() {
    const booking = this.booking();
    return [
      this.festivalName(),
      this.i18n.date(booking.date),
      this.time(),
      `${booking.name}, ${this.i18n.people(booking.people)}`,
      this.t(this.statusKey()),
    ];
  }
  shareLines = computed(() => [
    this.localText(this.db.temple.name),
    ...this.lines(),
    `${this.t('ref')}: ${this.ref()}`,
    this.db.temple.mapUrl,
  ]);
  print() {
    window.print();
  }
  async copy() {
    try {
      await navigator.clipboard.writeText(this.ref());
      void this.alerts.success(this.t('copied'), this.ref());
    } catch {
      /* clipboard is blocked: the number stays on screen */
    }
  }

  async download() {
    await this.act(() => this.savePicture());
  }
  private async savePicture() {
    await document.fonts.ready;
    const width = 720;
    const height = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const drawing = canvas.getContext('2d')!;
    const sans = '"Inter","Hind Madurai",sans-serif';
    const serif = '"Manrope","Noto Serif Tamil",serif';
    const text = (words: string, y: number, font: string, size: number, color: string) => {
      do {
        drawing.font = `${font.startsWith('700') ? '700 ' : ''}${size}px ${font.replace('700 ', '')}`;
        size--;
      } while (drawing.measureText(words).width > width - 80);
      drawing.fillStyle = color;
      drawing.textAlign = 'center';
      drawing.fillText(words, width / 2, y);
    };
    drawing.fillStyle = '#fff';
    drawing.fillRect(0, 0, width, height);
    drawing.fillStyle = '#171c35';
    drawing.fillRect(0, 0, width, 140);
    drawing.fillStyle = '#c5a568';
    drawing.fillRect(0, 140, width, 4);
    text(this.localText(this.db.temple.name), 72, serif, 36, '#f7f5ef');
    text(this.localText(this.db.temple.place), 114, sans, 24, '#e2cd9c');
    const cells = qrCells(this.ref());
    const cellSize = Math.floor(400 / cells.length);
    const left = (width - cellSize * cells.length) / 2;
    drawing.fillStyle = '#000';
    cells.forEach((row, y) =>
      row.forEach(
        (dark, x) =>
          dark && drawing.fillRect(left + x * cellSize, 190 + y * cellSize, cellSize, cellSize),
      ),
    );
    text(this.ref(), 665, '700 ' + sans, 56, '#000');
    this.lines().forEach((line, index) => text(line, 735 + index * 52, sans, 32, '#252638'));
    drawing.fillStyle = '#171c35';
    drawing.fillRect(0, height - 40, width, 40);
    drawing.fillStyle = '#c5a568';
    drawing.fillRect(0, height - 44, width, 4);
    const blob = await new Promise<Blob>((done) =>
      canvas.toBlob((file) => done(file!), 'image/png'),
    );
    saveFile(`${this.ref()}.png`, blob);
  }
}
