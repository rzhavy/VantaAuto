'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rub = v => new Intl.NumberFormat('ru-RU').format(v) + '\u00a0₽';
document.documentElement.classList.add('js');

// Меню
const menu = $('header>button'), nav = $('#nav');
const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Закрыть' : 'Меню'; };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => e.target.closest('a') && setMenu(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

// Цены берутся из таблицы прайса
const prices = Object.fromEntries($$('[data-price]').map(c => [c.dataset.price, +c.dataset.value]));
$$('[data-price-of]').forEach(el => el.textContent = rub(prices[el.dataset.priceOf]));

// Калькулятор
const calc = $('#calculator');
const selected = () => $$('[name=services]:checked', calc);
const total = () => Math.round(selected().reduce((s, c) => s + prices[c.value], 0) * $('[name=class]:checked', calc).value);
const update = () => $('#total').textContent = selected().length ? 'от ' + rub(total()) : 'выберите услуги';
calc.addEventListener('change', () => {
  update();
  $('#request').elements.calculation.value = '';
  $('#calculation-summary').hidden = true;
});
$$('[data-service]').forEach(a => a.addEventListener('click', () => { $(`[name=services][value="${a.dataset.service}"]`, calc).checked = true; update(); }));
update();

const form = $('#request');
$('#to-form').addEventListener('click', e => {
  const list = selected();
  if (!list.length) { e.preventDefault(); $('#total').textContent = 'сначала отметьте услугу'; return; }
  const text = `${$('[name=class]:checked', calc).parentElement.textContent.trim()}: ${list.map(c => c.parentElement.textContent.trim()).join(', ')}. От ${rub(total())}`;
  form.elements.calculation.value = text;
  form.elements.service.value = list.length > 1 ? 'complex' : list[0].value;
  const out = $('#calculation-summary'); out.textContent = 'Ваш расчёт: ' + text; out.hidden = false;
});

// Фильтр галереи
const filters = $$('[data-filter]');
filters.forEach(b => b.addEventListener('click', () => {
  filters.forEach(f => f.setAttribute('aria-pressed', f === b));
  $$('[data-category]').forEach(li => li.hidden = b.dataset.filter !== 'all' && li.dataset.category !== b.dataset.filter);
}));

// Просмотр изображений
const box = $('#lightbox'), big = $('img', box);
let shots = [], index = 0;
const show = i => { index = (i + shots.length) % shots.length; const img = $('img', shots[index]); big.src = img.src; big.alt = img.alt; };
$$('[data-lightbox]').forEach(b => b.addEventListener('click', () => {
  shots = $$('[data-lightbox]').filter(x => !x.closest('li').hidden);
  $('[data-prev]', box).hidden = $('[data-next]', box).hidden = shots.length < 2;
  show(shots.indexOf(b)); box.showModal();
}));
$('[data-prev]', box).addEventListener('click', () => show(index - 1));
$('[data-next]', box).addEventListener('click', () => show(index + 1));
$('[data-close]', box).addEventListener('click', () => box.close());
box.addEventListener('click', e => e.target === box && box.close());
box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(index - 1); if (e.key === 'ArrowRight') show(index + 1); });

// До/После: ползунок и перетаскивание по фото
const compare = $('#compare'), range = $('#compare-range');
const setPos = v => { range.value = v; compare.style.setProperty('--pos', range.value + '%'); };
range.addEventListener('input', () => setPos(range.value));
const drag = e => { const r = e.currentTarget.getBoundingClientRect(); setPos((e.clientX - r.left) / r.width * 100); };
$$('#compare>div').forEach(d => {
  d.addEventListener('pointerdown', e => { d.setPointerCapture(e.pointerId); drag(e); });
  d.addEventListener('pointermove', e => d.hasPointerCapture(e.pointerId) && drag(e));
});

// Демо-форма: ничего не отправляет и не сохраняет
form.noValidate = true;
const fields = $$('[required]', form);
const check = f => {
  const v = f.value.trim();
  const msg = !v ? 'Заполните это поле' : f.type === 'tel' && (!/^[\d\s()+-]+$/.test(v) || v.replace(/\D/g, '').length < 10) ? 'Введите номер: не менее 10 цифр' : '';
  f.setAttribute('aria-invalid', !!msg);
  const out = document.getElementById(f.id + '-error'); if (out) out.textContent = msg;
  return !msg;
};
fields.forEach(f => f.addEventListener('input', () => { $('#form-status').textContent = ''; if (f.getAttribute('aria-invalid') === 'true') check(f); }));
form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = fields.filter(f => !check(f));
  if (bad.length) { bad[0].focus(); $('#form-status').textContent = 'Проверьте отмеченные поля.'; return; }
  form.reset(); form.elements.calculation.value = ''; $('#calculation-summary').hidden = true;
  $('#form-status').textContent = 'Форма заполнена верно. Это демо: заявка никуда не отправлена.';
});
