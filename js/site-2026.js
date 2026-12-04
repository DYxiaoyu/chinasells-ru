/* China Sells — site 2026 interactions */
(function () {
  'use strict';

  var STORE_KEY = 'chinasells_inquiry_v1';
  var WA_PHONE = '8619895947232';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) {}
  }

  /* ---------- mobile menu ---------- */
  var burger = $('.ix-burger');
  var mobile = $('#mobileMenu');
  if (burger && mobile) {
    burger.addEventListener('click', function () {
      var open = mobile.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      burger.textContent = open ? '✕' : '☰';
    });
    $all('a', mobile).forEach(function (a) {
      a.addEventListener('click', function () {
        mobile.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        burger.textContent = '☰';
      });
    });
  }

  /* ---------- toast ---------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ---------- inquiry basket ---------- */
  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (x) { return x && x.id && x.title; }) : [];
    } catch (e) { return []; }
  }
  function writeStore(items) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(items)); } catch (e) {}
  }
  function inquiryMessage(items) {
    return 'Здравствуйте, Алия! Интересует закупка из Китая по направлениям:\n' +
      items.map(function (it, i) { return (i + 1) + '. ' + it.title + (it.cat ? ' (' + it.cat + ')' : ''); }).join('\n') +
      '\n\nПодскажите, пожалуйста, MOQ, срок и цену. Готов(а) уточнить детали.';
  }
  function renderInquiry() {
    var items = readStore();
    var countEl = $('#inquiryCount');
    var titlesEl = $('#inquiryTitles');
    var thumbsEl = $('#inquiryThumbs');
    var bar = $('#inquiryBar');
    if (countEl) countEl.textContent = String(items.length);
    if (titlesEl) {
      titlesEl.textContent = items.length
        ? items.map(function (it) { return it.title; }).join(' · ')
        : 'Выберите карточки каталога';
    }
    if (thumbsEl) {
      thumbsEl.innerHTML = items.slice(0, 4).map(function (it) {
        return it.img ? '<img src="' + it.img.replace(/"/g, '&quot;') + '" alt="">' : '';
      }).join('');
    }
    if (bar) bar.classList.toggle('show', items.length > 0);

    /* sync add buttons */
    $all('[data-add]').forEach(function (btn) {
      var id = btn.getAttribute('data-id');
      var inQ = items.some(function (it) { return it.id === id; });
      btn.classList.toggle('on', inQ);
      btn.setAttribute('aria-pressed', inQ ? 'true' : 'false');
      if (btn.classList.contains('ix-add')) {
        btn.textContent = inQ ? '✓ В запросе' : '+ В запрос';
      } else {
        btn.textContent = inQ ? '✓' : '+';
      }
    });
  }
  function addItem(btn) {
    var id = btn.getAttribute('data-id');
    if (!id) return;
    var items = readStore();
    if (items.some(function (it) { return it.id === id; })) {
      toast('Уже в запросе');
      return;
    }
    items.push({
      id: id,
      title: btn.getAttribute('data-title') || id,
      cat: btn.getAttribute('data-cat') || '',
      img: btn.getAttribute('data-img') || ''
    });
    writeStore(items);
    renderInquiry();
    toast('Добавлено в запрос');
    track('add_to_inquiry', { item_id: id, item_name: btn.getAttribute('data-title') || id });
  }
  $all('[data-add]').forEach(function (btn) {
    btn.addEventListener('click', function () { addItem(btn); });
  });

  var clearBtn = $('#inquiryClear');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      writeStore([]);
      renderInquiry();
      toast('Запрос очищен');
    });
  }

  var sendBtn = $('#inquirySend');
  if (sendBtn) {
    sendBtn.addEventListener('click', function () {
      var items = readStore();
      if (!items.length) { toast('Сначала выберите направления'); return; }
      var text = inquiryMessage(items);
      track('inquiry_send', { items: items.map(function (it) { return it.id; }).join(',') });
      window.open('https://wa.me/' + WA_PHONE + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  renderInquiry();

  /* ---------- home catalog rail ---------- */
  var rail = $('#catalogRail');
  var prev = $('[data-rail-prev]');
  var next = $('[data-rail-next]');
  function scrollRail(dir) {
    if (!rail) return;
    var card = rail.querySelector('.ix-pcard');
    var step = card ? card.getBoundingClientRect().width + 16 : 300;
    rail.scrollBy({ left: dir * step * 2, behavior: 'smooth' });
  }
  if (prev) prev.addEventListener('click', function () { scrollRail(-1); });
  if (next) next.addEventListener('click', function () { scrollRail(1); });

  /* ---------- catalog filters ---------- */
  var grid = $('#catalogGrid');
  if (grid) {
    var cards = $all('.ix-grid-card', grid);
    var filters = $all('.ix-filter');
    var search = $('#catSearch');
    var empty = $('#emptyState');
    var countEl = $('#catCount');
    var mobileBar = $('#mobileFilters');
    var activeFilter = 'all';

    function normalize(s) {
      return (s || '').toLowerCase().replace(/ё/g, 'е').replace(/[‐‑‎]/g, '-');
    }
    function plural(n) {
      var n10 = n % 10, n100 = n % 100;
      if (n10 === 1 && n100 !== 11) return 'направление';
      if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return 'направления';
      return 'направлений';
    }
    function cardCat(card) {
      var a = card.querySelector('.ix-card-title');
      var href = a ? (a.getAttribute('href') || '') : '';
      return href.indexOf('#') !== -1 ? href.split('#')[1] : (card.getAttribute('data-cat') || '');
    }
    function syncMobile() {
      if (!mobileBar) return;
      $all('.ix-mfilter', mobileBar).forEach(function (b) {
        var on = b.getAttribute('data-filter') === activeFilter;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function syncUrl() {
      var p = new URLSearchParams(window.location.search);
      if (activeFilter === 'all') p.delete('cat'); else p.set('cat', activeFilter);
      if (search && search.value.trim()) p.set('q', search.value.trim()); else p.delete('q');
      var qs = p.toString();
      var next = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
      try { window.history.replaceState(null, '', next); } catch (e) {}
    }
    function apply(skipUrl) {
      var q = normalize(search ? search.value.trim() : '');
      var visible = 0;
      cards.forEach(function (card) {
        var cat = cardCat(card);
        var hay = normalize((card.getAttribute('data-search') || '') + ' ' + card.textContent);
        var ok = (activeFilter === 'all' || cat === activeFilter) && (!q || hay.indexOf(q) !== -1);
        card.hidden = !ok;
        if (ok) visible++;
      });
      if (empty) empty.hidden = visible > 0;
      if (countEl) countEl.textContent = visible + ' ' + plural(visible);
      syncMobile();
      if (!skipUrl) syncUrl();
    }
    function selectFilter(name) {
      var found = filters.filter(function (b) { return b.getAttribute('data-filter') === name; })[0];
      if (!found) return;
      activeFilter = name;
      filters.forEach(function (b) { b.classList.toggle('on', b === found); });
      apply();
      track('catalog_filter', { filter: activeFilter });
    }

    if (mobileBar && filters.length) {
      filters.forEach(function (src) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ix-mfilter';
        b.setAttribute('data-filter', src.getAttribute('data-filter') || 'all');
        b.setAttribute('aria-pressed', 'false');
        b.textContent = src.textContent;
        b.addEventListener('click', function () {
          var name = b.getAttribute('data-filter');
          var target = filters.filter(function (x) { return x.getAttribute('data-filter') === name; })[0];
          if (target) target.click();
          else selectFilter(name);
        });
        mobileBar.appendChild(b);
      });
    }

    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeFilter = btn.getAttribute('data-filter') || 'all';
        filters.forEach(function (b) { b.classList.toggle('on', b === btn); });
        apply();
        track('catalog_filter', { filter: activeFilter });
      });
    });

    if (search) {
      search.addEventListener('input', function () { apply(); });
      search.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { search.value = ''; apply(); }
      });
    }

    $all('.ix-cat-chips button').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var q = chip.getAttribute('data-q') || '';
        var name = chip.getAttribute('data-filter') || 'all';
        if (search) search.value = q;
        selectFilter(name);
        if (search) search.focus();
        track('catalog_quick_search', { query: q, filter: name });
      });
    });

    var params = new URLSearchParams(window.location.search);
    var initial = params.get('cat') || 'all';
    var found = filters.filter(function (b) { return b.getAttribute('data-filter') === initial; })[0];
    if (found) {
      activeFilter = initial;
      filters.forEach(function (b) { b.classList.toggle('on', b === found); });
    }
    var initialQ = params.get('q');
    if (initialQ && search) search.value = initialQ;
    apply(true);
  }

  /* ---------- catalog v3: collapsible directory ---------- */
  var catalogList = $('#catalogList');
  if (catalogList) {
    var catItems = $all('.catx-item', catalogList);
    var catGroups = $all('.catx-group', catalogList);
    var catSearch = $('#catSearch');
    var catCount = $('#catCount');
    var catEmpty = $('#emptyState');
    var catAll = $('#catxAll');
    var catSuggest = $('#catSuggest');
    var catSearchClear = $('#catSearchClear');
    var catSearchSide = document.querySelector('.catx-search-side');
    var catActiveSug = -1;

    var CAT_ALIASES = {"clothing":["Женская одежда","Мужская одежда","Детская одежда","Спортивная одежда","Верхняя одежда","Обувь","Нижнее бельё и носки","Домашняя одежда","Трикотаж","Джинсовая одежда","Куртки и пуховики","Головные уборы","Аксессуары","платье","куртка","джинсы","футболка","носки","белье","пуховик","clothing","服装"],"textile":["Постельное бельё","Полотенца","Пледы и одеяла","Подушки","Матрасы","Шторы и тюль","Скатерти и салфетки","Кухонный текстиль","Ткани и материалы","Ковры","Покрывала","Фурнитура для текстиля","простыня","наволочка","одеяло","подушка","матрас","скатерть","полотенце","плед","шторы","тюль","ткань","лен","хлопок","бамбук","textile","纺织品","家纺"],"home":["Посуда","Кухонные принадлежности","Хранение и органайзеры","Уборка и бытовая химия","Декор и текстиль для дома","Товары для ванной","Стеллажи и полки","Зеркала","Мусорные баки и вёдра","Товары для стирки","Ароматы для дома","Садовые товары","посуда","кастрюля","сковорода","чайник","контейнер","органайзер","декор","свеча","ваза","home","家居","家居用品"],"electronics":["Бытовая техника","Мелкая техника","Аудио и наушники","Освещение и лампы","Умные устройства","Аксессуары и зарядки","Кабели и адаптеры","Компьютерная периферия","Телевизоры и мониторы","Смарт-часы и трекеры","Источники питания","Электроника для кухни","телефон","ноутбук","телевизор","наушники","колонка","зарядка","гаджет","умные часы","electronics","电子产品","数码"],"furniture":["Корпусная мебель","Мягкая мебель","Офисная мебель","Мебель для кухни","Садовая мебель","Столы и стулья","Комплектующие","Мебельная фурнитура","Дверная фурнитура","Стеллажи и шкафы","Зеркала и стекло","диван","кровать","стол","стул","шкаф","полка","матрас","мебель","furniture","家具"],"sport":["Тренажёры","Фитнес-аксессуары","Туризм и кемпинг","Реабилитация","Спортивные аксессуары","Велосипеды и самокаты","Йога и пилатес","Единоборства","Зимний спорт","Плавание","Туристическая посуда","гантель","тренажер","коврик для йоги","палатка","велосипед","самокат","фитнес","sport","运动","健身"],"tools":["Электроинструмент","Ручной инструмент","Оснастка и расходники","Станки и оборудование","Сварочное оборудование","Измерительный инструмент","Садовая техника","Компрессоры и насосы","Генераторы","Клининговое оборудование","Крепёж","дрель","шуруповерт","болгарка","пила","лобзик","отвертка","ключ","сварочный аппарат","компрессор","насос","станок","tools","工具","电动工具"],"medical":["Медтехника для дома","Реабилитация","Уход и гигиена","Расходные материалы","Диагностика","Ортопедия","Медмебель","Лабораторное оборудование","Перевязочные материалы","Дезинфекция","термометр","тонометр","ингалятор","медицинская маска","халат","костыли","инвалидная коляска","бинт","шприц","medical","医疗","医疗器械"],"packaging":["Картонная тара","Гибкая упаковка","Стрейч и скотч","Одноразовая посуда","Брендированная упаковка","Пакеты и сумки","Пузырчатая плёнка","Этикетки и стикеры","Лотки и контейнеры","Упаковочные машины","коробка","картонная коробка","пакет","пленка","стрейч","скотч","мешок","бутылка","крышка","этикетка","контейнер","packaging","包装","纸箱"],"auto":["Аксессуары","Тюнинг","Расходники","Электроника для авто","Инструмент для СТО","Автохимия","Шины и диски","Запчасти","Мотоэкипировка","Зарядные станции для EV","автоаксессуары","коврики","чехлы","держатель","тюнинг","масло","фильтр","шины","диски","запчасти","auto","汽车用品","汽配"],"kids":["Коляски и автокресла","Детская мебель","Питание и бутылочки","Игрушки и конструкторы","Подгузники и гигиена","Товары для беременных","Развивающие наборы","Школьные товары","Детский текстиль","Радионяни и мониторы","игрушки","конструктор","коляска","автокресло","подгузники","бутылочка","детская одежда","школьные товары","toys","玩具","母婴"],"pets":["Корма и лакомства","Аксессуары для собак","Аксессуары для кошек","Лежаки и домики","Переноски","Игрушки для животных","Уход и груминг","Наполнители","Вольеры и клетки","Миски и поилки","корм","поводок","ошейник","лежанка","когтеточка","наполнитель","миска","pets","宠物用品"],"beauty":["Уход за лицом","Уход за телом","Декоративная косметика","Средства для волос","Маникюр и педикюр","Парфюмерия","Косметические инструменты","Упаковка для косметики","Средства гигиены","Маски и патчи","крем","шампунь","косметика","макияж","маникюр","парфюм","beauty","美妆","化妆品"],"ppe":["Спецодежда","Защита головы","Защита глаз и лица","Защита рук","Защита ног","Дыхательная защита","Защита слуха","Средства от падения","Сигнальные жилеты","Аптечки","спецодежда","перчатки","каска","респиратор","защитные очки","жилет","аптечка","ppe","劳保","安全防护"],"office":["Бумага и блокноты","Ручки и карандаши","Папки и архивы","Офисные принадлежности","Шредеры и ламинаторы","Доски и флипчарты","Органайзеры для стола","Штемпели и печати","Канцелярские наборы","Бумага для печати","бумага","ручка","папка","степлер","канцелярия","принтер","ламинатор","office","办公用品","文具"],"building":["Плитка и керамогранит","Напольные покрытия","Ламинат и паркет","Обои","Краски и лаки","Сантехника","Электрика и кабель","Крепёж и метизы","Двери и окна","Гидроизоляция","плитка","ламинат","обои","краска","цемент","гипсокартон","профиль","двери","окна","building","建材","装修"],"industrial":["Станки","Насосы","Пищевое оборудование","Упаковочное оборудование","Компрессоры","Автоматика","станок","насос","компрессор","конвейер","пищевое оборудование","упаковочное оборудование","industrial","工业设备","机械"],"electrical":["Кабель","Автоматы","Розетки и выключатели","Освещение","Низковольтная автоматика","кабель","провод","автомат","розетка","выключатель","лампа","светильник","electrical","电气","电线"],"plumbing":["Смесители","Трубы","Фитинги","Водонагреватели","Радиаторы","Комплекты","смеситель","труба","фитинг","радиатор","бойлер","унитаз","раковина","plumbing","水暖","卫浴"],"garden":["Садовый инструмент","Кашпо","Уличная мебель","Освещение","Декор","лопата","грабли","горшок","кашпо","газон","мангал","качели","garden","园艺","户外"],"chemistry":["Бытовая химия","Чистящие средства","Автохимия","Хозтовары","Расходники","моющее средство","чистящее средство","порошок","гель","автохимия","тряпки","chemistry","化工","清洁用品"],"horeca":["Кухонное оборудование","Посуда","Барный инвентарь","Торговое оборудование","Мебель для зала","посуда","кофемашина","холодильник","витрина","бар","кухонное оборудование","horeca","餐饮设备"],"promo":["Сумки","Кружки","Канцелярия","Электроника","Текстиль","сувенир","кружка","ручка","футболка","подарок","брендирование","promo","礼品","定制"],"bags":["Сумки","Рюкзаки","Чемоданы","Кошельки","Ремни","сумка","рюкзак","чемодан","кошелек","ремень","bags","箱包"],"shoes":["Кроссовки","Ботинки","Сандалии","Домашняя обувь","Аксессуары","кроссовки","ботинки","сандалии","тапочки","сапоги","shoes","鞋"],"jewelry":["Серебро","Бижутерия","Часы","Аксессуары","серебро","золото","кольцо","сережки","цепочка","часы","бижутерия","jewelry","珠宝","首饰"],"climate":["Кондиционеры","Вентиляция","Обогреватели","Комплектующие","кондиционер","сплит-система","вентиляция","обогреватель","вентилятор","тепловая пушка","climate","空调","通风"],"power":["Генераторы","ИБП","Солнечные панели","Аккумуляторы","генератор","ибп","солнечная панель","аккумулятор","инвертор","power","电源","储能"],"security":["Камеры","Домофоны","Сигнализация","СКУД","камера","видеонаблюдение","домофон","сигнализация","скуд","замок","security","安防","监控"],"measure":["Мультиметры","Датчики","Весы","Калибровка","мультиметр","весы","датчик","линейка","штангенциркуль","калибр","measure","测量仪器"]};
    var CAT_EXTRA = {
      beauty: ['бритва','бритвы','бритвенный станок','станок для бритья','триммер','эпилятор','зубная щетка','зубная паста','мыло','гель для душа','дезодорант','прокладки','ватные диски','фен','плойка','расческа','лак для ногтей','тушь','помада','тональный крем'],
      medical: ['глюкометр','грелка','бандаж','корсет','медицинские перчатки','маска медицинская'],
      kids: ['памперсы','детская смесь','соска','пенал','школьный рюкзак','развивающий набор'],
      pets: ['корм для кошек','корм для собак','наполнитель','переноска','когтеточка'],
      home: ['швабра','веник','мусорное ведро','сушилка для белья','вешалка','коврик для ванной','органайзер для кухни','кухонные принадлежности'],
      textile: ['простыни','наволочки','одеяла','подушки','пледы','тюль','покрывало','кухонные полотенца'],
      electronics: ['фотоаппарат','фотокамера','видеокамера','объектив','штатив','камера','холодильник','стиральная машина','микроволновка','блендер','смартфон','iphone','айфон','утюг','мультиварка','кофемашина','телевизор','монитор','принтер','роутер','павербанк','наушники','умная колонка'],
      tools: ['пылесос','пылесос для дома','перфоратор','шуруповерт','гайковерт','набор инструментов','сверла','отрезной диск','уровень','рулетка'],
      auto: ['автохимия','моторное масло','автомобильный аккумулятор','автошины','автодиски','видеорегистратор','держатель для телефона','коврики в салон','чехлы для сидений'],
      ppe: ['спецобувь','защитные очки','респиратор','сигнальный жилет','беруши','страховочная привязь'],
      office: ['бумага а4','блокнот','ежедневник','скрепки','степлер','папка','маркер','канцелярский набор'],
      packaging: ['картонная коробка','гофрокороб','стрейч пленка','скотч','пузырчатая пленка','этикетка','лоток','бумажный пакет','полиэтиленовый пакет'],
      building: ['гипсокартон','цемент','плитка','обои','ламинат','двери','окна','саморезы','дюбели','краска для стен','плинтус','потолочный плинтус','натяжной потолок','сайдинг','профнастил','фанера','брус','утеплитель'],
      plumbing: ['смеситель','унитаз','раковина','труба','фитинг','радиатор отопления','водонагреватель','душевая кабина'],
      electrical: ['кабель','провод','розетка','автомат','удлинитель','люстра','светильник','лампа'],
      climate: ['кондиционер','обогреватель','вентилятор','тепловая пушка','очиститель воздуха','увлажнитель'],
      power: ['генератор','ибп','аккумулятор','солнечная панель','зарядная станция'],
      security: ['видеокамера','камера наблюдения','домофон','сигнализация','сейф','замок'],
      measure: ['мультиметр','датчик','весы','штангенциркуль','тепловизор'],
      furniture: ['диван','кровать','шкаф','комод','стеллаж','обеденный стол','офисное кресло'],
      horeca: ['витрина','барный инвентарь','мебель для кафе','одноразовая посуда'],
      promo: ['кружка с логотипом','ручка с логотипом','футболка с логотипом','сувенир','брендированная продукция'],
      sport: ['беговая дорожка','велотренажер','штанга','гантели','мяч','спальник','палатка'],
      shoes: ['кроссовки','ботинки','сандалии','тапочки','сапоги','детская обувь'],
      clothing: ['платье','куртка','джинсы','футболка','худи','свитер','брюки','нижнее белье','школьная форма'],
      bags: ['рюкзак','чемодан','кошелек','ремень','сумка'],
      jewelry: ['кольцо','серьги','цепочка','браслет','часы','бижутерия'],
      garden: ['лопата','грабли','кашпо','горшок для цветов','мангал','садовый шланг'],
      chemistry: ['стиральный порошок','чистящее средство','средство для мытья посуды','хозяйственные товары'],
      industrial: ['конвейер','пищевое оборудование','упаковочное оборудование','насос высокого давления']
    };
    Object.keys(CAT_EXTRA).forEach(function (k) {
      if (!CAT_ALIASES[k]) CAT_ALIASES[k] = [];
      CAT_ALIASES[k] = CAT_ALIASES[k].concat(CAT_EXTRA[k]);
    });
    var CAT_STOP = { 'и':1,'в':1,'во':1,'на':1,'по':1,'с':1,'со':1,'для':1,'из':1,'от':1,'до':1,'под':1,'или':1,'а':1,'купить':1,'куплю':1,'цена':1,'цены':1,'заказать':1,'заказ':1,'оптом':1,'опт':1,'товар':1,'товары':1,'нужен':1,'нужна':1,'нужно':1,'поставка':1,'доставка':1,'китай':1,'китая':1,'россия':1,'россии':1,'производство':1,'фабрика':1,'поиск':1,'найти':1,'the':1,'and':1,'for':1,'from':1,'with':1,'buy':1 };

    function catNorm(s) {
      return (s || '').toLowerCase().replace(/ё/g, 'е').replace(/[‐‑‎]/g, '-');
    }
    function catPlural(n) {
      var n10 = n % 10, n100 = n % 100;
      if (n10 === 1 && n100 !== 11) return 'направление';
      if (n10 >= 2 && n10 <= 4 && !(n100 >= 12 && n100 <= 14)) return 'направления';
      return 'направлений';
    }
    function catTokens(q) {
      return catNorm(q)
        .replace(/[^a-zа-яё0-9\u4e00-\u9fff]+/g, ' ')
        .split(' ')
        .filter(function (t) { return t && (t.length > 1 || /[\u4e00-\u9fff]/.test(t)) && !CAT_STOP[t]; });
    }
    function catItemTitle(item) {
      var b = item.querySelector('.catx-name b');
      return b ? b.textContent.trim() : '';
    }
    function catItemMeta(item) {
      var meta = item.querySelector('.catx-meta');
      var small = item.querySelector('.catx-name small');
      return [meta ? meta.textContent.trim() : '', small ? small.textContent.trim() : ''].filter(Boolean).join(' · ');
    }
    function catHay(item) {
      var title = catItemTitle(item);
      var extra = CAT_ALIASES[item.getAttribute('data-cat')] || [];
      var panel = item.querySelector('.catx-panel');
      return catNorm([
        title,
        item.getAttribute('data-search') || '',
        extra.join(' '),
        panel ? panel.textContent : ''
      ].join(' '));
    }
    function catHit(hay, t) {
      if (hay.indexOf(t) !== -1) return 1;
      if (t.length >= 5) {
        var stem = t.slice(0, t.length - 2);
        if (stem.length >= 4 && hay.indexOf(stem) !== -1) return 0.5;
      }
      return 0;
    }
    function catScore(item, q) {
      var tokens = catTokens(q);
      if (!tokens.length) return 0;
      var title = catNorm(catItemTitle(item));
      var hay = catHay(item);
      var score = 0, matched = 0;
      tokens.forEach(function (t) {
        var inTitle = catHit(title, t);
        if (inTitle) { score += 6 * inTitle; matched++; return; }
        var inHay = catHit(hay, t);
        if (inHay) { score += 2 * inHay; matched++; }
      });
      return matched ? score : 0;
    }
    function catEsc(s) {
      return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function catSetOpen(item, open) {
      item.classList.toggle('open', open);
      var btn = item.querySelector('.catx-toggle');
      var panel = item.querySelector('.catx-panel');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (panel) panel.hidden = !open;
    }
    function catUpdateAll() {
      if (!catAll) return;
      var allOpen = catItems.length > 0 && catItems.every(function (i) { return i.classList.contains('open'); });
      catAll.textContent = allOpen ? 'Свернуть все' : 'Развернуть все';
      catAll.classList.toggle('is-open', allOpen);
    }
    function catSyncUrl() {
      var p = new URLSearchParams(window.location.search);
      var opened = catItems.filter(function (i) { return i.classList.contains('open'); });
      if (opened.length === 1) p.set('cat', opened[0].getAttribute('data-cat')); else p.delete('cat');
      var q = catSearch ? catSearch.value.trim() : '';
      if (q) p.set('q', q); else p.delete('q');
      var qs = p.toString();
      try { window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '')); } catch (e) {}
    }
    function catQuoteUrl(source, q) {
      var url = 'https://hyjj.shop/quote?source=' + source;
      if (q) url += '&product=' + encodeURIComponent(q);
      return url;
    }
    var catCustom = null;
    function catEnsureCustom() {
      if (catCustom || !catalogList) return catCustom;
      catCustom = document.createElement('div');
      catCustom.className = 'catx-custom';
      catCustom.id = 'catxCustom';
      catCustom.hidden = true;
      catCustom.innerHTML = '<div class="catx-custom-body"><div class="catx-custom-kicker">Подбор фабрики</div><h3 class="catx-custom-title"></h3><p class="catx-custom-text">В каталоге ниже — 30 направлений и примеры групп, а не весь ассортимент. Позиции может не быть в списке — берём её в работу: подберём фабрику, запросим образец, посчитаем цену, MOQ и срок.</p></div><div class="catx-custom-actions"><a class="catx-custom-cta" href="#">Обсудить запрос →</a><button class="catx-custom-reset" type="button" data-sug-all>Показать без фильтра</button></div>';
      catalogList.insertBefore(catCustom, catalogList.firstChild);
      return catCustom;
    }
    function catApply(skipUrl) {
      var q = catSearch ? catSearch.value.trim() : '';
      var matched = 0;
      catItems.forEach(function (item) {
        var ok = !q || catScore(item, q) > 0;
        if (ok) matched++;
        item.hidden = false;
      });
      var hasMatch = !q || matched > 0;
      if (q && !hasMatch) {
        catItems.forEach(function (item) { item.hidden = false; });
        catGroups.forEach(function (group) { group.hidden = false; });
      } else {
        catItems.forEach(function (item) { item.hidden = q && catScore(item, q) <= 0; });
        catGroups.forEach(function (group) {
          var shown = group.querySelectorAll('.catx-item:not([hidden])').length;
          group.hidden = shown === 0;
        });
      }
      if (catCount) {
        catCount.textContent = !q ? catItems.length + ' ' + catPlural(catItems.length)
          : (hasMatch ? matched + ' из ' + catItems.length : 'Под запрос · ' + catItems.length + ' ' + catPlural(catItems.length));
      }
      if (catEmpty) catEmpty.hidden = true;
      if (catSearchClear) catSearchClear.hidden = !q;
      var custom = catEnsureCustom();
      if (custom) {
        if (q && !hasMatch) {
          var titleEl = custom.querySelector('.catx-custom-title');
          if (titleEl) titleEl.textContent = '«' + q + '» — в подбор';
          var cta = custom.querySelector('.catx-custom-cta');
          if (cta) cta.setAttribute('href', catQuoteUrl('website_catalog_search', q));
          custom.hidden = false;
        } else {
          custom.hidden = true;
        }
      }
      catUpdateAll();
      if (!skipUrl) catSyncUrl();
    }
    var CAT_POPULAR = ['дрель', 'постельное бельё', 'термометр', 'упаковка'];
    function catRenderSuggest() {
      if (!catSuggest || !catSearch) return;
      var q = catSearch.value.trim();
      var html = '';
      if (!q) {
        html = '<div class="catx-sug-head">Поиск по каталогу</div><div class="catx-sug-empty"><b>Ищите товар, а не только раздел</b><p>Например: «дрель», «постельное бельё», «термометр», «картонная коробка».</p></div>';
      } else {
        var ranked = catItems.map(function (item) { return { item: item, score: catScore(item, q) }; })
          .filter(function (x) { return x.score > 0; })
          .sort(function (a, b) { return b.score - a.score; })
          .slice(0, 6);
        if (ranked.length) {
          html = '<div class="catx-sug-head">Направления · ' + ranked.length + '</div>';
          ranked.forEach(function (x) {
            var title = catItemTitle(x.item);
            var meta = catItemMeta(x.item);
            html += '<button class="catx-sug-item" type="button" role="option" data-sug-cat="' + catEsc(x.item.getAttribute('data-cat')) + '"><span class="catx-sug-title">' + catEsc(title) + '</span><span class="catx-sug-meta">' + catEsc(meta) + '</span><span class="catx-sug-arrow">→</span></button>';
          });
        } else {
          html = '<div class="catx-sug-empty catx-sug-none"><b>«' + catEsc(q) + '» — возьмём в подбор</b>'
            + '<p>В каталоге 30 направлений и примеры групп, а не весь ассортимент. Позиции может не быть в списке — это нормально: подберём фабрику, запросим образец, посчитаем цену и MOQ.</p>'
            + '<a class="catx-sug-cta" href="' + catEsc(catQuoteUrl('website_catalog_search', q)) + '">Обсудить запрос →</a>'
            + '<div class="catx-sug-pop"><span>Часто ищут:</span>'
            + CAT_POPULAR.map(function (w) { return '<button class="catx-sug-chip" type="button" data-sug-q="' + catEsc(w) + '">' + catEsc(w) + '</button>'; }).join('')
            + '</div>';
        }
      }
      catSuggest.innerHTML = html;
      catActiveSug = -1;
    }
    function catShowSuggest() {
      if (!catSuggest) return;
      catRenderSuggest();
      catSuggest.hidden = false;
    }
    function catHideSuggest() {
      if (!catSuggest) return;
      catSuggest.hidden = true;
      catActiveSug = -1;
    }
    function catChoose(item) {
      if (!item) return;
      catItems.forEach(function (other) { if (other !== item) catSetOpen(other, false); });
      catSetOpen(item, true);
      catApply();
      catSyncUrl();
      if (catSearch) catSearch.focus();
      catHideSuggest();
      item.scrollIntoView({ block: 'start', behavior: 'smooth' });
      track('catalog_search_select', { query: catItemTitle(item), category: item.getAttribute('data-cat') });
    }
    function catFindByCat(cat) {
      return catItems.filter(function (i) { return i.getAttribute('data-cat') === cat; })[0];
    }
    function catSetActiveSug(delta) {
      if (!catSuggest) return;
      var items = $all('.catx-sug-item', catSuggest);
      if (!items.length) return;
      catActiveSug = (catActiveSug + delta + items.length) % items.length;
      items.forEach(function (el, i) { el.classList.toggle('is-active', i === catActiveSug); });
      items[catActiveSug].scrollIntoView({ block: 'nearest' });
    }

    catItems.forEach(function (item) {
      var tags = item.querySelector('.catx-tags');
      if (tags && !tags.querySelector('.catx-tag-more')) {
        var more = document.createElement('a');
        more.className = 'catx-tag-more';
        more.href = 'https://hyjj.shop/quote?source=website_catalog_more';
        more.textContent = '+ под запрос';
        tags.appendChild(more);
      }
    });

    catItems.forEach(function (item) {
      var btn = item.querySelector('.catx-toggle');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var open = !item.classList.contains('open');
        if (open) catItems.forEach(function (other) { if (other !== item) catSetOpen(other, false); });
        catSetOpen(item, open);
        catUpdateAll();
        catSyncUrl();
        track('catalog_category_toggle', { category: item.getAttribute('data-cat'), open: open });
      });
    });

    if (catAll) {
      catAll.addEventListener('click', function () {
        var allOpen = catItems.length > 0 && catItems.every(function (i) { return i.classList.contains('open'); });
        catItems.forEach(function (item) { catSetOpen(item, !allOpen); });
        catUpdateAll();
        catSyncUrl();
        track('catalog_toggle_all', { open: !allOpen });
      });
    }

    if (catSearch) {
      catSearch.addEventListener('focus', function () { catShowSuggest(); });
      var catTrackTimer = null;
      catSearch.addEventListener('input', function () {
        catApply(); catShowSuggest();
        if (catTrackTimer) window.clearTimeout(catTrackTimer);
        catTrackTimer = window.setTimeout(function () {
          var q = catSearch.value.trim();
          if (!q) return;
          var hits = 0;
          catItems.forEach(function (item) { if (catScore(item, q) > 0) hits++; });
          track('catalog_search', { query: q, results: hits, status: hits ? 'match' : 'request' });
        }, 1200);
      });
      catSearch.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); catSetActiveSug(1); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); catSetActiveSug(-1); return; }
        if (e.key === 'Enter') {
          if (catSuggest && !catSuggest.hidden) {
            var items = $all('.catx-sug-item', catSuggest);
            if (catActiveSug >= 0 && items[catActiveSug]) {
              e.preventDefault();
              catChoose(catFindByCat(items[catActiveSug].getAttribute('data-sug-cat')));
              return;
            }
            if (items.length === 1) {
              e.preventDefault();
              catChoose(catFindByCat(items[0].getAttribute('data-sug-cat')));
              return;
            }
          }
          var typed = catSearch.value.trim();
          if (typed && !catItems.some(function (item) { return catScore(item, typed) > 0; })) {
            e.preventDefault();
            track('catalog_search_quote', { query: typed });
            window.location.href = catQuoteUrl('website_catalog_search', typed);
          }
        }
        if (e.key === 'Escape') {
          if (catSuggest && !catSuggest.hidden) { catHideSuggest(); }
          else { catSearch.value = ''; catApply(); }
        }
      });
    }

    if (catSearchClear) {
      catSearchClear.addEventListener('click', function () {
        if (!catSearch) return;
        catSearch.value = '';
        catApply();
        catShowSuggest();
        catSearch.focus();
      });
    }

    if (catSuggest) {
      catSuggest.addEventListener('click', function (e) {
        var allBtn = e.target.closest('[data-sug-all]');
        if (allBtn) {
          if (catSearch) catSearch.value = '';
          catApply();
          catHideSuggest();
          if (catSearch) catSearch.focus();
          return;
        }
        var chip = e.target.closest('[data-sug-q]');
        if (chip) {
          if (catSearch) { catSearch.value = chip.getAttribute('data-sug-q') || ''; catSearch.focus(); }
          catApply();
          catRenderSuggest();
          return;
        }
        var row = e.target.closest('.catx-sug-item');
        if (row) catChoose(catFindByCat(row.getAttribute('data-sug-cat')));
      });
    }

    if (catalogList) {
      catalogList.addEventListener('click', function (e) {
        var resetBtn = e.target.closest('[data-sug-all]');
        if (resetBtn) {
          if (catSearch) catSearch.value = '';
          catApply();
          if (catSearch) catSearch.focus();
        }
      });
    }

    document.addEventListener('click', function (e) {
      if (catSearchSide && !catSearchSide.contains(e.target)) catHideSuggest();
    });

    function catBindChips() {
      $all('.catx-chips button').forEach(function (chip) {
        if (chip.getAttribute('data-bound')) return;
        chip.setAttribute('data-bound', '1');
        chip.addEventListener('click', function () {
          var q = chip.getAttribute('data-q') || '';
          var cat = chip.getAttribute('data-cat') || '';
          if (catSearch) catSearch.value = q;
          catItems.forEach(function (i) { catSetOpen(i, false); });
          var row = catFindByCat(cat);
          if (row) catSetOpen(row, true);
          catApply();
          catHideSuggest();
          if (row) row.scrollIntoView({ block: 'start', behavior: 'smooth' });
          track('catalog_quick_search', { query: q, category: cat });
        });
      });
    }
    catBindChips();
    (function catLoadHotQueries() {
      var box = document.querySelector('.catx-chips');
      if (!box || !window.fetch) return;
      fetch('data/hot-queries.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !data.queries || !data.queries.length) return;
          var list = data.queries.slice(0, 8).map(function (x) {
            return typeof x === 'string' ? { q: x, cat: '' } : { q: x.q || '', cat: x.cat || '' };
          }).filter(function (x) { return x.q; });
          if (!list.length) return;
          box.innerHTML = list.map(function (x) {
            return '<button type="button" data-q="' + catEsc(x.q) + '"' + (x.cat ? ' data-cat="' + catEsc(x.cat) + '"' : '') + '>' + catEsc(x.q) + '</button>';
          }).join('');
          catBindChips();
        })
        .catch(function () {});
    })();

    var reset = $('#catxReset');
    if (reset) reset.addEventListener('click', function () {
      if (catSearch) { catSearch.value = ''; catSearch.focus(); }
      catItems.forEach(function (i) { catSetOpen(i, false); });
      catApply();
      catShowSuggest();
    });

    var params = new URLSearchParams(window.location.search);
    var initialCat = params.get('cat');
    if (initialCat) {
      var initialRow = catFindByCat(initialCat);
      if (initialRow) {
        catSetOpen(initialRow, true);
        window.setTimeout(function () { initialRow.scrollIntoView({ block: 'start', behavior: 'auto' }); }, 80);
      }
    }
    var initialQ = params.get('q');
    if (initialQ && catSearch) catSearch.value = initialQ;
    catApply(true);
  }

  /* ---------- brief form: native lead submit ---------- */
  var form = $('#briefForm');
  if (form) {
    var FORM_URL = 'https://hyjj.shop/quote';
    var API_URL = 'https://hyjj.shop/api/lead';
    var NATIVE_LEAD_FORM = true;
    var SOURCE_RE = /^[a-z0-9_]{1,50}$/;
    var source = 'website_home_form';
    var qs = new URLSearchParams(window.location.search);
    var qsSource = (qs.get('source') || '').trim();
    if (qsSource && SOURCE_RE.test(qsSource)) source = qsSource;

    var fName = $('#briefName');
    var fPhone = $('#briefPhone');
    var fProduct = $('#briefProduct');
    var fQty = $('#briefQty');
    var fBudget = $('#briefBudget');
    var fDeadline = $('#briefDeadline');
    var fTelegram = $('#briefTelegram');
    var fWhatsapp = $('#briefWhatsapp');
    var fEmail = $('#briefEmail');
    var fCompany = $('#briefCompany');
    var fAddress = $('#briefAddress');
    var fRequirement = $('#briefRequirement');
    var fHp = $('#briefHp');
    var body = $('#briefBody');
    var success = $('#briefSuccess');
    var againBtn = $('#briefAgain');
    var submitBtn = $('#briefSubmit');
    var errorBox = $('#briefFormError');
    var fallback = $('#briefFallback');
    var fallbackLink = fallback ? fallback.querySelector('a') : null;

    ['product', 'qty', 'budget', 'deadline'].forEach(function (key) {
      var el = { product: fProduct, qty: fQty, budget: fBudget, deadline: fDeadline }[key];
      var v = qs.get(key);
      if (el && v) el.value = v.slice(0, 240);
    });

    function val(el) {
      return el && el.value ? el.value.trim() : '';
    }

    function fieldOf(el) {
      return el ? el.closest('.ix-field') : null;
    }

    function setErr(el, errEl, msg) {
      var field = fieldOf(el);
      if (field) field.classList.add('invalid');
      if (el) el.setAttribute('aria-invalid', 'true');
      if (errEl) errEl.textContent = msg;
    }

    function clearErr(el, errEl) {
      var field = fieldOf(el);
      if (field) field.classList.remove('invalid');
      if (el) el.removeAttribute('aria-invalid');
      if (errEl) errEl.textContent = '';
    }

    function clearAllErrors() {
      [[fName, '#briefNameErr'], [fPhone, '#briefPhoneErr'],
        [fRequirement, '#briefRequirementErr']].forEach(function (pair) {
        clearErr(pair[0], pair[0] ? $(pair[1]) : null);
      });
      if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
      if (fallback) fallback.hidden = true;
    }

    function validate() {
      var first = null;
      function required(el, errEl, msg) {
        if (!val(el)) {
          setErr(el, errEl, msg);
          if (!first) first = el;
          return false;
        }
        clearErr(el, errEl);
        return true;
      }

      var okName = required(fName, $('#briefNameErr'), 'Укажите имя');
      var phone = val(fPhone).replace(/\s/g, '');
      var okPhone = /^\+?[0-9\s\-]{7,20}$/.test(phone);
      if (!okPhone) {
        setErr(fPhone, $('#briefPhoneErr'), 'Укажите корректный телефон');
        if (!first) first = fPhone;
      } else {
        clearErr(fPhone, $('#briefPhoneErr'));
      }
      var okRequirement = required(fRequirement, $('#briefRequirementErr'), 'Опишите вашу потребность');

      if (first) first.focus();
      return okName && okPhone && okRequirement;
    }

    function payload() {
      return {
        name: val(fName),
        phone: val(fPhone),
        whatsapp: val(fWhatsapp),
        telegram: val(fTelegram),
        email: val(fEmail),
        company: val(fCompany),
        address: val(fAddress),
        product: val(fProduct),
        qty: val(fQty),
        budget: val(fBudget),
        deadline: val(fDeadline),
        requirement: val(fRequirement),
        source: source,
        formKey: 'website'
      };
    }

    function updateFallbackLink() {
      if (!fallbackLink) return;
      var p = new URLSearchParams();
      [['product', val(fProduct)], ['qty', val(fQty)],
        ['budget', val(fBudget)], ['deadline', val(fDeadline)]].forEach(function (pair) {
        if (pair[1]) p.set(pair[0], pair[1]);
      });
      p.set('source', source);
      fallbackLink.href = FORM_URL + '?' + p.toString();
    }

    function setBusy(busy) {
      form.setAttribute('aria-busy', busy ? 'true' : 'false');
      if (submitBtn) {
        submitBtn.disabled = busy;
        submitBtn.textContent = busy ? 'Отправка...' : 'Отправить заявку ↗';
      }
    }

    function showError(msg) {
      if (errorBox) {
        errorBox.textContent = msg || 'Не удалось отправить заявку. Попробуйте ещё раз.';
        errorBox.hidden = false;
      }
      updateFallbackLink();
      if (fallback) fallback.hidden = false;
    }

    function showSuccess(withTrack) {
      if (success) {
        success.hidden = false;
        success.focus();
      }
      if (body) body.hidden = true;
      if (errorBox) errorBox.hidden = true;
      if (fallback) fallback.hidden = true;
      if (withTrack) {
        track('generate_lead', {
          channel: 'form',
          form_key: 'website',
          source: source,
          product: val(fProduct)
        });
      }
    }

    function openExternal() {
      updateFallbackLink();
      if (fallbackLink) window.open(fallbackLink.href, '_blank', 'noopener');
    }

    if (againBtn) {
      againBtn.addEventListener('click', function () {
        form.reset();
        clearAllErrors();
        if (success) success.hidden = true;
        if (body) body.hidden = false;
        setBusy(false);
        if (fName) fName.focus();
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearAllErrors();

      if (fHp && fHp.value.trim()) {
        showSuccess(false);
        return;
      }

      if (!validate()) return;

      if (!NATIVE_LEAD_FORM) {
        openExternal();
        return;
      }

      track('quote_form_submit', {
        form_key: 'website',
        source: source,
        product: val(fProduct)
      });

      setBusy(true);
      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;

      fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
        credentials: 'omit',
        signal: controller ? controller.signal : undefined
      }).then(function (res) {
        if (!res.ok) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            throw new Error((data && data.message) || 'Не удалось отправить заявку. Попробуйте ещё раз.');
          });
        }
        showSuccess(true);
      }).catch(function (err) {
        var msg = err && err.name === 'AbortError'
          ? 'Превышено время ожидания. Попробуйте ещё раз или откройте форму.'
          : (err && err.message && err.message !== 'Failed to fetch'
            ? err.message
            : 'Не удалось отправить заявку. Попробуйте ещё раз или откройте форму.');
        showError(msg);
      }).finally(function () {
        if (timer) clearTimeout(timer);
        setBusy(false);
      });
    });
  }
})();
