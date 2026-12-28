import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';
import { PHOTOS, PhotoName } from '../shared/photos';

@Component({
  selector: 'app-temple', imports: [Icon, Reveal, PageHead], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-head photo="vimana" [heading]="b(db.temple.name)" [line]="t('ordinary')" />
  <section class="band"><div class="in split top">
    <article class="prose">
      <div appReveal><h2 class="title">{{ t('ourTemple') }}</h2><p>{{ b(db.temple.history) }}</p></div>
      <div appReveal><p class="eyebrow dark"><i></i>{{ t('heritage') }}</p><h2>{{ t('hTitle') }}</h2><p>{{ t('hIntro') }}</p></div>
      <figure appReveal><img src="images/mandapam.jpg" alt="" loading="lazy"><figcaption>© {{ photos.mandapam.by }} · {{ photos.mandapam.licence }}</figcaption></figure>
      <div appReveal><h3>{{ t('h1Title') }}</h3><p>{{ t('h1') }}</p><h3>{{ t('h2Title') }}</h3><p>{{ t('h2') }}</p><h3>{{ t('h3Title') }}</h3><p>{{ t('h3') }}</p>
        <p class="source"><a href="https://en.wikipedia.org/wiki/Ranganathaswamy_Temple,_Srirangam" target="_blank" rel="noopener">{{ t('source') }}</a></p></div>
    </article>
    <div class="aside sticky">
      <div class="sheet" appReveal><h2>{{ t('openHours') }}</h2>
        <ul class="hours">@for (h of db.temple.hours; track h.from) { <li><app-icon [name]="h.from < '12:00' ? 'sunrise' : 'moon'" /><span>{{ b(h.label) }}</span><b>{{ i.time(h.from) }} – {{ i.time(h.to) }}</b></li> }</ul></div>
      <div class="sheet" appReveal="1"><h2>{{ t('contact') }}</h2>
        <dl class="facts"><div><dt>{{ t('address') }}</dt><dd>{{ b(db.temple.address) }}</dd></div><div><dt>{{ t('phone') }}</dt><dd><a [href]="'tel:' + db.temple.phone.replaceAll(' ', '')">{{ db.temple.phone }}</a></dd></div></dl>
        <a class="btn line" [href]="db.temple.mapUrl" target="_blank" rel="noopener"><app-icon name="pin" />{{ t('openMap') }}</a></div>
    </div>
  </div></section>
  <section class="band tint" id="credits"><div class="in"><h2>{{ t('credits') }}</h2><p class="sub">{{ t('creditLine') }}</p>
    <ul class="credits">@for (p of names; track p) { <li><img [src]="'images/' + p + '.jpg'" alt="" loading="lazy"><p><a [href]="photos[p].source" target="_blank" rel="noopener">© {{ photos[p].by }}</a><br><a [href]="photos[p].licenceUrl" target="_blank" rel="noopener">{{ photos[p].licence }}</a></p></li> }</ul></div></section>`,
})
export class TemplePage extends Screen {
  readonly photos = PHOTOS;
  readonly names = Object.keys(PHOTOS) as PhotoName[];
}
