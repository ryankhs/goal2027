// 화면과 분리한 계산 함수. 날짜는 항상 'YYYY-MM-DD' 문자열.
const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const GROUPS = {
  morning: '아침 루틴 (6:00~9:30)',
  work: '업무',
  exam: 'Study',
  weekly: '이번 주 할 일',
};

const pad = (n) => String(n).padStart(2, '0');
const toUTC = (date) => new Date(date + 'T00:00:00Z');
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (date, n) => {
  const d = toUTC(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const weekday = (date) => toUTC(date).getUTCDay();
export const mondayOf = (date) => addDays(date, -((weekday(date) + 6) % 7));
export const weekDates = (date) => [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(mondayOf(date), i));
// 2027년 전에는 1월 계획으로 미리 써볼 수 있게 한다.
export const planMonth = (date) => (date < '2027-01-01' ? 1 : Number(date.slice(5, 7)));

export function defaultState(today) {
  const task = (id, name, group, days, months = ALL_MONTHS) => ({ id, name, group, days, months, from: '' });
  const morning = [1, 2, 3, 4, 5, 6];
  return {
    version: 1,
    startDate: today,
    reason: '매일 좀 더 치열하게',
    perContract: 0,
    meetingsPerContract: 0,
    tasks: [
      task('m1', '근력운동', 'morning', morning),
      task('m2', '달리기', 'morning', morning),
      task('m3', '비타민 챙겨먹기', 'morning', morning),
      task('m4', '경제공부 1시간', 'morning', morning),
      task('k1', '리크루팅 면담 2건', 'weekly', []),
      task('k2', '강의처 연락·제안 1곳', 'weekly', []),
      task('k3', '메타광고 작업 1회', 'weekly', []),
      task('k4', '명리학 공부 1회', 'weekly', [], [1, 2, 3, 4]),
      task('k5', '명리학 공부 2회', 'weekly', [], [5, 6, 7, 8, 9, 10, 11, 12]),
      task('k6', '계약·환산 실적 기록', 'weekly', []),
      task('k7', '일요일 30분 돌아보기', 'weekly', []),
    ],
    checks: {},
    weekly: {},
    metrics: [
      ...[1, 2, 3, 4, 5].map((n) => ({ id: `m${n}`, name: `M${n}`, unit: '건', meeting: true, desc: `${n}번째 미팅` })),
      { id: 'a2', name: '신규 고객 소개', unit: '명' },
      { id: 'a3', name: 'CS', unit: '명', meeting: true, desc: '기존 고객 미팅' },
      { id: 's1', name: '계약', unit: '건' },
    ],
    records: {},
    rest: {},
    plans: {},
    study: {},
    thanks: {},
    book: { id: 'b1', title: '', author: '' },
    reading: {},
    finished: [],
    paused: [],
    content: {},
    extrasFrom: today,
    lastBackup: '',
    consultTargets: { early: 8, late: 10 },
    counters: [
      { id: 'c1', name: '리쿨 위촉', unit: '명', target: 7, value: 0, note: '누적 3월 1 · 6월 3 · 9월 5 · 12월 7' },
      { id: 'c2', name: '강의', unit: '곳', target: 5, value: 0, note: '상반기 2곳, 하반기 3곳' },
      { id: 'c3', name: '메타광고 대행 고객', unit: '곳', target: 3, value: 0, note: '5~6월 첫 고객' },
    ],
    salesTarget: 200,
    sales: {},
    exams: [
      { id: 'x1', name: '은행FP 시험', date: '' },
      { id: 'x2', name: '대학원 졸업시험', date: '' },
    ],
    achieved: {},
    goals: [
      '회사 연도대상(APC) 달성 · 환산 월 200만원 이상',
      'COT 달성 (회사 기준 확인하기)',
      '7명 리쿨 위촉',
      '여성인력개발센터·백화점 문화센터 5곳 강의',
      '명리학 공부',
      '메타광고 대행',
      '은행FP 자격증 취득',
      '석사 졸업',
      '도전: 이미지메이킹 지도사 · 스피치 지도사 · 셔플댄스',
    ],
    vision: [
      '2027~2029 3연속 COT 1억원',
      '2028 동국대 손해사정 최고위, CFP',
      '2029 박사과정',
    ],
  };
}

export const tasksFor = (s, date) => s.tasks.filter((t) => t.group !== 'weekly'
  && t.days.includes(weekday(date)) && t.months.includes(planMonth(date)) && date >= t.from);

export const weeklyTasks = (s, date) => {
  const month = planMonth(addDays(mondayOf(date), 3));
  return s.tasks.filter((t) => t.group === 'weekly' && t.months.includes(month));
};

// 상담 = 미팅(M1~, CS). 따로 입력하지 않고 활동 기록에서 더한다.
export const meetingsOn = (s, date) => s.metrics
  .filter((m) => m.meeting)
  .reduce((n, m) => n + (s.records[date]?.[m.id] || 0), 0);

export const isDone = (s, date, t) => Boolean(s.checks[date]?.[t.id]);

// 그날 직접 적은 업무(plans)와 공부(study). 달성률에 함께 센다.
export const entriesOn = (s, date) => [...(s.plans[date] || []), ...(s.study[date] || [])];

// 독서(매일)와 콘텐츠(화·목·토). 추가하기 전 날짜의 달성률은 바꾸지 않는다.
export const CONTENT_DAYS = [2, 4, 6];
export const CHANNELS = [['long', '유튜브 롱폼'], ['short', '숏폼'], ['reels', '릴스'], ['blog', '블로그'], ['thread', '쓰레드']];
export const contentCount = (s, date) => CHANNELS.filter(([k]) => s.content[date]?.posts?.[k]).length;
const contentDue = (s, date) => date >= s.extrasFrom && CONTENT_DAYS.includes(weekday(date));
export function extrasOn(s, date) {
  if (date < s.extrasFrom) return [];
  const list = [{ done: pagesOn(s, date) > 0 }];
  if (contentDue(s, date)) list.push({ done: contentCount(s, date) === CHANNELS.length });
  return list;
}
const written = (s, date) => Boolean(entriesOn(s, date).length || s.reading[date] || s.content[date]);

// 읽은 쪽은 날짜별·책별로 저장한다: reading[날짜][책 id] = 쪽
export function setPages(s, date, value) {
  const pages = Math.max(0, Number(value) || 0);
  const day = { ...s.reading[date] };
  if (pages) day[s.book.id] = pages;
  else delete day[s.book.id];
  if (Object.keys(day).length) s.reading[date] = day;
  else delete s.reading[date];
}
export const pagesOn = (s, date) => Object.values(s.reading[date] || {}).reduce((n, p) => n + p, 0);
export const bookPages = (s, id) => Object.values(s.reading).reduce((n, day) => n + (day[id] || 0), 0);

const newBook = () => ({ id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: '', author: '' });
// 지금 읽는 책을 완독(finished)이나 멈춘 책(paused) 목록으로 옮긴다.
function shelve(s, list, date) {
  if (!s.book.title.trim()) return false;
  s[list].push({ ...s.book, date });
  s.book = newBook();
  return true;
}
export const finishBook = (s, date) => shelve(s, 'finished', date);
export const pauseBook = (s, date) => shelve(s, 'paused', date);
export function resumeBook(s, id, date) {
  const found = s.paused.find((b) => b.id === id);
  if (!found) return;
  s.paused = s.paused.filter((b) => b !== found);
  const blank = s.book.id;
  // 제목 없이 적어 둔 쪽수는 이어 읽는 책에 붙인다.
  if (!shelve(s, 'paused', date)) {
    for (const day of Object.values(s.reading)) {
      if (day[blank]) { day[id] = (day[id] || 0) + day[blank]; delete day[blank]; }
    }
  }
  s.book = { id, title: found.title, author: found.author };
}

export function dayRate(s, date) {
  if (s.rest[date]) return { done: 0, total: 0 };
  const list = tasksFor(s, date);
  const entries = [...entriesOn(s, date), ...extrasOn(s, date)];
  return {
    done: list.filter((t) => isDone(s, date, t)).length + entries.filter((e) => e.done).length,
    total: list.length + entries.length,
  };
}

// date가 속한 주의 매일 할 일(사용 시작일 ~ 오늘)과 이번 주 할 일을 함께 센다.
export function weekRate(s, date, today) {
  const dates = weekDates(date)
    .filter((d) => d <= today && (d >= s.startDate || s.checks[d] || s.records[d] || written(s, d)));
  const daily = dates.reduce((sum, d) => {
    const r = dayRate(s, d);
    return { done: sum.done + r.done, total: sum.total + r.total };
  }, { done: 0, total: 0 });
  if (!dates.length) return daily;
  const week = s.weekly[mondayOf(date)] || {};
  const list = weeklyTasks(s, date).filter((t) => t.from <= addDays(mondayOf(date), 6));
  return { done: daily.done + list.filter((t) => week[t.id]).length, total: daily.total + list.length };
}

export const percent = ({ done, total }) => (total ? Math.round((done / total) * 100) : null);

// 주간 화면에 보여줄 달. 월이 걸친 주도 이번 주라면 오늘의 달을 보여준다.
export function weekMonth(date, today) {
  const monday = mondayOf(date);
  const month = (mondayOf(today) === monday ? today : addDays(monday, 3)).slice(0, 7);
  return month < '2027-01' && addDays(monday, 6) >= '2027-01-01' ? '2027-01' : month;
}

export const weekConsults = (s, date) => weekDates(date).reduce((n, d) => n + meetingsOn(s, d), 0);

export const consultTarget = (s, date) => (planMonth(addDays(mondayOf(date), 3)) <= 4
  ? s.consultTargets.early : s.consultTargets.late);

// 여러 날의 활동 건수를 항목별로 더한다.
export const activityTotals = (s, dates) => s.metrics.map((m) => ({
  ...m, total: dates.reduce((n, d) => n + (s.records[d]?.[m.id] || 0), 0),
}));
// 건수나 메모가 있는 날짜를 최근 순으로 돌려준다.
export const recordedDates = (s, prefix = '') => Object.keys(s.records)
  .filter((d) => d.startsWith(prefix) && (s.records[d].memo || s.metrics.some((m) => s.records[d][m.id])))
  .sort().reverse();

// 환산 실적: 지난달까지의 목표 대비 차이와 이번 달 남은 금액 (만원).
export function salesPace(s, today) {
  const month = today < '2027-01-01' ? 1 : today > '2027-12-31' ? 13 : Number(today.slice(5, 7));
  const get = (m) => s.sales[`2027-${pad(m)}`] || 0;
  let past = 0;
  for (let m = 1; m < month; m += 1) past += get(m);
  return {
    month,
    diff: past - s.salesTarget * (month - 1),
    monthLeft: month > 12 ? 0 : Math.max(0, s.salesTarget - get(month)),
  };
}

// 그 날짜가 속한 달의 업적 목표와 실적 (만원).
export function monthGoal(s, date) {
  const month = date > '2027-12-31' ? 12 : planMonth(date);
  const got = s.sales[`2027-${pad(month)}`] || 0;
  return { month, target: s.salesTarget, got, left: Math.max(0, s.salesTarget - got) };
}

// 남은 업적을 이번 주에 필요한 미팅 수로 바꾼다. 설정의 두 숫자가 없으면 null.
export function weekNeed(s, date) {
  if (!(s.perContract > 0 && s.meetingsPerContract > 0)) return null;
  const { month, left } = monthGoal(s, date);
  const day = date < '2027-01-01' ? 1 : Number(date.slice(8));
  const weeks = Math.ceil((new Date(Date.UTC(2027, month, 0)).getUTCDate() - day + 1) / 7);
  const contracts = Math.ceil(left / s.perContract);
  return { contracts, meetings: Math.ceil((contracts * s.meetingsPerContract) / weeks) };
}

// 70% 이상 한 날이 이어진 수. 쉰 날과 할 일 없는 날, 아직 진행 중인 오늘은 끊지 않는다.
export function streak(s, today) {
  const first = [s.startDate, ...[s.checks, s.plans, s.study, s.reading, s.content].flatMap((days) => Object.keys(days))].sort()[0];
  let count = 0;
  for (let d = today; d >= first; d = addDays(d, -1)) {
    const { done, total } = dayRate(s, d);
    if (!total) continue;
    if (done / total >= 0.7) count += 1;
    else if (d !== today) break;
  }
  return count;
}

// 못 끝낸 업무를 다음 날에 복사한다. 그날 기록은 그대로 두어 달성률이 바뀌지 않는다.
export function carryOver(s, date) {
  const next = addDays(date, 1);
  const list = [...(s.plans[next] || [])];
  let added = 0;
  for (const p of s.plans[date] || []) {
    if (p.done || list.some((x) => x.text === p.text)) continue;
    list.push({ id: `${p.id}>${next}`, text: p.text, done: false });
    added += 1;
  }
  if (added) s.plans[next] = list;
  return added;
}

export const studyHours = (s, dates) => dates.reduce((sum, d) => sum + (s.study[d] || [])
  .filter((e) => e.done).reduce((n, e) => n + (Number(e.hours) || 0), 0), 0);

// 주간·월간 결산.
export function review(s, dates, today) {
  const counted = dates.filter((d) => d <= today && (d >= s.startDate || s.checks[d] || written(s, d)));
  const days = counted.map((d) => dayRate(s, d)).filter((r) => r.total);
  const metric = (id) => dates.reduce((n, d) => n + (s.records[d]?.[id] || 0), 0);
  const plans = dates.flatMap((d) => s.plans[d] || []);
  return {
    rate: days.reduce((sum, r) => ({ done: sum.done + r.done, total: sum.total + r.total }), { done: 0, total: 0 }),
    goodDays: days.filter((r) => r.done / r.total >= 0.7).length,
    meetings: dates.reduce((n, d) => n + meetingsOn(s, d), 0),
    contracts: metric('s1'),
    intros: metric('a2'),
    plansDone: plans.filter((p) => p.done).length,
    plansTotal: plans.length,
    hours: studyHours(s, dates),
    pages: dates.reduce((n, d) => n + pagesOn(s, d), 0),
    books: s.finished.filter((b) => dates.includes(b.date)).length,
    posts: dates.reduce((n, d) => n + contentCount(s, d), 0),
    postsTotal: dates.filter((d) => contentDue(s, d)).length * CHANNELS.length,
  };
}

export const monthDates = (month) => Array.from(
  { length: new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate() },
  (_, i) => `${month}-${pad(i + 1)}`,
);

// M5 다음의 M6, M7…을 M 항목들 바로 뒤에 넣는다.
export function addMeeting(s) {
  const numbers = s.metrics.map((m) => Number(/^m(\d+)$/.exec(m.id)?.[1] || 0));
  const n = Math.max(0, ...numbers) + 1;
  const after = numbers.reduce((last, v, i) => (v ? i : last), s.metrics.length - 1);
  s.metrics.splice(after + 1, 0, { id: `m${n}`, name: `M${n}`, unit: '건', meeting: true, desc: `${n}번째 미팅` });
}

export const needsBackup = (s, today) => (toUTC(today) - toUTC(s.lastBackup || s.startDate)) / 86400000 >= 14;

export const REMINDERS = [
  { name: '아침 루틴', when: '월~토 오전 6:00', time: '0600', days: [1, 2, 3, 4, 5, 6] },
  { name: '오늘 활동 기록하기', when: '매일 오후 9:00', time: '2100', days: [0, 1, 2, 3, 4, 5, 6] },
  { name: '이번 주 돌아보기', when: '일요일 오후 8:00', time: '2000', days: [0] },
];
// 구글 캘린더에 2027년 말까지 반복 일정을 넣는 주소.
export function reminderLink(r, today) {
  let start = today < '2027-01-01' ? '2027-01-01' : today;
  while (!r.days.includes(weekday(start))) start = addDays(start, 1);
  const day = start.replaceAll('-', '');
  const end = String(Number(r.time) + 30).padStart(4, '0');
  const byDay = r.days.map((d) => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]).join(',');
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: `[2027 목표] ${r.name}`,
    dates: `${day}T${r.time}00/${day}T${end}00`,
    ctz: 'Asia/Seoul',
    recur: `RRULE:FREQ=WEEKLY;BYDAY=${byDay};UNTIL=20271231T145959Z`,
  })}`;
}

export function daysLeft(today) {
  if (today < '2027-01-01') return `2027년까지 ${Math.round((toUTC('2027-01-01') - toUTC(today)) / 86400000)}일`;
  if (today > '2027-12-31') return '';
  return `2027년 ${Math.round((toUTC('2027-12-31') - toUTC(today)) / 86400000)}일 남음`;
}

// 365칸의 색: 'future' | 'rest' | 'none' | 0(0%) ~ 4(100%)
export function dayLevel(s, date, today) {
  if (date > today) return 'future';
  if (s.rest[date]) return 'rest';
  const { done, total } = dayRate(s, date);
  if (!total || (date < s.startDate && !s.checks[date] && !s.records[date] && !written(s, date))) return 'none';
  if (done === total) return 4;
  if (!done) return 0;
  return done * 2 < total ? 1 : done * 4 < total * 3 ? 2 : 3;
}

export function dday(examDate, today) {
  if (!examDate) return '날짜 입력';
  const days = Math.round((toUTC(examDate) - toUTC(today)) / 86400000);
  if (days < 0) return '종료';
  return days ? `D-${days}` : 'D-Day';
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const validTask = (t) => isObject(t) && typeof t.id === 'string' && typeof t.name === 'string'
  && t.group in GROUPS && Array.isArray(t.days) && Array.isArray(t.months) && typeof t.from === 'string';

// 저장 데이터와 백업 파일을 읽는다. 모양이 다르면 오류를 낸다.
export function parseState(text) {
  const s = JSON.parse(text);
  // 이전 버전의 기록에는 없는 값을 채운다.
  if (isObject(s) && s.rest === undefined && Array.isArray(s.metrics)) {
    s.rest = {};
    s.lastBackup = '';
    s.metrics.push({ id: 's1', name: '계약', unit: '건' });
  }
  if (isObject(s) && s.achieved === undefined) s.achieved = {};
  if (isObject(s) && s.plans === undefined) s.plans = {};
  if (isObject(s) && s.study === undefined) s.study = {};
  // 업무·Study 칸에 미리 넣었던 항목은 빼고 빈 칸으로 쓴다.
  if (isObject(s) && Array.isArray(s.tasks)) s.tasks = s.tasks.filter((t) => !['w1', 'w2', 'w3', 'e1', 'e2'].includes(t?.id));
  if (isObject(s)) {
    s.thanks ??= {};
    s.book ??= { id: 'b1', title: '', author: '' };
    s.reading ??= {};
    s.finished ??= [];
    s.paused ??= [];
    s.content ??= {};
    // 하루 한 권 형식으로 저장한 기록을 책별 형식으로 옮긴다.
    for (const [date, day] of Object.entries(s.reading)) {
      if (typeof day?.pages === 'number') s.reading[date] = { [day.book]: day.pages };
    }
    s.extrasFrom ??= localDate();
    s.reason ??= '매일 좀 더 치열하게';
    s.perContract ??= 0;
    s.meetingsPerContract ??= 0;
  }
  const ok = isObject(s) && s.version === 1 && typeof s.reason === 'string'
    && typeof s.perContract === 'number' && typeof s.meetingsPerContract === 'number' && typeof s.startDate === 'string'
    && Array.isArray(s.tasks) && s.tasks.every(validTask)
    && ['checks', 'weekly', 'records', 'rest', 'achieved', 'sales', 'consultTargets'].every((k) => isObject(s[k]))
    && ['metrics', 'counters', 'exams'].every((k) => Array.isArray(s[k]) && s[k].every(isObject))
    && ['goals', 'vision'].every((k) => Array.isArray(s[k]))
    && typeof s.salesTarget === 'number'
    && typeof s.extrasFrom === 'string' && isObject(s.book) && typeof s.book.title === 'string'
    && [s.finished, s.paused].every((list) => Array.isArray(list) && list.every(isObject))
    && [s.reading, s.content].every((days) => isObject(days) && Object.values(days).every(isObject))
    && [s.plans, s.study, s.thanks].every((days) => isObject(days)
      && Object.values(days).every((list) => Array.isArray(list) && list.every(isObject)));
  if (!ok) throw new Error('목표 앱 백업 파일이 아닙니다.');
  return s;
}
