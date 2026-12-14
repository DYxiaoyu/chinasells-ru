/* China Sells — виджет обратной связи.
 * Самостоятельно вставляет кнопку в шапку (или плавающую кнопку на страницах без шапки)
 * и отправляет сообщение в CRM: POST https://hyjj.shop/api/feedback
 * Подключение на странице: <script src="js/feedback.js" defer></script>
 */
(function () {
  'use strict';
  if (window.__csFeedbackReady) return;
  window.__csFeedbackReady = true;

  var API = 'https://hyjj.shop/api/feedback';
  var TYPES = [
    { key: 'bug', label: 'Ошибка' },
    { key: 'suggestion', label: 'Предложение' },
    { key: 'question', label: 'Вопрос' },
    { key: 'experience', label: 'Удобство' }
  ];

  var state = { type: 'bug', busy: false };

  var CSS = [
    '.csfb-open{width:34px;height:34px;margin-left:6px;padding:0;display:inline-flex;align-items:center;justify-content:center;',
    'border:1px solid rgba(255,255,255,.26);border-radius:50%;background:transparent;color:#fff;opacity:.85;',
    'transition:border-color .18s ease,background .18s ease,opacity .18s ease;flex:0 0 auto;line-height:0}',
    '.csfb-open:hover{opacity:1;border-color:#fff;background:rgba(255,255,255,.08)}',
    '.csfb-open svg{width:15px;height:15px;display:block}',
    '.csfb-mobile{display:flex;align-items:center;justify-content:space-between;width:100%;padding:12px 0;',
    'border:0;border-bottom:1px solid rgba(255,255,255,.09);background:transparent;color:inherit;font-size:13px;text-align:left}',
    '.csfb-float{position:fixed;right:18px;bottom:18px;z-index:60;display:inline-flex;align-items:center;gap:8px;',
    'height:40px;padding:0 16px;border:1px solid rgba(13,27,40,.2);border-radius:999px;background:#fffdf6;color:#0d1b28;',
    'font-size:12px;font-weight:600;letter-spacing:.02em;box-shadow:0 10px 26px rgba(0,0,0,.24)}',
    '.csfb-float svg{width:15px;height:15px}',

    '.csfb-mask{position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;padding:24px;',
    'background:rgba(7,17,26,.72);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}',
    '.csfb-mask[hidden]{display:none}',
    '.csfb-dialog{width:100%;max-width:520px;max-height:calc(100vh - 48px);overflow:auto;background:#fffdf6;color:#0d1b28;',
    'border:1px solid #d4cbb9;box-shadow:0 30px 80px rgba(0,0,0,.4);border-radius:0}',
    '.csfb-head{display:flex;align-items:flex-start;gap:16px;padding:22px 24px 0}',
    '.csfb-kicker{display:block;font-size:9.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#b98732}',
    '.csfb-title{margin:6px 0 0;font-size:20px;line-height:1.25;letter-spacing:-.01em}',
    '.csfb-close{margin-left:auto;width:32px;height:32px;flex:0 0 32px;display:inline-flex;align-items:center;justify-content:center;',
    'border:1px solid #d4cbb9;background:transparent;color:#6f6a5d;font-size:18px;line-height:1}',
    '.csfb-close:hover{color:#0d1b28;border-color:#0d1b28}',
    '.csfb-sub{margin:10px 24px 0;font-size:12.5px;line-height:1.6;color:#6f6a5d}',
    '.csfb-form{padding:18px 24px 24px}',
    '.csfb-label{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:12px;font-weight:600;color:#0d1b28}',
    '.csfb-req{font-size:9px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#c9452f}',
    '.csfb-opt{font-size:9px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#8d8778}',
    '.csfb-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 18px}',
    '.csfb-chip{height:30px;padding:0 12px;border:1px solid #d4cbb9;background:transparent;color:#4a463c;font-size:11.5px}',
    '.csfb-chip:hover{border-color:#b98732;color:#0d1b28}',
    '.csfb-chip[aria-checked="true"]{border-color:#c9452f;color:#c9452f;background:rgba(201,69,47,.05);font-weight:600}',
    '.csfb-field{width:100%;border:1px solid #d4cbb9;background:#fff;color:#0d1b28;font-size:13px;padding:11px 12px;',
    'outline:none;border-radius:0}',
    '.csfb-field:focus{border-color:#0d1b28}',
    '.csfb-field::placeholder{color:#a49d8d}',
    '.csfb-textarea{min-height:104px;resize:vertical;line-height:1.55;margin-bottom:16px}',
    '.csfb-error{margin:12px 0 0;font-size:12px;color:#c9452f}',
    '.csfb-error[hidden]{display:none}',
    '.csfb-foot{display:flex;align-items:center;gap:12px;margin-top:18px;flex-wrap:wrap}',
    '.csfb-hint{font-size:11px;color:#8d8778;line-height:1.5;flex:1 1 180px;min-width:0}',
    '.csfb-submit{height:40px;padding:0 22px;border:1px solid #c9452f;background:#c9452f;color:#fff;font-size:11.5px;',
    'font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-left:auto;transition:background .18s}',
    '.csfb-submit:hover{background:#a93625;border-color:#a93625}',
    '.csfb-submit[disabled]{opacity:.55;cursor:default}',
    '.csfb-done{padding:18px 24px 28px;text-align:center}',
    '.csfb-done[hidden]{display:none}',
    '.csfb-done-mark{width:46px;height:46px;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;',
    'border:1px solid #b98732;border-radius:50%;color:#b98732;font-size:20px}',
    '.csfb-done h4{margin:0 0 6px;font-size:16px}',
    '.csfb-done p{margin:0;font-size:12.5px;color:#6f6a5d;line-height:1.6}',
    '.csfb-done button{margin-top:18px;height:38px;padding:0 22px;border:1px solid #0d1b28;background:#0d1b28;color:#fffdf6;',
    'font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}',
    '@media (max-width:720px){',
    '.csfb-mask{padding:0;align-items:flex-end}',
    '.csfb-dialog{max-width:none;max-height:92vh;border:0;border-top:2px solid #c9452f}',
    '.csfb-head{padding:18px 18px 0}',
    '.csfb-sub{margin:8px 18px 0}',
    '.csfb-form{padding:16px 18px 26px}',
    '.csfb-textarea{min-height:88px}',
    '.csfb-submit{width:100%;margin-left:0}',
    '.csfb-float{right:14px;bottom:14px;height:44px;padding:0 14px}',
    '}'
  ].join('');

  function injectStyle() {
    var style = document.createElement('style');
    style.id = 'csfb-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  var ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.6 9.6 0 0 1-3.3-.7L3 21l1.8-4.6A8.2 8.2 0 0 1 3.6 11.5a8.4 8.4 0 0 1 8.4-8.4h.4a8.4 8.4 0 0 1 8.6 8.4z"/></svg>';

  function buildModal() {
    var mask = document.createElement('div');
    mask.className = 'csfb-mask';
    mask.id = 'csfb-mask';
    mask.hidden = true;
    mask.innerHTML =
      '<div class="csfb-dialog" role="dialog" aria-modal="true" aria-labelledby="csfb-title">' +
      '<div class="csfb-head"><div><span class="csfb-kicker">Обратная связь</span>' +
      '<h3 class="csfb-title" id="csfb-title">Сообщите о проблеме</h3></div>' +
      '<button type="button" class="csfb-close" aria-label="Закрыть">×</button></div>' +
      '<p class="csfb-sub">Нашли ошибку или есть предложение по сайту? Напишите — мы читаем каждое сообщение.</p>' +
      '<form class="csfb-form" id="csfb-form" novalidate>' +
      '<div class="csfb-chips" role="radiogroup" aria-label="Тип обращения"></div>' +
      '<label class="csfb-label" for="csfb-desc">Что случилось?<span class="csfb-req">Обязательно</span></label>' +
      '<textarea id="csfb-desc" class="csfb-field csfb-textarea" maxlength="2000" ' +
      'placeholder="Укажите страницу, что вы делали и что именно произошло."></textarea>' +
      '<label class="csfb-label" for="csfb-contact">Контакт<span class="csfb-opt">Необязательно</span></label>' +
      '<input id="csfb-contact" class="csfb-field" maxlength="120" autocomplete="off" ' +
      'placeholder="Телефон, WhatsApp или e-mail — чтобы ответить вам">' +
      '<p class="csfb-error" id="csfb-error" hidden></p>' +
      '<div class="csfb-foot"><span class="csfb-hint">Контакты не передаём третьим лицам.</span>' +
      '<button type="submit" class="csfb-submit" id="csfb-submit">Отправить</button></div>' +
      '</form>' +
      '<div class="csfb-done" id="csfb-done" hidden>' +
      '<div class="csfb-done-mark">✓</div><h4>Спасибо, получили</h4>' +
      '<p>Сообщение уже в работе. Если оставили контакт — ответим лично.</p>' +
      '<button type="button" id="csfb-again">Закрыть</button></div>' +
      '</div>';

    var chips = mask.querySelector('.csfb-chips');
    TYPES.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'csfb-chip';
      btn.dataset.key = item.key;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', item.key === state.type ? 'true' : 'false');
      btn.textContent = item.label;
      btn.addEventListener('click', function () {
        state.type = item.key;
        chips.querySelectorAll('.csfb-chip').forEach(function (el) {
          el.setAttribute('aria-checked', el === btn ? 'true' : 'false');
        });
      });
      chips.appendChild(btn);
    });

    document.body.appendChild(mask);
    return mask;
  }

  var refs = {};

  function showError(message) {
    refs.error.textContent = message;
    refs.error.hidden = false;
  }

  function clearError() {
    refs.error.hidden = true;
    refs.error.textContent = '';
  }

  function open() {
    if (!refs.mask) {
      refs.mask = buildModal();
      refs.form = refs.mask.querySelector('#csfb-form');
      refs.desc = refs.mask.querySelector('#csfb-desc');
      refs.contact = refs.mask.querySelector('#csfb-contact');
      refs.error = refs.mask.querySelector('#csfb-error');
      refs.submit = refs.mask.querySelector('#csfb-submit');
      refs.done = refs.mask.querySelector('#csfb-done');
      refs.form.addEventListener('submit', submit);
      refs.mask.querySelector('.csfb-close').addEventListener('click', close);
      refs.mask.querySelector('#csfb-again').addEventListener('click', close);
      refs.mask.addEventListener('mousedown', function (event) {
        if (event.target === refs.mask) close();
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && refs.mask && !refs.mask.hidden) close();
      });
    }
    clearError();
    refs.form.hidden = false;
    refs.done.hidden = true;
    refs.mask.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    refs.desc.focus();
  }

  function close() {
    if (!refs.mask) return;
    refs.mask.hidden = true;
    document.documentElement.style.overflow = '';
  }

  function submit(event) {
    event.preventDefault();
    if (state.busy) return;
    var description = refs.desc.value.trim();
    if (!description) {
      showError('Опишите, пожалуйста, что произошло.');
      refs.desc.focus();
      return;
    }
    clearError();
    state.busy = true;
    refs.submit.disabled = true;
    refs.submit.textContent = 'Отправляем…';

    var payload = {
      type: state.type,
      description: description,
      contact: refs.contact.value.trim(),
      contactEmail: '',
      lang: 'ru',
      path: window.location.pathname || '/',
      viewport: window.innerWidth + '×' + window.innerHeight
    };

    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        return response.json().catch(function () {
          return {};
        }).then(function (data) {
          if (!response.ok || !data || !data.ok) {
            var failure;
            if (response.status === 429) {
              failure = new Error('Слишком много сообщений за короткое время. Попробуйте позже.');
            } else {
              failure = new Error(
                (data && data.error && data.error.message) ||
                  (data && data.message) ||
                  'Не удалось отправить. Попробуйте ещё раз.'
              );
            }
            failure.csMessage = true;
            throw failure;
          }
          return data;
        });
      })
      .then(function () {
        refs.form.hidden = true;
        refs.done.hidden = false;
        refs.desc.value = '';
        refs.contact.value = '';
      })
      .catch(function (error) {
        // 只展示我们自己写的俄语提示，浏览器原始报错（如 Failed to fetch）不暴露给访客。
        showError(
          (error && error.csMessage && error.message) ||
            'Не удалось отправить. Проверьте соединение и попробуйте снова.'
        );
      })
      .then(function () {
        state.busy = false;
        refs.submit.disabled = false;
        refs.submit.textContent = 'Отправить';
      });
  }

  function mount() {
    injectStyle();

    var nav = document.querySelector('.ix-nav');
    var mobile = document.getElementById('mobileMenu');

    if (nav) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'csfb-open';
      button.title = 'Сообщить об ошибке или предложении';
      button.setAttribute('aria-label', 'Сообщить об ошибке или предложении');
      button.innerHTML = ICON;
      button.addEventListener('click', open);
      var cta = nav.querySelector('a.cta');
      if (cta) nav.insertBefore(button, cta);
      else nav.appendChild(button);
    }

    if (mobile) {
      var mobileButton = document.createElement('button');
      mobileButton.type = 'button';
      mobileButton.className = 'csfb-mobile';
      mobileButton.innerHTML =
        '<span>Сообщить о проблеме</span><span aria-hidden="true">' + ICON + '</span>';
      mobileButton.addEventListener('click', open);
      var mobileCta = mobile.querySelector('a.cta');
      if (mobileCta) mobile.insertBefore(mobileButton, mobileCta);
      else mobile.appendChild(mobileButton);
    }

    if (!nav && !mobile) {
      var floatButton = document.createElement('button');
      floatButton.type = 'button';
      floatButton.className = 'csfb-float';
      floatButton.innerHTML = ICON + '<span>Обратная связь</span>';
      floatButton.addEventListener('click', open);
      document.body.appendChild(floatButton);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();