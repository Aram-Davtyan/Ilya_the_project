const planNames = { basic: 'Базовый', optimal: 'Оптимальный', extended: 'Расширенный' };
const propertyNames = { new: 'Новостройка', resale: 'Вторичное жильё' };
const roomNames = { apartment: 'Квартира', house: 'Дом', office: 'Офис' };
// Пакетные цены за м² квартиры: работы и материалы включены.
const packageRates = { basic: 20000, optimal: 23000, extended: 27000 };
const serviceCards = [...document.querySelectorAll('#services [data-service-plan]')];
// New-build copy is also present in HTML; switching back restores it verbatim.
const serviceContent = {
  new: Object.fromEntries(serviceCards.map((card) => [card.dataset.servicePlan, {
    intro: card.querySelector('.service-intro').textContent,
    features: [...card.querySelectorAll('.check-list li')].map((item) => item.textContent),
  }])),
  resale: {
    basic: {
      intro: 'Обновление отделки с подготовкой существующих поверхностей.',
      features: ['Снятие обоев и старых покрытий', 'Подготовка стен и полов', 'Новые обои и ламинат', 'Проверка электрики и сантехники', 'Обновление отделки санузла'],
    },
    optimal: {
      intro: 'Новая отделка и обновлённые коммуникации для вашей квартиры.',
      features: ['Всё из пакета «Базовый»', 'Замена электрики и сантехники', 'Выравнивание стен и полов', 'Покраска, керамогранит и кварцвинил', 'Установка дверей и сантехники'],
    },
    extended: {
      intro: 'Новый интерьер по дизайн-проекту с индивидуальными деталями.',
      features: ['Всё из пакета «Оптимальный»', 'Работы по дизайн-проекту', 'Декоративные покрытия стен', 'Двери и плинтусы скрытого монтажа', 'Сценарии освещения и подсветка'],
    },
  },
};
const state = { area: 65, plan: 'optimal', property: 'new', room: 'apartment' };
const calculatorForm = document.querySelector('#calculator-form');
const areaInput = document.querySelector('#area');
const propertySelect = document.querySelector('#property');
const roomSelect = document.querySelector('#room');
const planSelect = document.querySelector('#repair-plan');
const calculatorNote = document.querySelector('#calculator-note');
const money = new Intl.NumberFormat('ru-RU');
const resultNames = { work: 'Стоимость работ', materials: 'Стоимость материалов', total: 'Итоговая стоимость' };

function showEstimate(values) {
  for (const key of ['work', 'materials', 'total']) {
    const output = document.querySelector(`#estimate-${key}`);
    const value = values[key];
    const included = Boolean(values.included && key !== 'total');
    output.textContent = included ? 'В пакете' : value == null ? '—' : money.format(value);
    output.classList.toggle('estimate-included', included);
    output.setAttribute('aria-label', included ? `${resultNames[key]}: включено в пакет` : `${resultNames[key]} ${value == null ? 'уточняется' : `предварительно ${money.format(value)} рублей`}`);
    output.parentElement.querySelector('.result-from').hidden = true;
    output.parentElement.querySelector('.result-currency').hidden = included || value == null;
  }
}

function markEstimateChanged() {
  showEstimate({ work: null, materials: null, total: null });
  calculatorNote.textContent = 'Параметры выбраны. Нажмите «Рассчитать», чтобы узнать предварительную стоимость.';
}

function syncProperty(property, announce = true) {
  state.property = property;
  propertySelect.value = property;
  document.querySelectorAll('[data-property]').forEach((button) => {
    const active = button.dataset.property === property;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  serviceCards.forEach((card) => {
    const content = serviceContent[property][card.dataset.servicePlan];
    card.querySelector('.service-intro').textContent = content.intro;
    card.querySelector('.check-list').replaceChildren(...content.features.map((text) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
  });
  if (announce) {
    document.querySelector('#services-property-status').textContent = `Показаны пакеты для ${property === 'new' ? 'новостройки' : 'вторичного жилья'}.`;
    markEstimateChanged();
  }
}

calculatorForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!calculatorForm.reportValidity()) return;
  state.area = Number(areaInput.value);
  state.plan = planSelect.value;
  state.property = propertySelect.value;
  state.room = roomSelect.value;
  const included = state.room === 'apartment';
  const total = included ? Math.round(state.area * packageRates[state.plan]) : null;
  showEstimate({ work: null, materials: null, total, included });
  const selection = `${propertyNames[state.property]} · ${roomNames[state.room]} · Пакет «${planNames[state.plan]}» · ${state.area} м².`;
  calculatorNote.textContent = included
    ? `${selection} ${money.format(packageRates[state.plan])} ₽/м² — работы и материалы включены. Предварительно ${money.format(total)} ₽. Состав пакета и точную смету согласуем после обсуждения проекта и замеров.`
    : `${selection} Цены пакетов указаны для квартир. Для дома или офиса подготовим индивидуальную смету.`;
});

propertySelect.addEventListener('change', () => syncProperty(propertySelect.value));
roomSelect.addEventListener('change', () => {
  state.room = roomSelect.value;
  markEstimateChanged();
});
planSelect.addEventListener('change', () => {
  state.plan = planSelect.value;
  markEstimateChanged();
});
areaInput.addEventListener('input', markEstimateChanged);

document.querySelectorAll('[data-select-plan]').forEach((button) => {
  button.addEventListener('click', () => {
    state.plan = button.dataset.selectPlan;
    planSelect.value = state.plan;
    markEstimateChanged();
    document.querySelector('#calculator').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    planSelect.focus({ preventScroll: true });
  });
});

document.querySelectorAll('[data-property]').forEach((button) => {
  button.addEventListener('click', () => syncProperty(button.dataset.property));
});

syncProperty(state.property, false);

document.querySelectorAll('.project-compare').forEach((comparison) => {
  const slider = comparison.querySelector('.project-slider');
  let selectedValue = slider.value;

  function showComparison() {
    comparison.style.setProperty('--compare-position', `${slider.value}%`);
    slider.setAttribute('aria-valuetext', `${slider.value}% кадра до ремонта`);
  }

  slider.hidden = false;
  showComparison();
  slider.addEventListener('input', () => {
    selectedValue = slider.value;
    showComparison();
  });
  comparison.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || event.buttons) return;
    const bounds = comparison.getBoundingClientRect();
    slider.value = Math.round((event.clientX - bounds.left) / bounds.width * 100);
    showComparison();
  });
  comparison.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'mouse') return;
    slider.value = selectedValue;
    showComparison();
  });
});

// Keep at most one process step open, including browsers without details grouping.
const processSteps = document.querySelectorAll('.process-steps details');
processSteps.forEach((step) => {
  step.addEventListener('toggle', () => {
    if (!step.open) return;
    processSteps.forEach((other) => {
      if (other !== step) other.open = false;
    });
  });
});

const siteHeader = document.querySelector('.site-header');
function updateHeader() {
  siteHeader.classList.toggle('is-scrolled', window.scrollY > 40);
}
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

const menuButton = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');
function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  mobileNav.hidden = !open;
  siteHeader.classList.toggle('menu-open', open);
}
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});
window.matchMedia('(min-width: 1001px)').addEventListener('change', (event) => {
  if (event.matches) setMenu(false);
});
document.querySelector('#year').textContent = String(new Date().getFullYear());

const contactForm = document.querySelector('#contact-form');
const contactName = document.querySelector('#contact-name');
const contactPhone = document.querySelector('#contact-phone');
const contactPlan = document.querySelector('#contact-plan');
const contactContext = document.querySelector('#contact-context');
const contactStatus = document.querySelector('#contact-form-status');
const contactSubmit = document.querySelector('.contact-submit');
let contactSending = false;
let phoneTouched = false;
let phoneEditError = '';
let phonePrefixTyped = false;
let nameTouched = false;

function phoneDigits() {
  return contactPhone.value.replace(/\D/g, '');
}

function formatPhone(digits) {
  if (!digits) return '';
  let value = `(${digits.slice(0, 3)}`;
  if (digits.length >= 3) value += ') ';
  value += digits.slice(3, 6);
  if (digits.length > 6) value += `-${digits.slice(6, 8)}`;
  if (digits.length > 8) value += `-${digits.slice(8, 10)}`;
  return value;
}

function caretForDigit(value, count) {
  if (count === 0) return value ? 1 : 0;
  let found = 0;
  for (let i = 0; i < value.length; i += 1) {
    if (/\d/.test(value[i]) && ++found === count) {
      let caret = i + 1;
      while (caret < value.length && !/\d/.test(value[caret])) caret += 1;
      return caret;
    }
  }
  return value.length;
}

function showFieldError(input, message) {
  document.querySelector(`#${input.id}-error`).textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

function validatePhone(show = false) {
  const digits = phoneDigits();
  const error = phoneEditError || (!digits ? 'Укажите номер телефона.' : digits.length !== 10 ? `Не хватает цифр: введите ещё ${10 - digits.length}.` : /^(\d)\1{9}$/.test(digits) ? 'Проверьте номер: он не может состоять из одинаковых цифр.' : '');
  contactPhone.setCustomValidity(error);
  if (show || phoneTouched) showFieldError(contactPhone, error);
  return !error;
}

function normalizedName() {
  return contactName.value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

function validateName(show = false) {
  const value = normalizedName();
  const error = value.length < 2 ? 'Укажите имя — минимум два символа.' : value.length > 80 ? 'Имя должно быть не длиннее 80 символов.' : !/^[\p{L}\p{M}][\p{L}\p{M}\s.'’ʼ-]*$/u.test(value) ? 'В имени допустимы буквы, пробелы, дефис и апостроф.' : '';
  contactName.setCustomValidity(error);
  if (show || nameTouched) showFieldError(contactName, error);
  return !error;
}

function writePhone(digits, caret = digits.length) {
  phoneEditError = '';
  if (!digits) phonePrefixTyped = false;
  contactPhone.value = formatPhone(digits);
  const position = caretForDigit(contactPhone.value, caret);
  contactPhone.setSelectionRange(position, position);
  document.querySelector('#contact-phone-hint').textContent = 'Начинайте с 8, +7 или кода оператора — формат подставим автоматически.';
  validatePhone();
}

function rejectPhoneEdit(message, invalid = false) {
  document.querySelector('#contact-phone-hint').textContent = message;
  if (invalid) {
    phoneEditError = message;
    phoneTouched = true;
    validatePhone(true);
  }
}

function insertPhone(text, fromPaste = false) {
  if (contactSending) return;
  const current = phoneDigits();
  const start = (contactPhone.value.slice(0, contactPhone.selectionStart).match(/\d/g) || []).length;
  const end = (contactPhone.value.slice(0, contactPhone.selectionEnd).match(/\d/g) || []).length;
  const replacingAll = !current || (start === 0 && end === current.length);
  let digits = text.replace(/\D/g, '');
  if (!digits) {
    rejectPhoneEdit('В номере можно вводить только цифры.', fromPaste);
    return;
  }
  if (replacingAll && text.trim().startsWith('+') && !text.trim().startsWith('+7')) {
    rejectPhoneEdit('Здесь нужен номер с кодом +7. Проверьте код страны.', fromPaste);
    return;
  }
  // A separately typed 8 or 7 is the prefix, not the first national digit.
  // Remember it while the field is empty so 8 800… keeps the second 8.
  if (replacingAll && (current || fromPaste)) phonePrefixTyped = false;
  if (!fromPaste && replacingAll && !phonePrefixTyped && /^[78]$/.test(digits)) {
    writePhone('');
    phonePrefixTyped = true;
    return;
  }
  if (replacingAll && digits.length === 11 && /^[78]/.test(digits)) digits = digits.slice(1);
  const next = replacingAll ? digits : current.slice(0, start) + digits + current.slice(end);
  if (next.length > 10) {
    rejectPhoneEdit(fromPaste ? 'Слишком длинный номер. Проверьте его и вставьте заново — без добавочного номера.' : 'В номере уже 10 цифр. Чтобы исправить его, выделите нужные цифры или удалите лишние.', fromPaste);
    return;
  }
  writePhone(next, replacingAll ? next.length : start + digits.length);
}

contactPhone.addEventListener('beforeinput', (event) => {
  if (event.isComposing || !event.cancelable || contactSending) return;
  if (event.inputType === 'insertText' && event.data != null) {
    event.preventDefault();
    insertPhone(event.data);
  } else if (['deleteContentBackward', 'deleteContentForward'].includes(event.inputType)) {
    event.preventDefault();
    const digits = phoneDigits();
    let start = (contactPhone.value.slice(0, contactPhone.selectionStart).match(/\d/g) || []).length;
    let end = (contactPhone.value.slice(0, contactPhone.selectionEnd).match(/\d/g) || []).length;
    if (start === end) {
      if (event.inputType === 'deleteContentBackward') start = Math.max(0, start - 1);
      else end = Math.min(digits.length, end + 1);
    }
    writePhone(digits.slice(0, start) + digits.slice(end), start);
  }
});

contactPhone.addEventListener('paste', (event) => {
  event.preventDefault();
  insertPhone(event.clipboardData.getData('text'), true);
});

// Autofill, drag/drop, undo and browsers without beforeinput still normalize here.
contactPhone.addEventListener('input', () => {
  const original = contactPhone.value;
  let digits = original.replace(/\D/g, '');
  if (digits.length === 11 && /^[78]/.test(digits)) digits = digits.slice(1);
  if (digits.length > 10 || (original.trim().startsWith('+') && !original.trim().startsWith('+7'))) {
    contactPhone.value = '';
    phoneTouched = true;
    showFieldError(contactPhone, 'Проверьте номер: нужен код +7 и 10 цифр после него.');
    contactPhone.setCustomValidity('Проверьте номер телефона.');
    return;
  }
  const caret = (original.slice(0, contactPhone.selectionStart).match(/\d/g) || []).length;
  writePhone(digits, Math.min(caret, digits.length));
});

contactPhone.addEventListener('blur', () => { phoneTouched = true; validatePhone(true); });
contactName.addEventListener('blur', () => {
  contactName.value = normalizedName();
  nameTouched = true;
  validateName(true);
});
contactName.addEventListener('input', () => validateName());

document.querySelectorAll('[data-inquire-plan]').forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    if (contactSending) return;
    const plan = link.dataset.inquirePlan;
    contactPlan.value = plan;
    contactContext.textContent = `Интересует: пакет «${planNames[plan]}»`;
    contactContext.hidden = false;
    contactForm.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    contactName.focus({ preventScroll: true });
  });
});

contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (contactSending) return;
  const validName = validateName(true);
  const validPhone = validatePhone(true);
  nameTouched = phoneTouched = true;
  if (!validName || !validPhone) {
    (validName ? contactPhone : contactName).focus();
    return;
  }
  contactStatus.dataset.state = '';
  if (location.protocol === 'file:') {
    contactStatus.dataset.state = 'error';
    contactStatus.textContent = 'Приём заявок пока не подключён. Данные не отправлены.';
    return;
  }
  const payload = { name: normalizedName(), phone: `+7${phoneDigits()}`, plan: contactPlan.value };
  contactSending = true;
  contactForm.setAttribute('aria-busy', 'true');
  contactName.readOnly = contactPhone.readOnly = true;
  contactSubmit.disabled = true;
  contactSubmit.textContent = 'Отправляем…';
  try {
    const response = await fetch('/api/leads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(25000),
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true) throw new Error(result.code === 'NOT_CONFIGURED' ? 'NOT_CONFIGURED' : 'DELIVERY_FAILED');
    contactStatus.dataset.state = 'success';
    contactStatus.textContent = 'Спасибо! Заявка отправлена. Свяжемся с вами по указанному номеру.';
    contactForm.reset();
    document.querySelector('#contact-phone-hint').textContent = 'Начинайте с 8, +7 или кода оператора — формат подставим автоматически.';
    contactContext.hidden = true;
    nameTouched = phoneTouched = false;
    phonePrefixTyped = false;
    phoneEditError = '';
    showFieldError(contactName, '');
    showFieldError(contactPhone, '');
    contactName.setCustomValidity('');
    contactPhone.setCustomValidity('');
  } catch (error) {
    contactStatus.dataset.state = 'error';
    contactStatus.textContent = error.message === 'NOT_CONFIGURED' ? 'Приём заявок пока не подключён. Данные не отправлены.' : 'Не удалось подтвердить отправку. Данные сохранены в полях — попробуйте ещё раз чуть позже.';
  } finally {
    contactSending = false;
    contactForm.removeAttribute('aria-busy');
    contactName.readOnly = contactPhone.readOnly = false;
    contactSubmit.disabled = false;
    contactSubmit.textContent = 'Отправить заявку';
  }
});

if (location.protocol !== 'file:') {
  fetch('/api/leads/status').then((response) => response.json()).then((result) => {
    if (result.ready && !contactStatus.dataset.state) contactStatus.textContent = 'Оставьте имя и номер — свяжемся, чтобы обсудить детали.';
  }).catch(() => {});
}
