// Regenerates the dummy JSON in public/data. Run: npm run data
import { writeFileSync } from 'node:fs';
let seed = 20261228;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const pad = (n) => String(n).padStart(2, '0');
const save = (n, d) =>
  writeFileSync(
    new URL(`../public/data/${n}.json`, import.meta.url),
    Array.isArray(d)
      ? '[\n' + d.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n'
      : JSON.stringify(d, null, 2) + '\n',
  );

save('temple', {
  name: { ta: 'ஸ்ரீ ரங்கநாதர் திருக்கோயில்', en: 'Sri Ranganathar Temple' },
  place: { ta: 'மேச்சேரி, தமிழ்நாடு', en: 'Mecheri, Tamil Nadu' },
  deity: {
    ta: 'ஸ்ரீ ரங்கநாதர், பெருமாளின் (திருமால்) வடிவம். ஆதிசேஷன் மீது பள்ளிகொண்ட கோலத்தில் பெருமாளை இப்பெயரில் வழிபடுகின்றனர்.',
    en: 'Sri Ranganathar is a form of Perumal (Lord Vishnu). Devotees worship Perumal by this name in his resting form, lying on the serpent Adisesha.',
  },
  history: {
    ta: 'கோயில் வரலாறு, கோயில் நிர்வாகம் தரும் தகவலின்படி இங்கே இடம்பெறும்.',
    en: 'The temple history will appear here, in the words supplied by temple management.',
  },
  hours: [
    { label: { ta: 'காலை', en: 'Morning' }, from: '06:00', to: '12:00' },
    { label: { ta: 'மாலை', en: 'Evening' }, from: '16:00', to: '20:30' },
  ],
  address: {
    ta: 'VW3X+GXM, மேச்சேரி, தமிழ்நாடு 636451',
    en: 'VW3X+GXM, Mecheri, Tamil Nadu 636451',
  },
  phone: '+91 90000 00000',
  mapUrl: 'https://www.google.com/maps?cid=1331867440365934016',
});
save('settings', {
  demoNow: '2026-12-18T06:40',
  maxPeople: 6,
  cancelHours: 12,
  servicesEnabled: true,
  retentionDays: 90,
});
save('users', [
  { id: 'u1', name: 'Kavitha R', username: 'kavitha', role: 'super', active: true },
  { id: 'u2', name: 'Murugesan P', username: 'murugesan', role: 'admin', active: true },
  { id: 'u3', name: 'Selvi K', username: 'selvi', role: 'staff', active: true },
  { id: 'u4', name: 'Arun S', username: 'arun', role: 'staff', active: true },
]);

const D = (date, open, closesAt) => ({ date, open, closesAt });
// Saturdays of Purattasi 2027. The temple should check them against its own calendar.
const SATURDAYS = ['2027-09-18', '2027-09-25', '2027-10-02', '2027-10-09', '2027-10-16'];
const festivals = [
  {
    id: 'margazhi',
    art: 'lamp',
    status: 'published',
    needsApproval: false,
    name: { ta: 'மார்கழி சிறப்பு வழிபாடு', en: 'Margazhi special worship' },
    desc: {
      ta: 'மார்கழி மாத அதிகாலை வழிபாடு. கூட்டத்தைச் சீராக்க இந்த நாட்களுக்கு மட்டும் முன்பதிவு.',
      en: 'Early-morning worship in the month of Margazhi. Booking is used on these days only, to keep the crowd comfortable.',
    },
    activities: [
      { ta: 'காலை வழிபாடு', en: 'Morning worship' },
      { ta: 'பிரசாதம் வழங்குதல்', en: 'Prasadam distribution' },
    ],
    instructions: {
      ta: 'உங்கள் நேரத்திற்கு 15 நிமிடம் முன்பு வரவும். முன்பதிவு எண்ணைக் காட்டவும்.',
      en: 'Come 15 minutes before your time. Show your booking number at the gate.',
    },
    dates: [
      D('2026-12-16', true, '2026-12-16T06:00'),
      D('2026-12-17', true, '2026-12-17T06:00'),
      D('2026-12-18', true, '2026-12-18T10:00'),
      D('2026-12-19', true, '2026-12-19T06:00'),
    ],
  },
  {
    id: 'vaikunta',
    art: 'gopuram',
    status: 'published',
    needsApproval: false,
    name: { ta: 'வைகுண்ட ஏகாதசி', en: 'Vaikunta Ekadasi' },
    desc: {
      ta: 'பெருமாள் வழிபாட்டில் முக்கியமான நாள். இந்த நாளுக்கும் அடுத்த இரண்டு நாட்களுக்கும் தரிசன நேரத்தை முன்பதிவு செய்து வரலாம்.',
      en: 'An important day in the worship of Perumal. Book a time for this day or the two days after it, so that your family can visit without a long wait.',
    },
    activities: [
      { ta: 'சிறப்பு வழிபாடு', en: 'Special worship' },
      { ta: 'சுவாமி ஊர்வலம்', en: 'Procession' },
      { ta: 'பிரசாதம் வழங்குதல்', en: 'Prasadam distribution' },
    ],
    instructions: {
      ta: 'முதியோருக்கும் மாற்றுத்திறனாளிகளுக்கும் உதவி உண்டு. முன்பதிவில் குறிப்பிடவும்.',
      en: 'Help is available for elderly and disabled devotees. Please mark it in your booking.',
    },
    dates: [
      D('2026-12-20', true, '2026-12-19T18:00'),
      D('2026-12-21', true, '2026-12-20T18:00'),
      D('2026-12-22', true, '2026-12-21T18:00'),
    ],
  },
  {
    id: 'lamp',
    art: 'lamp',
    status: 'published',
    needsApproval: true,
    name: { ta: 'திருவிளக்கு வழிபாடு', en: 'Lamp worship' },
    desc: {
      ta: 'மாலையில் திருவிளக்கு வழிபாடு. முன்பதிவுகளைக் கோயில் நிர்வாகம் உறுதி செய்யும்.',
      en: 'Evening worship with lamps. Temple management approves each booking.',
    },
    activities: [{ ta: 'திருவிளக்கு வழிபாடு', en: 'Lamp worship' }],
    instructions: {
      ta: 'உறுதி செய்யப்பட்ட பிறகே வரவும்.',
      en: 'Please come only after your booking is approved.',
    },
    dates: [D('2027-01-29', true, '2027-01-28T18:00')],
  },
  {
    id: 'purattasi',
    art: 'kolam',
    status: 'published',
    needsApproval: false,
    name: { ta: 'புரட்டாசி சனிக்கிழமை', en: 'Purattasi Saturdays' },
    desc: {
      ta: 'புரட்டாசி மாதச் சனிக்கிழமைகளில் பெருமாள் வழிபாடு. முன்பதிவு பின்னர் தொடங்கும்.',
      en: 'Worship of Perumal on the Saturdays of the month of Purattasi. Booking opens later.',
    },
    activities: [{ ta: 'சிறப்பு வழிபாடு', en: 'Special worship' }],
    instructions: { ta: 'விவரங்கள் பின்னர் அறிவிக்கப்படும்.', en: 'Details will be announced.' },
    dates: SATURDAYS.map((day) => D(day, false, `${day}T06:00`)),
  },
];
save('festivals', festivals);

// [festival, date, start, end, capacity, how full, walk-in quota]
const plan = [];
for (const d of ['16', '17', '18', '19'])
  for (const [s, e, f] of [
    ['06:00', '08:00', 0.95],
    ['08:00', '10:00', 0.7],
    ['10:00', '12:00', 0.4],
  ])
    plan.push(['margazhi', `2026-12-${d}`, s, e, 60, d === '19' ? f * 0.7 : f, 20]);
const fills = {
  20: [1, 0.93, 0.7, 0.35, 0.3],
  21: [0.8, 0.6, 0.4, 0.2, 0.2],
  22: [0.5, 0.4, 0.25, 0.1, 0.1],
};
for (const d in fills)
  ['06', '08', '10', '12', '14'].forEach((h, i) =>
    plan.push(['vaikunta', `2026-12-${d}`, `${h}:00`, `${pad(+h + 2)}:00`, 200, fills[d][i], 40]),
  );
plan.push(
  ['lamp', '2027-01-29', '16:00', '18:00', 80, 0.3, 20],
  ['lamp', '2027-01-29', '18:00', '20:00', 80, 0.4, 20],
);
for (const day of SATURDAYS) plan.push(['purattasi', day, '08:00', '10:00', 100, 0, 20]);

const names = [
  'Lakshmi',
  'Murugan',
  'Selvam',
  'Meena',
  'Karthik',
  'Revathi',
  'Senthil',
  'Valli',
  'Anbu',
  'Kala',
  'Prakash',
  'Devi',
  'Ganesan',
  'Malar',
  'Suresh',
  'Thenmozhi',
  'Ravi',
  'Banu',
  'Kumar',
  'Amudha',
];
const AB = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const slots = [],
  bookings = [];
let n = 0;
for (const [festivalId, date, start, end, capacity, fill, walkInQuota] of plan) {
  const id = `${festivalId}-${date}-${start.slice(0, 2)}`;
  const done = `${date}T${end}` <= '2026-12-18T06:40',
    running = date === '2026-12-18' && start === '06:00';
  slots.push({
    id,
    festivalId,
    date,
    start,
    end,
    capacity,
    walkInQuota,
    walkIns: done ? Math.floor(rnd() * 14) + 5 : running ? 6 : 0,
    open: true,
  });
  let left = Math.round(capacity * fill);
  while (left > 0) {
    const people = Math.min(left, 1 + Math.floor(rnd() * 6));
    left -= people;
    n++;
    const last = Date.UTC(
      2026,
      11,
      Math.min(18, date.startsWith('2026') ? +date.slice(8) - 1 : 18),
    );
    const created = new Date(last - (rnd() < 0.05 ? 0 : 1 + Math.floor(rnd() * rnd() * 12)) * 864e5)
      .toISOString()
      .slice(0, 10);
    const hm =
      created === '2026-12-18'
        ? `0${4 + Math.floor(rnd() * 2)}:${pad(Math.floor(rnd() * 60))}`
        : `${pad(6 + Math.floor(rnd() * 15))}:${pad(Math.floor(rnd() * 60))}`;
    const b = {
      ref: 'OAT-' + Array.from({ length: 5 }, () => pick(AB)).join(''),
      key: 'seed-' + n,
      festivalId,
      date,
      slotId: id,
      name: `${pick(names)} ${pick('ABCDGKMPRSTV'.split(''))}`,
      mobile: '9' + String(n).padStart(9, '0'),
      people,
      assist: rnd() < 0.12,
      status: festivalId === 'lamp' && rnd() < 0.4 ? 'pending' : 'confirmed',
      createdAt: `${created}T${hm}`,
    };
    const came = done ? rnd() < 0.88 : running && rnd() < 0.4;
    if (came) {
      b.status = 'checkedin';
      b.checkedInAt = `${date}T${start.slice(0, 2)}:${pad(Math.floor(rnd() * 38))}`;
      b.actual = rnd() < 0.2 ? Math.max(1, people - 1) : people;
    }
    bookings.push(b);
    if (rnd() < 0.06)
      bookings.push({
        ...b,
        ref: 'OAT-' + Array.from({ length: 5 }, () => pick(AB)).join(''),
        key: 'seed-x' + n,
        mobile: '8' + String(n).padStart(9, '0'),
        status: 'cancelled',
        checkedInAt: undefined,
        actual: undefined,
        reason: 'Devotee request',
      });
  }
}
// Easy-to-type bookings for trying the app
const a = bookings.find((b) => b.slotId === 'vaikunta-2026-12-20-08');
Object.assign(a, { ref: 'OAT-DEMO2', name: 'Lakshmi S', mobile: '9000000001', people: a.people });
const g = bookings.find((b) => b.slotId === 'margazhi-2026-12-18-06' && b.status === 'confirmed');
Object.assign(g, { ref: 'OAT-GATE2', name: 'Murugan K', mobile: '9000000002' });
if (new Set(bookings.map((b) => b.ref)).size !== bookings.length)
  throw Error('duplicate reference');
save('slots', slots);
save('bookings', bookings);
save('services', [
  {
    id: 'archana',
    enabled: true,
    name: { ta: 'அர்ச்சனை', en: 'Archana' },
    desc: { ta: 'உங்கள் குடும்பத்தின் பெயரில் அர்ச்சனை.', en: 'Archana in your family’s name.' },
    contribution: 20,
    capacity: 50,
    dates: ['2026-12-20', '2026-12-21', '2026-12-22'],
  },
  {
    id: 'thirumanjanam',
    enabled: true,
    name: { ta: 'திருமஞ்சனம்', en: 'Thirumanjanam' },
    desc: {
      ta: 'கோயில் நிர்வாகம் குறிப்பிடும் நேரத்தில் நடைபெறும்.',
      en: 'Held at the time given by temple management.',
    },
    contribution: 500,
    capacity: 5,
    dates: ['2026-12-20', '2026-12-22'],
  },
  {
    id: 'special',
    enabled: false,
    name: { ta: 'சிறப்பு பூஜை', en: 'Special pooja' },
    desc: { ta: 'விவரங்கள் கோயில் அலுவலகத்தில்.', en: 'Details at the temple office.' },
    contribution: 0,
    capacity: 10,
    dates: ['2027-01-29'],
  },
]);
save('announcements', [
  {
    id: 'n1',
    date: '2026-12-17',
    active: true,
    urgent: false,
    text: {
      ta: 'வைகுண்ட ஏகாதசி முன்பதிவு தொடங்கியது. டிசம்பர் 20 முதல் 22 வரை.',
      en: 'Booking is open for Vaikunta Ekadasi, 20 to 22 December.',
    },
  },
  {
    id: 'n2',
    date: '2026-12-10',
    active: true,
    urgent: false,
    text: {
      ta: 'சாதாரண நாட்களில் முன்பதிவு தேவையில்லை.',
      en: 'No booking is needed on ordinary days.',
    },
  },
]);
save('audit', [
  {
    at: '2026-12-10T09:10',
    who: 'Murugesan P',
    action: 'Festival published',
    target: 'Vaikunta Ekadasi',
    before: 'draft',
    after: 'published',
  },
  {
    at: '2026-12-12T17:35',
    who: 'Murugesan P',
    action: 'Capacity changed',
    target: '21 Dec, 6 AM',
    before: '150',
    after: '200',
  },
]);
console.log(slots.length, 'slots', bookings.length, 'bookings');

// The first festival pictures; administrators add more in the app.
save('pictures', [
  {
    id: 'gopuram',
    name: { ta: 'கோபுரம்', en: 'Gopuram' },
    src: 'images/gopuram.jpg',
    credit: '© Haneeshkm · CC BY-SA 4.0',
  },
  {
    id: 'lamp',
    name: { ta: 'மாலைக் காட்சி', en: 'Evening view' },
    src: 'images/night.jpg',
    credit: '© Lodo from Moscow, Russia · CC BY-SA 2.0',
  },
  {
    id: 'kolam',
    name: { ta: 'தூண் மண்டபம்', en: 'Pillared hall' },
    src: 'images/mandapam.jpg',
    credit: '© Jagavarad · CC BY-SA 4.0',
  },
]);
