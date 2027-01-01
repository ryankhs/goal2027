import * as L from './logic.js';

const KEY = 'goal2027';
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
let notice = '';
let state = load();
let tab = 'today';
let today = L.localDate();
let selected = today;

function load() {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return L.defaultState(L.localDate());
  try {
    return L.parseState(raw);
  } catch {
    localStorage.setItem(KEY + '.corrupt', raw);
    notice = '저장된 기록을 읽지 못해 새로 시작했습니다. 원본은 따로 보관했습니다.';
    return L.defaultState(L.localDate());
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    notice = '저장에 실패했습니다. 휴대폰 저장 공간을 확인하세요.';
  }
}
function commit() { save(); render(); }

// 사용자 입력은 모두 textContent로만 넣는다.
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) { if (v) el.addEventListener(k.slice(2), v); }
    else if (v !== false && v !== null && v !== undefined) el[k] = v;
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
const card = (title, ...body) => h('section', { className: 'card' }, title && h('h2', {}, title), ...body);
const bar = (value, max) => h('progress', { value: Math.min(value, max || 1), max: max || 1 });
const label = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일 (${DOW[L.weekday(date)]})`;

function checkRow(name, checked, onchange) {
  return h('div', { className: 'row' },
    h('label', { className: checked ? 'done' : '' }, h('input', { type: 'checkbox', checked, onchange, disabled: !onchange }), h('span', {}, name)));
}
function stepper(value, onStep) {
  return h('div', { className: 'stepper' },
    h('button', { onclick: () => onStep(-1), ariaLabel: '하나 빼기' }, '−'),
    h('strong', {}, String(value)),
    h('button', { onclick: () => onStep(1), ariaLabel: '하나 더하기' }, '+'));
}
function toggle(bucket, key, id, on) {
  bucket[key] = { ...bucket[key], [id]: on };
  commit();
}
const summary = (totals) => totals.filter((m) => m.total).map((m) => `${m.name} ${m.total}${m.unit}`).join(' · ');

// 업무(plans)와 Study(study)의 빈 줄. 적는 동안 화면을 다시 그리지 않아야 키보드가 닫히지 않는다.
function entryList(key, date, onText) {
  const study = key === 'study';
  const box = h('div', {});
  const addLine = (saved) => {
    let item = saved;
    const check = h('input', {
      type: 'checkbox',
      checked: Boolean(item?.done),
      disabled: !item || date > today,
      ariaLabel: '했음',
      onchange: (e) => { item.done = e.target.checked; commit(); },
    });
    const update = () => {
      const value = text.value.trim();
      const time = hours?.value || '';
      const list = state[key][date] || [];
      if (!value && !time) {
        state[key][date] = list.filter((x) => x !== item);
        item = undefined;
        check.checked = false;
      } else {
        if (!item) {
          item = { id: 'p' + Date.now().toString(36), done: false };
          state[key][date] = [...list, item];
          if (box.lastElementChild === line) addLine();
        }
        item.text = value;
        if (study) item.hours = time;
      }
      text.className = item?.done ? 'done' : '';
      check.disabled = !item || date > today;
      save();
      onText?.();
    };
    const next = (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      const inputs = [...box.querySelectorAll('input:not([type=checkbox])')];
      inputs[inputs.indexOf(e.target) + 1]?.focus();
    };
    const text = h('input', {
      type: 'text',
      value: item?.text || '',
      className: item?.done ? 'done' : '',
      placeholder: study ? '무슨 공부' : '할 일 적기',
      ariaLabel: study ? '공부 내용' : '업무 내용',
      enterKeyHint: 'next',
      oninput: update,
      onkeydown: next,
    });
    const hours = study ? h('input', {
      type: 'number',
      inputMode: 'decimal',
      min: 0,
      step: 'any',
      value: item?.hours || '',
      className: 'hours',
      placeholder: '몇',
      ariaLabel: '공부 시간',
      oninput: update,
      onkeydown: next,
    }) : null;
    const line = h('div', { className: 'line' }, check, text, hours, study && h('span', {}, '시간'));
    box.append(line);
  };
  const saved = state[key][date] || [];
  saved.forEach(addLine);
  for (let i = saved.length; i < Math.max(study ? 2 : 3, saved.length + 1); i += 1) addLine();
  return h('div', { className: 'entries' }, box, h('button', { className: 'add', onclick: () => addLine() }, '+ 줄 추가'));
}

// 감사 일기. 체크 없이 글만 적고 달성률에는 넣지 않는다.
function thanksCard(date) {
  const box = h('div', {});
  const addLine = (saved) => {
    let item = saved;
    const text = h('input', {
      type: 'text',
      value: item?.text || '',
      placeholder: '감사한 일',
      ariaLabel: '감사한 일',
      enterKeyHint: 'next',
      oninput: () => {
        const value = text.value.trim();
        const list = state.thanks[date] || [];
        if (!value) {
          state.thanks[date] = list.filter((x) => x !== item);
          item = undefined;
        } else if (item) {
          item.text = value;
        } else {
          item = { id: 't' + Date.now().toString(36), text: value };
          state.thanks[date] = [...list, item];
          if (box.lastElementChild === line) addLine();
        }
        save();
      },
      onkeydown: (e) => {
        if (e.key === 'Enter' && !e.isComposing) line.nextElementSibling?.querySelector('input').focus();
      },
    });
    const line = h('div', { className: 'line' }, text);
    box.append(line);
  };
  const saved = state.thanks[date] || [];
  saved.forEach(addLine);
  for (let i = saved.length; i < Math.max(3, saved.length + 1); i += 1) addLine();
  return card('Thanks', box, h('button', { className: 'add', onclick: () => addLine() }, '+ 줄 추가'));
}

// 독서. 책 제목과 저자는 다 읽을 때까지 남고, 쪽수를 적으면 그날 한 것으로 센다.
function readingCard(date, onText) {
  const input = (key, placeholder) => h('input', {
    type: 'text', value: state.book[key], placeholder, ariaLabel: placeholder,
    oninput: (e) => { state.book[key] = e.target.value; save(); },
  });
  const total = h('span', {});
  const showTotal = () => { total.textContent = `이 책 누적 ${L.bookPages(state, state.book.id)}쪽`; };
  showTotal();
  const books = [...state.finished, ...state.paused];
  const others = Object.entries(state.reading[date] || {}).filter(([id]) => id !== state.book.id)
    .map(([id, pages]) => `${books.find((b) => b.id === id)?.title || '제목 없는 책'} ${pages}쪽`);
  const shelveButton = (text, question, action) => h('button', {
    onclick: () => {
      const title = state.book.title.trim();
      if (!title) return alert('책 제목을 먼저 적어 주세요.');
      if (!confirm(`'${title}'${question}`)) return;
      action(state, date);
      commit();
    },
  }, text);
  return card('독서',
    field('책 제목', input('title', '책 제목')),
    field('저자', input('author', '저자')),
    field(date === today ? '오늘 읽은 쪽' : '이 날 읽은 쪽', h('input', {
      type: 'number', inputMode: 'numeric', min: 0, value: state.reading[date]?.[state.book.id] ?? '', placeholder: '쪽수',
      oninput: (e) => { L.setPages(state, date, e.target.value); save(); showTotal(); onText?.(); },
    })),
    others.length > 0 && h('p', { className: 'sub' }, `이 날 읽은 다른 책: ${others.join(' · ')}`),
    h('p', { className: 'sub' }, total),
    h('div', { className: 'book-buttons' },
      shelveButton('잠시 멈춤', ' 읽기를 잠시 멈출까요?', L.pauseBook),
      shelveButton('다 읽었어요', '을(를) 다 읽은 것으로 저장할까요?', L.finishBook)),
    state.paused.length > 0 && h('details', {},
      h('summary', {}, `읽다 멈춘 책 (${state.paused.length}권)`),
      [...state.paused].reverse().map((b) => h('div', { className: 'row review' },
        h('span', {}, b.author ? `${b.title} · ${b.author}` : b.title,
          h('small', { className: 'sub' }, ` ${L.bookPages(state, b.id)}쪽까지 누적`)),
        h('div', { className: 'book-buttons' },
          h('button', { onclick: () => { L.resumeBook(state, b.id, date); commit(); } }, '이어 읽기'),
          h('button', {
            className: 'danger',
            onclick: () => {
              if (!confirm(`'${b.title}'을(를) 멈춘 책 목록에서 지울까요?`)) return;
              state.paused = state.paused.filter((x) => x !== b);
              commit();
            },
          }, '삭제'))))));
}

// 화·목·토 콘텐츠. 앞날짜에는 주제만 미리 적는다.
function contentCard(date) {
  const saved = state.content[date] || {};
  const set = (key, value) => { state.content[date] = { ...state.content[date], [key]: value }; };
  return card(`콘텐츠 제작 ${L.contentCount(state, date)}/${L.CHANNELS.length}`,
    h('input', {
      type: 'text', value: saved.topic || '', placeholder: '이번 주제', ariaLabel: '콘텐츠 주제',
      oninput: (e) => { set('topic', e.target.value); save(); },
    }),
    L.CHANNELS.map(([key, name]) => checkRow(name, Boolean(saved.posts?.[key]),
      date > today ? null : (e) => { set('posts', { ...state.content[date]?.posts, [key]: e.target.checked }); commit(); })),
    h('p', { className: 'sub' }, '5개를 모두 올리면 할 일 1개 완료'));
}
const isContentDay = (date) => L.CONTENT_DAYS.includes(L.weekday(date));

function activityCard(date) {
  const record = state.records[date] || {};
  const set = (key, value) => { state.records[date] = { ...state.records[date], [key]: value }; };
  const rows = state.metrics.map((m) => h('div', { className: 'row metric' },
    h('span', {}, m.desc ? `${m.name} · ${m.desc}` : `${m.name} (${m.unit})`),
    stepper(record[m.id] || 0, (n) => { set(m.id, Math.max(0, (record[m.id] || 0) + n)); commit(); })));
  const lastM = state.metrics.reduce((last, m, i) => (/^m\d+$/.test(m.id) ? i : last), rows.length - 1);
  rows.splice(lastM + 1, 0, h('button', { className: 'add', onclick: () => { L.addMeeting(state); commit(); } }, '+ 미팅 줄 추가 (M6, M7…)'));
  return card('활동 기록',
    rows,
    h('textarea', {
      rows: 3,
      value: record.memo || '',
      placeholder: '메모 (예: 누구를 만났는지, 다음 약속)',
      oninput: (e) => { set('memo', e.target.value); save(); },
    }));
}
function meetingCard(dates) {
  const rows = state.metrics.filter((m) => m.meeting);
  if (!rows.length) return null;
  const count = (d, list) => list.reduce((n, m) => n + (state.records[d]?.[m.id] || 0), 0);
  const tr = (name, list) => h('tr', {}, h('th', {}, name),
    dates.map((d) => h('td', {}, String(count(d, list) || ''))),
    h('td', { className: 'sum' }, String(dates.reduce((n, d) => n + count(d, list), 0))));
  return card('이번 주 미팅 (월~일)', h('table', {},
    h('tr', {}, h('th', {}), dates.map((d) => h('th', {}, DOW[L.weekday(d)])), h('th', {}, '합')),
    rows.map((m) => tr(m.name, [m])),
    tr('계', rows)));
}
function flowCard(title, dates) {
  const totals = L.activityTotals(state, dates);
  const steps = totals.filter((m) => /^m\d/.test(m.id) || m.id === 's1');
  const first = totals.find((m) => m.id === 'm1')?.total || 0;
  const contracts = totals.find((m) => m.id === 's1')?.total;
  if (contracts === undefined) return null;
  return card(title,
    h('p', {}, steps.map((m) => `${m.name} ${m.total}`).join(' → ')),
    h('p', { className: 'sub' }, first ? `M1 대비 계약 ${Math.round((contracts / first) * 100)}%` : 'M1을 기록하면 계약 비율이 보입니다.'));
}
function historyCard(title, dates) {
  return card(title,
    h('p', {}, summary(L.activityTotals(state, dates)) || '아직 기록이 없습니다.'),
    dates.map((d) => h('button', { className: 'history', onclick: () => { selected = d; tab = 'today'; render(); scrollTo(0, 0); } },
      h('strong', {}, label(d)),
      h('span', {}, summary(L.activityTotals(state, [d]))),
      h('small', {}, state.records[d].memo || ''))));
}

function rateCard(date) {
  const rate = L.weekRate(state, date, today);
  const p = L.percent(rate);
  return card('이번 주 달성률',
    h('p', { className: 'big' }, p === null ? '-' : `${p}%`, h('small', {}, ` ${rate.done}/${rate.total}`)),
    bar(rate.done, rate.total));
}
function move(days) { selected = L.addDays(selected, days); render(); }
function dateNav(text, step, max = today) {
  return h('div', { className: 'nav' },
    h('button', { onclick: () => move(-step), ariaLabel: '이전' }, '◀'),
    h('h1', {}, text),
    h('button', { onclick: () => move(step), disabled: L.addDays(selected, step) > max, ariaLabel: '다음' }, '▶'));
}

function monthCard(date) {
  const g = L.monthGoal(state, date);
  const won = (v) => `${v.toLocaleString()}만원`;
  const need = L.weekNeed(state, date);
  const needText = !need ? '설정에 계약 평균을 넣으면 필요한 미팅 수가 보입니다'
    : need.contracts ? `계약 ${need.contracts}건 필요 → 이번 주 미팅 ${need.meetings}건 (현재 ${L.weekConsults(state, date)}건)` : '';
  return h('button', { className: 'month-goal', onclick: () => { tab = 'goals'; render(); scrollTo(0, 0); } },
    h('span', {}, `${g.month}월 업적 목표`),
    h('strong', {}, won(g.target)),
    bar(g.got, g.target),
    h('small', {}, g.left ? `현재 ${won(g.got)} · ${won(g.left)} 남음` : `현재 ${won(g.got)} · 달성!`),
    needText && h('small', { className: 'need' }, needText));
}

function headline() {
  const n = L.streak(state, today);
  return [h('header', { className: 'hero' },
    h('div', { className: 'hero-year' }, '2027'),
    state.reason && h('p', { className: 'reason' }, `“${state.reason}”`),
    h('p', { className: 'left' }, h('span', {}, L.daysLeft(today)), h('span', {}, n ? `🔥 연속 실천 ${n}일` : '🔥 오늘부터 연속 실천 시작')))];
}

function carryButton(date) {
  const word = date === today ? '내일' : '다음 날';
  const button = h('button', {
    className: 'add',
    onclick: () => {
      const n = L.carryOver(state, date);
      save();
      button.textContent = n ? `${word}로 ${n}건 넘겼습니다` : '넘길 업무가 없습니다';
    },
  }, `못 끝낸 업무 ${word}로 넘기기`);
  return button;
}

function todayView() {
  const nav = dateNav(label(selected), 1, today > '2027-12-31' ? today : '2027-12-31');
  // 앞날짜는 업무와 공부 계획만 미리 적는다.
  if (selected > today) {
    return [
      ...headline(),
      nav,
      monthCard(selected),
      h('p', { className: 'sub' }, '앞날짜는 업무와 공부 계획만 미리 적을 수 있습니다.'),
      card(L.GROUPS.work, entryList('plans', selected)),
      card(L.GROUPS.exam, entryList('study', selected)),
      isContentDay(selected) && contentCard(selected),
    ];
  }
  const list = L.tasksFor(state, selected);
  const rateText = () => {
    const r = L.dayRate(state, selected);
    if (state.rest[selected]) return '쉬는 날로 표시했습니다. 달성률에서 뺍니다.';
    return r.total ? `${r.done}/${r.total} 완료` : '정해진 할 일이 없는 날입니다.';
  };
  const progress = h('p', { className: 'sub' }, rateText());
  const groups = ['morning', 'work', 'exam'].map((g) => {
    const tasks = list.filter((t) => t.group === g);
    const key = { work: 'plans', exam: 'study' }[g];
    if (!tasks.length && !key) return null;
    return card(L.GROUPS[g], tasks.map((t) => checkRow(t.name, L.isDone(state, selected, t),
      (e) => toggle(state.checks, selected, t.id, e.target.checked))),
    key && entryList(key, selected, () => { progress.textContent = rateText(); }),
    g === 'work' && carryButton(selected),
    g === 'exam' && h('p', { className: 'sub' }, `이번 주 공부 ${L.studyHours(state, L.weekDates(selected))}시간 (체크한 것)`));
  });
  return [
    ...headline(),
    nav,
    monthCard(selected),
    progress,
    h('button', {
      className: state.rest[selected] ? 'rest on' : 'rest',
      onclick: () => { if (state.rest[selected]) delete state.rest[selected]; else state.rest[selected] = true; commit(); },
    }, state.rest[selected] ? '쉼 취소' : '이 날은 쉼'),
    L.needsBackup(state, today) && card('백업할 때가 됐습니다',
      h('p', { className: 'sub' }, '2주 넘게 백업하지 않았습니다.'),
      h('button', { onclick: exportBackup }, '지금 백업하기')),
    h('div', { className: 'ddays' }, state.exams.map((x) => h('button', { onclick: () => { tab = 'settings'; render(); } },
      h('span', {}, x.name), h('strong', {}, L.dday(x.date, today))))),
    ...groups,
    isContentDay(selected) && contentCard(selected),
    readingCard(selected, () => { progress.textContent = rateText(); }),
    activityCard(selected),
    thanksCard(selected),
    rateCard(selected),
  ];
}

function reviewCard(title, dates, extra = []) {
  const r = L.review(state, dates, today);
  const p = L.percent(r.rate);
  const rows = [
    ...extra,
    ['매일 달성률', p === null ? '-' : `${p}% (${r.rate.done}/${r.rate.total})`],
    ['70% 이상 한 날', `${r.goodDays}일`],
    ['업무 완료', `${r.plansDone}/${r.plansTotal}`],
    ['공부 시간', `${r.hours}시간`],
    ['미팅', `${r.meetings}건`],
    ['신규 소개', `${r.intros}명`],
    ['계약', `${r.contracts}건`],
    ['콘텐츠 업로드', `${r.posts}/${r.postsTotal}`],
    ['읽은 쪽', `${r.pages}쪽`],
    ['완독', `${r.books}권`],
  ];
  return card(title, rows.map(([name, value]) => h('div', { className: 'row review' }, h('span', {}, name), h('strong', {}, value))));
}

function weekView() {
  const monday = L.mondayOf(selected);
  const week = state.weekly[monday] || {};
  const consults = L.weekConsults(state, selected);
  const target = L.consultTarget(state, selected);
  const dates = L.weekDates(selected);
  const month = L.weekMonth(selected, today);
  const monthName = `${Number(month.slice(5, 7))}월`;
  const sales = month.startsWith('2027')
    ? [['환산 실적', `${(state.sales[month] || 0).toLocaleString()} / ${state.salesTarget.toLocaleString()}만원`]] : [];
  return [
    // 이번 주 일요일까지 넘길 수 있어야 지난 요일을 보다가도 이번 주로 돌아온다.
    dateNav(`${label(monday)} 주`, 7, L.addDays(L.mondayOf(today), 6)),
    rateCard(selected),
    reviewCard('주간 결산', dates),
    reviewCard(`${monthName} 결산`, L.monthDates(month), sales),
    card('상담 (미팅 합계)',
      h('p', { className: 'big' }, `${consults}`, h('small', {}, ` / ${target}건`)),
      bar(consults, target)),
    meetingCard(dates),
    flowCard(`${monthName} 계약 흐름`, L.recordedDates(state, month)),
    historyCard('이번 주 활동 기록', L.recordedDates(state).filter((d) => dates.includes(d))),
    historyCard(`${monthName} 활동 합계`, L.recordedDates(state, month)),
    card('요일별', h('div', { className: 'days' }, L.weekDates(selected).map((d) => {
      const r = L.dayRate(state, d);
      return h('button', { disabled: d > today, onclick: () => { selected = d; tab = 'today'; render(); } },
        h('span', {}, DOW[L.weekday(d)]),
        h('small', {}, state.rest[d] ? '쉼' : d > today || !r.total ? '-' : `${r.done}/${r.total}`));
    }))),
    card(L.GROUPS.weekly, L.weeklyTasks(state, selected).map((t) => checkRow(t.name, Boolean(week[t.id]),
      (e) => toggle(state.weekly, monday, t.id, e.target.checked)))),
    card('돌아보기', h('textarea', {
      rows: 5,
      value: week.memo || '',
      placeholder: '안 된 것, 그 이유, 다음 주에 바꿀 것',
      oninput: (e) => { state.weekly[monday] = { ...state.weekly[monday], memo: e.target.value }; save(); },
    })),
  ];
}

function paceText() {
  const p = L.salesPace(state, today);
  const n = (v) => `${Math.abs(v).toLocaleString()}만원`;
  const past = p.month === 1 ? '' : `지난달까지 ${p.diff < 0 ? `${n(p.diff)} 부족` : `${n(p.diff)} 초과`}`;
  const now = p.month > 12 ? '' : `${p.month}월 목표까지 ${n(p.monthLeft)} 남음`;
  return [past, now].filter(Boolean).join(' · ');
}
function yearCard() {
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  let full = 0;
  const rows = months.map((m) => {
    const length = new Date(Date.UTC(2027, m, 0)).getUTCDate();
    return h('div', { className: 'year-row' }, h('small', {}, String(m)),
      Array.from({ length: 31 }, (_, i) => {
        if (i >= length) return h('i', {});
        const date = `2027-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
        const level = L.dayLevel(state, date, today);
        if (level === 4) full += 1;
        return h('button', {
          className: `cell l${level}`,
          disabled: level === 'future',
          title: label(date),
          ariaLabel: label(date),
          onclick: () => { selected = date; tab = 'today'; render(); scrollTo(0, 0); },
        });
      }));
  });
  return card('365칸',
    h('p', { className: 'sub' }, `100% 채운 날 ${full}일 · 진할수록 많이 한 날, 점선은 쉰 날`),
    rows);
}
function goalRow(goal) {
  return checkRow(goal, Boolean(state.achieved[goal]), (e) => {
    if (e.target.checked) state.achieved[goal] = today; else delete state.achieved[goal];
    commit();
  });
}
function booksCard() {
  const count = state.finished.filter((b) => b.date.startsWith('2027')).length;
  return card(`완독 목록 (올해 ${count}권)`,
    !state.finished.length && h('p', { className: 'sub' }, '아직 다 읽은 책이 없습니다.'),
    [...state.finished].reverse().map((b) => h('div', { className: 'row review' },
      h('span', {}, b.author ? `${b.title} · ${b.author}` : b.title),
      h('small', {}, b.date),
      h('button', {
        className: 'danger',
        onclick: () => {
          if (!confirm(`'${b.title}'을(를) 완독 목록에서 지울까요?`)) return;
          state.finished = state.finished.filter((x) => x !== b);
          commit();
        },
      }, '삭제'))));
}
function goalsView() {
  const year = '2027';
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  const sum = months.reduce((n, m) => n + (state.sales[m] || 0), 0);
  const yearTarget = state.salesTarget * 12;
  return [
    h('h1', {}, '2027 목표'),
    card('연도대상(APC) 환산 실적',
      h('p', { className: 'big' }, sum.toLocaleString(), h('small', {}, ` / ${yearTarget.toLocaleString()}만원`)),
      bar(sum, yearTarget),
      h('p', { className: 'pace' }, paceText()),
      h('p', { className: 'sub' }, `월별 실적 입력 (월 목표 ${state.salesTarget.toLocaleString()}만원)`),
      h('div', { className: 'months' }, months.map((m, i) => h('label', {},
        h('span', {}, `${i + 1}월`),
        h('input', {
          type: 'number', inputMode: 'numeric', min: 0, value: state.sales[m] ?? '', placeholder: '만원',
          onchange: (e) => { state.sales[m] = Math.max(0, Number(e.target.value) || 0); commit(); },
        }))))),
    state.counters.map((c) => card(c.name,
      h('div', { className: 'row' },
        h('p', { className: 'big' }, `${c.value}`, h('small', {}, ` / ${c.target}${c.unit}`)),
        stepper(c.value, (n) => { c.value = Math.max(0, c.value + n); commit(); })),
      bar(c.value, c.target),
      h('p', { className: 'sub' }, c.note))),
    card(`올해의 목표 (${state.goals.filter((g) => state.achieved[g]).length}/${state.goals.length} 달성)`, state.goals.map(goalRow)),
    booksCard(),
    yearCard(),
  ];
}

function visionView() {
  return [h('h1', {}, '장기 비전'), card('2028년 이후', h('ul', {}, state.vision.map((v) => h('li', {}, v))))];
}

const field = (text, input) => h('label', { className: 'field' }, h('span', {}, text), input);
const textInput = (value, onchange, type = 'text') => h('input', { type, value, onchange: (e) => { onchange(e.target.value); commit(); } });
const numberInput = (value, onchange) => textInput(value, (v) => onchange(Math.max(0, Number(v) || 0)), 'number');
const linesInput = (key) => h('textarea', {
  rows: 7,
  value: state[key].join('\n'),
  onchange: (e) => { state[key] = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); commit(); },
});

function monthSelect(value, onchange) {
  return h('select', { onchange: (e) => { onchange(Number(e.target.value)); commit(); } },
    Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: value === i + 1 }, `${i + 1}월`)));
}
let openTask = '';
function taskEditor(t) {
  const range = (from, to) => Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => m >= from && m <= to);
  const first = Math.min(...t.months);
  const last = Math.max(...t.months);
  return h('details', { open: openTask === t.id, ontoggle: (e) => { if (e.target.open) openTask = t.id; else if (openTask === t.id) openTask = ''; } },
    h('summary', {}, t.name),
    field('이름', textInput(t.name, (v) => { t.name = v.trim() || t.name; })),
    t.group !== 'weekly' && h('div', { className: 'dow' }, [1, 2, 3, 4, 5, 6, 0].map((d) => h('label', {},
      h('input', {
        type: 'checkbox',
        checked: t.days.includes(d),
        onchange: (e) => { t.days = e.target.checked ? [...t.days, d] : t.days.filter((x) => x !== d); commit(); },
      }), DOW[d]))),
    h('div', { className: 'range' },
      monthSelect(first, (m) => { t.months = range(m, Math.max(m, last)); }), '부터',
      monthSelect(last, (m) => { t.months = range(Math.min(m, first), m); }), '까지'),
    h('button', {
      className: 'danger',
      onclick: () => {
        if (!confirm(`'${t.name}' 할 일을 삭제할까요?`)) return;
        state.tasks = state.tasks.filter((x) => x !== t);
        commit();
      },
    }, '삭제'));
}
function addTask(group) {
  const name = prompt('새 할 일 이름')?.trim();
  if (!name) return;
  const days = { morning: [1, 2, 3, 4, 5, 6], work: [1, 2, 3, 4, 5], exam: [1, 2, 3, 4, 5], weekly: [] }[group];
  const id = 'u' + Date.now().toString(36);
  state.tasks.push({ id, name, group, days, months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], from: today });
  openTask = id;
  commit();
}
function exportBackup() {
  state.lastBackup = today;
  save();
  const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
  h('a', { href: url, download: `목표앱-백업-${today}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  render();
}
async function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const next = L.parseState(await file.text());
    if (!confirm('지금 기록을 백업 파일 내용으로 바꿀까요?')) return;
    state = next;
    notice = '백업을 가져왔습니다.';
    commit();
  } catch {
    notice = '가져올 수 없는 파일입니다. 기존 기록은 그대로입니다.';
    render();
  }
}

function settingsView() {
  return [
    h('h1', {}, '설정'),
    Object.entries(L.GROUPS).map(([group, title]) => card(title,
      state.tasks.filter((t) => t.group === group).map(taskEditor),
      h('button', { onclick: () => addTask(group) }, '+ 할 일 추가'))),
    card('활동 기록 항목',
      state.metrics.map((m) => h('div', { className: 'row' },
        textInput(m.name, (v) => { m.name = v.trim() || m.name; }),
        h('button', {
          className: 'danger',
          onclick: () => {
            if (!confirm(`'${m.name}' 항목을 삭제할까요?`)) return;
            state.metrics = state.metrics.filter((x) => x !== m);
            commit();
          },
        }, '삭제'))),
      h('button', {
        onclick: () => {
          const name = prompt('새 항목 이름')?.trim();
          if (!name) return;
          state.metrics.push({ id: 'a' + Date.now().toString(36), name, unit: '건', meeting: /^M\d+$/i.test(name) });
          commit();
        },
      }, '+ 항목 추가')),
    card('나의 다짐 (오늘 화면 맨 위)', textInput(state.reason, (v) => { state.reason = v.trim(); })),
    card('업적 → 미팅 계산',
      field('계약 1건당 평균 환산 (만원)', numberInput(state.perContract, (v) => { state.perContract = v; })),
      field('계약 1건에 필요한 미팅 수', numberInput(state.meetingsPerContract, (v) => { state.meetingsPerContract = v; }))),
    card('시험 날짜', state.exams.map((x) => field(x.name, textInput(x.date, (v) => { x.date = v; }, 'date')))),
    card('목표 숫자',
      field('주간 상담 (1~4월)', numberInput(state.consultTargets.early, (v) => { state.consultTargets.early = v; })),
      field('주간 상담 (5월부터)', numberInput(state.consultTargets.late, (v) => { state.consultTargets.late = v; })),
      field('월 환산 목표 (만원)', numberInput(state.salesTarget, (v) => { state.salesTarget = v; })),
      state.counters.map((c) => field(`${c.name} (${c.unit})`, numberInput(c.target, (v) => { c.target = v; })))),
    card('올해의 목표 (한 줄에 하나)', linesInput('goals')),
    card('장기 비전 (한 줄에 하나)', linesInput('vision')),
    card('알림 (구글 캘린더)',
      h('p', { className: 'sub' }, '누르면 구글 캘린더가 열립니다. 저장한 뒤 캘린더 알림이 켜져 있는지 확인하세요. 한 번씩만 등록하면 됩니다.'),
      L.REMINDERS.map((r) => h('a', { className: 'link', href: L.reminderLink(r, today), target: '_blank', rel: 'noopener' },
        h('strong', {}, `${r.name} 등록`), h('small', {}, r.when)))),
    card('백업',
      h('p', { className: 'sub' }, '기록은 이 휴대폰에만 있습니다. 가끔 파일로 내보내 두세요.'),
      h('button', { onclick: exportBackup }, '백업 내보내기'),
      field('백업 가져오기', h('input', { type: 'file', accept: '.json,application/json', onchange: importBackup }))),
  ];
}

const VIEWS = { today: ['오늘', todayView], week: ['이번 주', weekView], goals: ['목표', goalsView], vision: ['비전', visionView], settings: ['설정', settingsView] };

function render() {
  const main = document.querySelector('main');
  main.replaceChildren(...[notice && h('p', { className: 'notice' }, notice), VIEWS[tab][1]()].flat(2).filter(Boolean));
  document.querySelector('nav.tabs').replaceChildren(...Object.entries(VIEWS).map(([id, [name]]) => h('button', {
    className: id === tab ? 'on' : '',
    onclick: () => { tab = id; notice = ''; if (id !== 'week') selected = today; render(); scrollTo(0, 0); },
  }, name)));
}

// 날짜가 바뀐 채로 앱을 다시 열면 오늘로 옮긴다.
document.addEventListener('visibilitychange', () => {
  if (document.hidden || L.localDate() === today) return;
  today = L.localDate();
  selected = today;
  render();
});

save();
render();
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
