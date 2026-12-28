import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import type { Key } from '../core/strings';
import { Icon } from '../shared/icon';
import { PageHead } from '../shared/page-head';

interface Question {
  ask: Key;
  answer: Key;
  /** Fills {0} in the answer. */
  value?: number;
}

@Component({
  selector: 'app-help',
  imports: [RouterLink, Icon, PageHead],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './help.html',
})
export class Help extends Screen {
  /** The numbers come from the settings, so the answers stay right when a rule changes. */
  questions = computed<Question[]>(() => [
    { ask: 'hqBook', answer: 'haBook' },
    { ask: 'hqAccount', answer: 'haAccount' },
    { ask: 'hqPeople', answer: 'haPeople', value: this.db.settings.maxPeople },
    { ask: 'hqOrdinary', answer: 'ordinary' },
    { ask: 'hqGate', answer: 'haGate' },
    { ask: 'hqForgot', answer: 'haForgot' },
    { ask: 'hqChange', answer: 'haChange', value: this.db.settings.cancelHours },
    { ask: 'hqWaiting', answer: 'haWaiting' },
    { ask: 'hqTwice', answer: 'haTwice' },
    { ask: 'hqAssist', answer: 'haAssist' },
  ]);
}
