import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import type { Key } from '../core/strings';
import { Brand } from '../shared/brand';
import { Icon, IconName } from '../shared/icon';

interface Hit { icon: IconName; title: string; note: string; path: string; query?: Record<string, string> }
const COLLAPSED = 'temple-admin-narrow';

@Component({
  selector: 'app-admin', imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive, Icon, Brand], changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'admin', '[class.narrow-side]': 'narrow()', '(document:keydown.escape)': 'closeAll()', '(document:click)': 'outside($event)', '(document:keydown.meta.k)': 'focusSearch($event)', '(document:keydown.control.k)': 'focusSearch($event)' },
  template: `<aside [class.show]="open()">
    <div class="who"><app-brand /><p><strong>{{ b(db.temple.name) }}</strong><span>{{ t('crumb') }}</span></p></div>
    <nav (click)="open.set(false)">@for (l of links; track l[0]) { <a [routerLink]="l[0]" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: l[0] === '/admin' }" [title]="t(l[1])"><app-icon [name]="l[2]" /><span>{{ t(l[1]) }}</span></a> }</nav>
    <div class="foot2">
      <a routerLink="/gate" [title]="t('gate')"><app-icon name="gate" /><span>{{ t('gate') }}</span></a>
      <a routerLink="/" [title]="t('website')"><app-icon name="globe" /><span>{{ t('website') }}</span></a>
      <button class="collapse" type="button" (click)="toggleSide()" [attr.aria-pressed]="narrow()" [title]="t('collapse')"><app-icon name="chevron" /><span>{{ t('collapse') }}</span></button>
    </div></aside>
  @if (open()) { <button class="shade" type="button" (click)="open.set(false)" [attr.aria-label]="t('close')"></button> }
  <div class="work">
    <header class="topbar">
      <button class="iconbtn menu" type="button" (click)="open.set(!open())" [attr.aria-expanded]="open()" [attr.aria-label]="t('menu')"><app-icon name="menu" /></button>
      <nav class="crumbs" aria-label="Breadcrumb"><a routerLink="/admin">{{ t('crumb') }}</a><span aria-hidden="true">/</span><b aria-current="page">{{ t(here()) }}</b></nav>
      <div class="finder">
        <app-icon name="search" />
        <input #search type="search" id="gs" autocomplete="off" [placeholder]="t('findAll')" [attr.aria-label]="t('findAll')" [ngModel]="query()" (ngModelChange)="query.set($event)" (keydown.enter)="first()">
        @if (query().trim()) {
          <div class="pop results">
            @for (h of hits(); track h.title + h.note) { <a [routerLink]="h.path" [queryParams]="h.query ?? {}" (click)="query.set('')"><app-icon [name]="h.icon" /><span><b>{{ h.title }}</b><small>{{ h.note }}</small></span></a> }
            @empty { <p class="sub">{{ t('noMatch') }}</p> }
          </div>
        }
      </div>
      <button class="iconbtn text" type="button" (click)="i.toggle()">{{ i.lang() === 'ta' ? 'EN' : 'த' }}<span class="hide">{{ i.lang() === 'ta' ? 'English' : 'தமிழ்' }}</span></button>
      <details class="menuwrap" #bell><summary class="iconbtn" [attr.aria-label]="t('notifications')"><app-icon name="bell" />@if (count()) { <b class="count">{{ count() }}</b> }</summary>
        <div class="pop" (click)="bell.open = false"><h2>{{ t('notifications') }}</h2>
          @if (pending()) { <a routerLink="/admin/bookings" [queryParams]="{ status: 'pending' }"><app-icon name="ticket" />{{ t('pendingN', pending()) }}</a> }
          @for (n of urgent(); track n.id) { <a routerLink="/admin/notices"><app-icon name="alert" />{{ b(n.text) }}</a> }
          @if (!count()) { <p class="sub">{{ t('nothing') }}</p> }
        </div></details>
      <details class="menuwrap" #me><summary class="profile" [attr.aria-label]="t('profile')"><span class="avatar">{{ auth.user()?.name?.charAt(0) }}</span><span class="hide"><b>{{ auth.user()?.name }}</b><small>{{ t(role()) }}</small></span><app-icon name="down" /></summary>
        <div class="pop" (click)="me.open = false"><a routerLink="/admin/settings"><app-icon name="gear" />{{ t('settings') }}</a><a routerLink="/"><app-icon name="globe" />{{ t('website') }}</a><button type="button" (click)="out()"><app-icon name="logout" />{{ t('signOut') }}</button></div></details>
    </header>
    <main><router-outlet /><p class="sampleline">{{ t('sample', i.dateTime(api.now())) }}</p></main>
  </div>`,
})
export class AdminShell extends Screen {
  auth = inject(Auth); private router = inject(Router);
  private host: HTMLElement = inject(ElementRef).nativeElement;
  private box = viewChild<ElementRef<HTMLInputElement>>('search');
  open = signal(false); query = signal('');
  narrow = signal(this.saved());
  links: [string, Key, IconName][] = [['/admin', 'dashboard', 'grid'], ['/admin/festivals', 'festivals', 'festival'], ['/admin/slots', 'slots', 'clock'], ['/admin/bookings', 'bookings', 'ticket'], ['/admin/services', 'services', 'lotus'], ['/admin/notices', 'notices', 'megaphone'], ['/admin/audit', 'audit', 'history'], ['/admin/settings', 'settings', 'gear']];
  private url = toSignal(this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  here = computed(() => { const path = this.url().split('?')[0]; return this.links.find(l => l[0] === path)?.[1] ?? 'dashboard'; });
  pending = computed(() => this.db.bookings.filter(b => b.status === 'pending').length);
  urgent = computed(() => this.db.announcements.filter(n => n.active && n.urgent));
  count = computed(() => this.pending() + this.urgent().length);
  /** Pages, festivals and bookings that match what is typed. */
  hits = computed<Hit[]>(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return [];
    const pages: Hit[] = this.links.filter(l => this.t(l[1]).toLowerCase().includes(q)).map(l => ({ icon: l[2], title: this.t(l[1]), note: this.t('pagesH'), path: l[0] }));
    const festivals: Hit[] = this.db.festivals.filter(f => f.name.en.toLowerCase().includes(q) || f.name.ta.includes(q)).map(f => ({ icon: 'festival', title: this.b(f.name), note: this.t('festivals'), path: '/admin/slots', query: { festival: f.id } }));
    const bookings: Hit[] = q.length < 2 ? [] : this.db.bookings.filter(b => b.ref.toLowerCase().includes(q) || b.name.toLowerCase().includes(q) || b.mobile.includes(q)).slice(0, 5)
      .map(b => ({ icon: 'ticket', title: b.name, note: `${b.ref} · ${this.i.shortDate(b.date)} · ${this.t(('s_' + b.status) as Key)}`, path: '/admin/bookings', query: { q: b.ref } }));
    return [...pages, ...festivals, ...bookings].slice(0, 9);
  });
  role() { return ('r_' + (this.auth.user()?.role ?? 'admin')) as Key; }
  first() { const h = this.hits()[0]; if (h) { this.query.set(''); void this.router.navigate([h.path], { queryParams: h.query }); } }
  focusSearch(e: Event) { e.preventDefault(); this.box()?.nativeElement.focus(); }
  closeAll() { this.open.set(false); this.query.set(''); this.host.querySelectorAll('details[open]').forEach(d => ((d as HTMLDetailsElement).open = false)); }
  /** A click anywhere else closes the open menus. */
  outside(e: Event) {
    this.host.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(d => { if (!d.contains(e.target as Node)) d.open = false; });
    if (!(e.target as HTMLElement).closest?.('.finder')) this.query.set('');
  }
  toggleSide() { this.narrow.update(v => !v); try { localStorage.setItem(COLLAPSED, this.narrow() ? '1' : ''); } catch { /* optional */ } }
  private saved() { try { return !!localStorage.getItem(COLLAPSED); } catch { return false; } }
  out() { this.auth.set(null); void this.router.navigate(['/login']); }
}
