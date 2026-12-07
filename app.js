const DB_NAME = "kredo-os";
const DB_VERSION = 2; // Keep the existing IndexedDB schema compatible with v1.0
let db;
let currentView = "home";
let currentBusinessId = null;
const $ = (s) => document.querySelector(s);
const money = (n) => new Intl.NumberFormat("ru-RU", {style:"currency",currency:"RUB",maximumFractionDigits:0}).format(Number(n)||0);
const dateText = (d) => d ? new Date(d+"T00:00:00").toLocaleDateString("ru-RU") : "Без срока";
const esc = (s="") => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;for(const s of ["businesses","transactions","tasks","documents","liveRecords"])if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:"id",autoIncrement:true});if(!d.objectStoreNames.contains("settings"))d.createObjectStore("settings",{keyPath:"key"});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function all(store){return new Promise((res,rej)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function add(store,value){return new Promise((res,rej)=>{const r=db.transaction(store,"readwrite").objectStore(store).add(value);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function put(store,value){return new Promise((res,rej)=>{const r=db.transaction(store,"readwrite").objectStore(store).put(value);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function remove(store,id){return new Promise((res,rej)=>{const r=db.transaction(store,"readwrite").objectStore(store).delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);});}

async function ensureKredoNightClubStatusV4(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoLiveNightStatusV4");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const records=await all("liveRecords");
 if(!records.some(x=>x.title==="KREDO NIGHT CLUB — подтверждённое техническое и операционное состояние")){
  const club=(await all("businesses")).find(x=>String(x.name||"").trim().toUpperCase()==="KREDO NIGHT CLUB");
  await add("liveRecords",{type:"note",title:"KREDO NIGHT CLUB — подтверждённое техническое и операционное состояние",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",businessId:club?.id??null,body:"Пользователь подтвердил состояние клуба: звук и свет исправны; бар пополнен; VIP-зона подготовлена. Точное содержимое и количество складских позиций, поставщики и стоимость конкретных закупок в найденной истории не перечислены. Это уточняет прежнюю заметку об отсутствии подтверждённых складских деталей: факт пополнения бара подтверждён, но номенклатура и суммы закупок остаются не восстановленными. Для KREDO NIGHT CLUB подтверждена 1 VIP-зона. VIP NIGHT №003: 50 гостей; дополнительный заказ 600 ₽ на гостя; VIP-выручка 30 000 ₽. Не путать с четырьмя VIP-зонами KREDO STRIP.",recordStatus:"Техническая готовность и пополнение бара подтверждены пользователем · номенклатура не восстановлена",confidence:"Подтверждено пользователем",restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:00:00Z")});
 }
 if(!records.some(x=>x.title==="KREDO NIGHT CLUB — историческая разбивка выручки смен 001–004")){
  const club=(await all("businesses")).find(x=>String(x.name||"").trim().toUpperCase()==="KREDO NIGHT CLUB");
  await add("liveRecords",{type:"note",title:"KREDO NIGHT CLUB — историческая разбивка выручки смен 001–004",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",businessId:club?.id??null,body:"В прежней сводке были указаны следующие значения по сменам: №001 — выручка 521 000 ₽, расчётная прибыль 14 545 ₽; №002 — выручка 275 000 ₽, расчётная прибыль 146 609 ₽; №003 — выручка 342 500 ₽, расчётная прибыль 166 449 ₽; №004 — выручка 297 000 ₽, расчётная прибыль 150 909 ₽. Суммарно: выручка 1 435 500 ₽, расчётная прибыль 478 512 ₽. По смене №003 пользователь отдельно подтвердил VIP NIGHT: 50 гостей, допзаказ 600 ₽/гость, VIP-выручка 30 000 ₽. Смена №004 BAR NIGHT отмечалась как ожидающая закрытия; в прежней сводке дата 10.12.2026 и 220 гостей, рекламные расходы 20 000 ₽. Финансовая разбивка смен 001–004 ранее выдавалась ассистентом и требует сверки с журналами смен; не создавать финансовые проводки и не считать №004 закрытой.",recordStatus:"Историческая сводка · смена №004 не закрыта · суммы требуют сверки",confidence:"Частично подтверждено пользователем; финансовая разбивка из прежней сводки",restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:00:00Z")});
 }
 await put("settings",{key:"kredoLiveNightStatusV4",value:true,restoredAt:new Date().toISOString()});
}
async function ensureKredoPropertyDetails(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoLivePropertyV3");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const records=await all("liveRecords");
 if(!records.some(x=>x.title==="KREDO STRIP — характеристики зданий и концептуальная планировка")){
  const strip=(await all("businesses")).find(x=>String(x.name||"").trim().toUpperCase()==="KREDO STRIP");
  await add("liveRecords",{type:"note",title:"KREDO STRIP — характеристики зданий и концептуальная планировка",date:"2026-12-06",businessName:"KREDO STRIP",businessId:strip?.id??null,body:"Дополнительные детали исторического поиска объектов в Вичуге. Куликовой, 4А: готовое отдельно стоящее здание 410 м², собственная территория, потолки 4,5–7 м, вода, канализация и электричество; отопление не было завершено, собственник был готов обсуждать подключение и условия аренды. В истории встречался вариант аренды 70 000 ₽/мес. и отдельно противоречивое указание покупки за 6 500 000 ₽ — оба значения требуют сверки. Старовичугская, 10: заявленная площадь 300–350 м², участок 20 соток, газ, вода, канализация, электроснабжение 380 В; ориентир покупки 2 990 000 ₽. Ни один объект не был куплен или арендован. Концептуальная планировка клуба площадью 250 м²: основной зал 95 м²; VIP 24 м²; бар 30 м²; кухня 28 м²; вход и гардероб 18 м²; санузлы 18 м²; склад 12 м²; кабинет 10 м²; технические зоны 15 м². В прежнем расчёте ремонт и инженерия оценивались в 2 000 000 ₽. Это предварительная концепция, не подтверждённая смета и не выполненный ремонт. Пользовательское ограничение: рассматривать только готовые отдельно стоящие здания; недострои и капитальную реконструкцию исключить.",recordStatus:"Исторические характеристики и концепт · сделок и ремонта нет",confidence:"Параметры из прошлых разговоров; часть характеристик ранее сообщалась ассистентом и требует проверки",restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:00:00Z")});
 }
 await put("settings",{key:"kredoLivePropertyV3",value:true,restoredAt:new Date().toISOString()});
}
async function ensureKredoAuditRecords(){
 const records=await all("liveRecords");
 const has=(title)=>records.some(x=>x.title===title);
 const businesses=await all("businesses");
 const strip=businesses.find(x=>String(x.name||"").trim().toUpperCase()==="KREDO STRIP");
 const night=businesses.find(x=>String(x.name||"").trim().toUpperCase()==="KREDO NIGHT CLUB");
 const gaming=businesses.find(x=>String(x.name||"").trim().toUpperCase()==="KREDO GAMING");
 const additions=[
  {type:"note",title:"KREDO NIGHT CLUB — аудит склада и закупок",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",businessId:night?.id??null,body:"По найденным прошлым записям стартовый бюджет барного запаса составлял 450 000 ₽. Фактические закупки и остатки не подтверждены; подтверждённые списания — 0 ₽; инвентаризация не проводилась. Склад нельзя считать фактически заполненным только на основании утверждённого бюджета. Не создавать приходные накладные и остатки без первичных данных.",recordStatus:"Закупки не подтверждены · списания 0 ₽ · инвентаризации не было",confidence:"Историческая запись прежнего контекста",restoredFromHistory:true},
  {type:"note",title:"KREDO STRIP — аудит документов и лицензий",date:"2026-12-07",businessName:"KREDO STRIP",businessId:strip?.id??null,body:"Виртуальная модель: пользователь ранее подтвердил, что все необходимые документы считаются подготовленными, подписанными, утверждёнными и помещёнными в виртуальный архив; лицензии и разрешения считаются существующими. Это статус виртуальной модели, не проверка реальных государственных реестров и не подтверждение реальной лицензии. В доступной истории нет полного перечня номеров, дат выдачи и сроков действия.",recordStatus:"Виртуально утверждено пользователем · реквизиты не восстановлены",confidence:"Пользовательское решение",restoredFromHistory:true},
  {type:"note",title:"KREDO STRIP — персонал и выплаты",date:"2026-12-07",businessName:"KREDO STRIP",businessId:strip?.id??null,body:"Подтверждённая конфигурация виртуального клуба: штат 14 человек; комбинированная система оплаты (оклад и бонусы); бонусы индивидуальные. Полный список сотрудников, должности, персональные оклады и история выплат в найденном контексте отсутствуют. Автоматическая выплата зарплаты включена в настройках модели, но конкретные выплаты не восстанавливаются без записей.",recordStatus:"Штат и схема оплаты утверждены · персональный состав не восстановлен",confidence:"Пользовательские решения",restoredFromHistory:true},
  {type:"note",title:"KREDO GAMING — аудит персонала",date:"2026-12-07",businessName:"KREDO GAMING",businessId:gaming?.id??null,body:"В прежнем обсуждении рассматривался один администратор и оплата 30 000 ₽ на руки. Окончательная схема и график выплат не подтверждены. Не создавать сотрудника и начисления зарплаты как состоявшийся факт.",recordStatus:"Незавершённое решение",confidence:"Частичная история обсуждения",restoredFromHistory:true}
 ];
 for(const item of additions)if(!has(item.title))await add("liveRecords",{...item,createdAt:Date.parse("2026-12-07T10:00:00Z")});
 const propertyTitle="KREDO STRIP — подбор готового отдельного здания";
 if(!has(propertyTitle)){
  await add("liveRecords",{type:"note",title:propertyTitle,date:"2026-12-06",businessName:"KREDO STRIP",businessId:strip?.id??null,body:"Пользователь рассматривал готовое отдельно стоящее здание: первоначальный ориентир 200–300 м², позднее 350–450 м²; покупка до 3 000 000 ₽ или аренда до 150 000 ₽/мес.; без недостроев и капитальной реконструкции. Сделка не заключена. Куликовой, 4А: в прежних ответах фигурировали 6 500 000 ₽ (410 м²) и аренда 70 000 ₽/мес. (410 м²), сведения противоречат друг другу; отопление требовало согласования. Другие кандидаты: Старовичугская, 10 — ориентир 2 990 000 ₽, 300–350 м²; Подгорная — 40 960 ₽/мес., 400 м²; Ленинградская, 33/12 — 490 м²; Ленинградская, 4А — 150 000 ₽/мес., 300 м². Цены и адреса сохранены как исторические варианты, не как заключённые сделки. Юридическая и техническая проверки не завершены.",recordStatus:"Подбор объекта · сделка не заключена · сведения требуют сверки",confidence:"Исторические варианты поиска",restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:00:00Z")});
 }
}
async function enforceKredoLiveScope(){
 const businesses=await all("businesses");
 for(const b of businesses){if(String(b.name||"").trim().toUpperCase()==="GENESIS")await remove("businesses",b.id);}
 const records=await all("liveRecords");
 for(const x of records){if(String(x.businessName||"").trim().toUpperCase()==="GENESIS"||String(x.title||"").trim().toUpperCase().startsWith("GENESIS —"))await remove("liveRecords",x.id);}
 const fresh=await all("liveRecords");
 const gaming=fresh.find(x=>x.title==="KREDO GAMING — помещение, режим и план развития");
 if(!gaming){
  const b=(await all("businesses")).find(x=>String(x.name||"").trim().toUpperCase()==="KREDO GAMING");
  await add("liveRecords",{type:"decision",title:"KREDO GAMING — помещение, режим и план развития",date:"2026-12-06",businessName:"KREDO GAMING",businessId:b?.id??null,amount:0,body:"Проектные параметры из прежних разговоров: Вичуга, Ивановская область; помещение по адресу Ленинградская, 68, площадь 86 м², ориентир аренды 25 000 ₽/мес. Помещение предварительно согласовано, договор не подписан, оплат не было. Режим работы планировался 24/7. Первый этап — 5 ПК, предусмотрено расширение до 10. В обсуждении тарифов фигурировали 170 ₽/ч и 150 ₽/ч; контекст не фиксирует окончательное распределение тарифов по времени. Юридическая форма — ИП. Это виртуальная модель: аренда, закупки и платежи фактически не совершались.",recordStatus:"Плановые параметры · договор и закупки не подтверждены",confidence:"Восстановлено из прошлых разговоров",restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:00:00Z")});
 }
}
async function restoreKredoHistory(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoLiveRestoreV1");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const projects=[
  {name:"KREDO NIGHT CLUB",type:"Ночной клуб",status:"Работает",description:"Виртуальный бизнес KREDO GROUP. Вичуга. Grand Opening состоялся 07.12.2026. Вместимость 250 гостей. Исторические финансовые сводки требуют сверки; финансовые операции автоматически не создаются."},
  {name:"KREDO STRIP",type:"Премиальный клуб",status:"Работает",description:"Отдельный виртуальный бизнес. Royal / Premium, приватное VIP-обслуживание, 4 VIP-зоны. Автоматизированная операционная модель."},
  {name:"KREDO GAMING",type:"Компьютерный клуб",status:"Подготовка",description:"Виртуальный проект. Вичуга, Ивановская область. ИП. Первый этап — 5 ПК, с планом расширения до 10. Плановый капитал 1 700 000 ₽. Помещение 86 м² на Ленинградской, 68 предварительно согласовано: 25 000 ₽/мес.; договор не подписан, оплат и закупок нет. План работы 24/7."},
 ];
 const businesses=await all("businesses");
 const linked={};
 for(const p of projects){
  let b=businesses.find(x=>String(x.name||"").trim().toLowerCase()===p.name.toLowerCase());
  if(!b){const id=await add("businesses",{...p,createdAt:Date.parse("2026-12-07T00:00:00Z"),restoredFromHistory:true});b={...p,id};businesses.push(b);}
  linked[p.name]=b.id;
 }
 const records=[
  {type:"event",title:"Восстановление реестра KREDO GROUP",date:"2026-12-07",body:"KREDO GROUP — виртуальная бизнес-симуляция. Реальные сделки, аренда и платежи не совершаются. В реестр добавлены отдельные проекты KREDO NIGHT CLUB, KREDO STRIP и KREDO GAMING. GENESIS исключён как реальный клуб. Записи восстановлены из прошлых разговоров. Финансовые значения ниже сохранены как исторические сведения и не проводятся через баланс.",recordStatus:"Восстановлено · базовая запись",confidence:"Подтверждённый контекст"},
  {type:"event",title:"Grand Opening KREDO NIGHT CLUB",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",body:"Пользователь подтвердил, что Grand Opening уже состоялся и клуб открыт. Ранее в истории указывались Вичуга и вместимость 250 гостей. Не планировать повторное открытие.",recordStatus:"Событие состоялось",confidence:"Подтверждено пользователем"},
  {type:"note",title:"Историческая финансовая сводка KREDO NIGHT CLUB — смены 001–004",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",body:"В прежней синхронизации фигурировали накопленная выручка смен 001–004: 1 435 500 ₽; расчётная прибыль: 478 512 ₽; долги: 0 ₽; стартовый капитал: 10 000 000 ₽. Эти цифры были выданы прежним ассистентом, подробная первичная сверка смен 001–003 в доступном контексте отсутствует. Сохранено только как историческая сводка, не как подтверждённая проводка.",recordStatus:"Требует сверки по первичным сменам",confidence:"Сводка прежнего ассистента"},
  {type:"event",title:"Смена №004 BAR NIGHT — незакрытая историческая запись",date:"2026-12-10",businessName:"KREDO NIGHT CLUB",body:"В прежней сводке указано: 220 гостей; выручка 297 000 ₽; себестоимость 73 150 ₽; операционные расходы 72 941 ₽; расчётная прибыль 150 909 ₽. Смена отмечалась как НЕ закрытая. Дата 10.12.2026 позже текущей даты восстановления 07.12.2026, поэтому дата/запись требуют проверки. Не считать закрытой и не добавлять в финансовые операции.",recordStatus:"Незакрытая · дата требует проверки",confidence:"Сводка прежнего ассистента"},
  {type:"budget",title:"KREDO NIGHT CLUB — стартовый бюджет и бар",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",amount:0,body:"В прошлых сводках ассистента фигурировали стартовый капитал 10 000 000 ₽, бюджет запуска 8 200 000 ₽ и резерв 1 800 000 ₽. Также упоминался стартовый бюджет бара 450 000 ₽, при этом закупки не подтверждены, списания 0 ₽, инвентаризация не проводилась. Суммы не являются подтверждёнными платежами и не добавляются в баланс.",recordStatus:"Плановые/расчётные суммы · сверить",confidence:"Сводки прежнего ассистента"},
  {type:"decision",title:"KREDO STRIP — утверждённая концепция и режим работы",date:"2026-12-06",businessName:"KREDO STRIP",body:"Отдельный виртуальный бизнес, не смешивать с KREDO NIGHT CLUB. Концепция: алкогольный клуб/бар; отдельно стоящее арендное помещение 200–300 м²; стиль Royal, оформление Premium, VIP Private; 4 VIP-зоны; предоплата 20% от минимального заказа; график ежедневно 21:00–05:00; штат 14 человек; комбинированная оплата (оклад + бонусы); индивидуальные бонусы; рекламный бюджет 90 000 ₽/месяц; режим открытия — тестовый. Документация и лицензии в виртуальной модели считаются подготовленными, подписанными и действующими по последнему решению пользователя.",recordStatus:"Утверждённые параметры виртуальной модели",confidence:"Пользовательские решения из истории"},
  {type:"decision",title:"KREDO STRIP — автоматизация управления",date:"2026-12-06",businessName:"KREDO STRIP",body:"Подтверждён автоматический режим: открытие/закрытие смен, обслуживание гостей, закупки, зарплаты, текущие расходы, маркетинг, отчёты, разрешение конфликтов и управление VIP-зонами — автоматически. Режим сбалансированный; лимит расходов 100 000 ₽; согласование директора — крупные решения.",recordStatus:"Настройки автоматизации",confidence:"Пользовательские решения из истории"},
  {type:"budget",title:"KREDO STRIP — рекламный бюджет и параметры смены №002",date:"2026-12-07",businessName:"KREDO STRIP",amount:0,body:"В исторической записи к смене №002 фигурировали рекламный расход 15 000 ₽, план 70 гостей и 4 VIP-зоны. Другая настройка проекта — общий месячный рекламный бюджет 90 000 ₽. Не суммировать эти значения и не создавать финансовые проводки.",recordStatus:"Исторический бюджет кампании · сверить дату",confidence:"Данные прежней истории"},
  {type:"note",title:"KREDO STRIP — смена №002: историческая запись",date:"2026-12-12",businessName:"KREDO STRIP",body:"В прежней сводке указано: 70 гостей; выручка 175 000 ₽ (бар 125 000 ₽, кухня 50 000 ₽); средний чек 2 500 ₽; 4/4 VIP-зоны; себестоимость 56 000 ₽; расходы 67 283 ₽; расчётный операционный результат +51 717 ₽; возвраты 0 ₽; расхождения 0 ₽. Дата 12.12.2026 позже даты восстановления 07.12.2026. Сохранено как запись из истории, требует проверки даты и статуса; не проводить повторно.",recordStatus:"Дата позже даты восстановления · сверить",confidence:"Сводка прежнего ассистента"},
  {type:"note",title:"KREDO STRIP — тестовая смена",date:"2026-12-11",businessName:"KREDO STRIP",body:"В истории указана тестовая смена: 60 гостей; бар 85 000 ₽; кухня 25 000 ₽; VIP 40 000 ₽. Дата 11.12.2026 позже даты восстановления 07.12.2026. Не считать подтверждённой проведённой операцией без сверки.",recordStatus:"Тестовая запись · дата требует проверки",confidence:"Историческая запись"},
  {type:"note",title:"KREDO STRIP — сводка 48 гостей",date:"2026-12-07",businessName:"KREDO STRIP",body:"В предыдущем ответе ассистента указаны 48 гостей, выручка 86 500 ₽, расходы 31 200 ₽ и результат +55 300 ₽. Пользовательское подтверждение первичной смены в доступном контексте не найдено. Сохранено как неподтверждённая историческая заметка, не как финансовая проводка.",recordStatus:"Требует подтверждения первоисточника",confidence:"Сводка прежнего ассистента"},
  {type:"decision",title:"KREDO GAMING — утверждённая конфигурация первого этапа",date:"2026-12-06",businessName:"KREDO GAMING",amount:1700000,body:"Виртуальный проект; первый клуб в Вичуге, Ивановская область; юридическая форма — ИП; стартовый капитал 1 700 000 ₽. Утверждены 5 одинаковых ПК: NVIDIA GeForce RTX 4060 8 ГБ, Ryzen 5 5600, B550M, 32 ГБ DDR4, NVMe 1 ТБ, БП 650 Вт 80+ Bronze, башенный кулер, Mid Tower, Windows 11 Pro. Плановый лимит 105 000 ₽/ПК, всего 525 000 ₽. Утверждены 5 мониторов 24″ Full HD IPS 180 Гц, DisplayPort, VESA: 25 000 ₽/шт., всего 125 000 ₽. Закупки не произведены, фактические расходы 0 ₽. Стартовый капитал — параметр модели, не внесённая финансовая операция.",recordStatus:"План утверждён · закупки не сделаны",confidence:"Подтверждено пользователем"},
  {type:"note",title:"KREDO GAMING — персонал и условия оплаты",date:"2026-12-06",businessName:"KREDO GAMING",body:"В прошлых обсуждениях сравнивались варианты оплаты администратора; фигурировали 1 администратор и сумма 30 000 ₽ на руки. Доступный контекст не позволяет подтвердить окончательно утверждённую схему или график выплат. Сохранено как незавершённое решение.",recordStatus:"Требует уточнения решения",confidence:"Частичная история обсуждения"},
  {type:"note",title:"KREDO STRIP — подбор готового отдельного здания",date:"2026-12-06",businessName:"KREDO STRIP",body:"Пользователь рассматривал для KREDO STRIP готовое отдельно стоящее здание: первоначальный ориентир площади 200–300 м², позднее допускалось расширение до 350–450 м². Рассматривались покупка до 3 000 000 ₽ или аренда до 150 000 ₽/мес.; только готовые объекты, без недостроев и капитальной реконструкции. Сделка не заключена. Основной кандидат — Куликовой, 4А: в предыдущих ответах встречались разные сведения: покупка 6 500 000 ₽ (410 м²) и аренда 70 000 ₽/мес. (410 м²). Отопление требовало подключения или согласования с собственником; юридическая и техническая проверки не завершены. Другие упоминавшиеся кандидаты: Старовичугская, 10 — ориентир покупки 2 990 000 ₽, площадь 300–350 м², статус отдельного здания не подтверждён; Подгорная — аренда 40 960 ₽/мес., 400 м²; Ленинградская, 33/12 — 490 м², цена неясна; Ленинградская, 4А — аренда 150 000 ₽/мес., 300 м², отдельный статус не подтверждён. Все адреса и цены сохранены как исторические варианты поиска, не как собственность или заключённая аренда. Противоречивые цены по Куликовой, 4А требуют сверки; ни один объект не считать приобретённым или арендованным.",recordStatus:"Подбор объекта · сделка не заключена · сведения требуют сверки",confidence:"Пользовательские критерии и прежние варианты поиска"},
  {type:"note",title:"Здания, помещения и ремонты — неполнота восстановленной истории",date:"2026-12-07",body:"В доступном восстановленном контексте пока нет достаточных первичных сведений, чтобы достоверно перенести полный реестр зданий, адресов, площадей, прав владения/аренды, ремонтов, смет, материалов и этапов строительства. Для KREDO GAMING ранее упоминалось помещение, но конкретные параметры в найденном контексте исходили из ответа ассистента и не считаются подтверждёнными. Не создавать объекты недвижимости и расходы на ремонт без первичных записей.",recordStatus:"Ожидает восстановления подробностей",confidence:"Пробел в доступной истории"},
  {type:"note",title:"KREDO NIGHT CLUB — продолжение нумерации смен",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",body:"Пользователь закрепил, что журнал смен содержит №001–004, следующая нумерация — №005. Grand Opening уже состоялся; не планировать повторное открытие и не обнулять историю.",recordStatus:"Правило ведения журнала",confidence:"Подтверждено пользователем"},
  {type:"note",title:"Личный транспорт — Audi Q7 4M",date:"2026-12-07",body:"Виртуальный личный автомобиль: Audi Q7 4M, 3.0 TFSI quattro, 2017 год, чёрный, пробег 134 000 км, Tiptronic. Цена покупки 3 000 000 ₽; после покупки указывался остаток 500 000 ₽; первое ТО — 110 000 ₽. Сохранено в историческом архиве, не переносить в бизнесовые операции и не проводить повторно.",recordStatus:"Личный актив · отдельный учёт",confidence:"Пользовательские сведения из истории"}
 ];
 const existing=await all("liveRecords");
 for(const r of records){
  if(existing.some(x=>x.title===r.title&&x.businessName===r.businessName))continue;
  await add("liveRecords",{...r,businessId:r.businessName?linked[r.businessName]??null:null,createdAt:Date.parse("2026-12-07T10:00:00Z"),restoredFromHistory:true});
 }
 await put("settings",{key:"kredoLiveRestoreV1",value:true,restoredAt:new Date().toISOString()});
}

function setView(view){currentView=view;document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));render();}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
function sameAccountId(a,b){
 if(a==null||b==null)return a==null&&b==null;
 return String(a)===String(b);
}
function totalsFor(businessId,transactions){
 const matches=(value)=>sameAccountId(value,businessId);
 const list=transactions.filter(t=>t.kind==="transfer"?(matches(t.businessId)||matches(t.fromBusinessId)):matches(t.businessId));
 const income=list.filter(t=>t.kind==="income").reduce((s,t)=>s+Number(t.amount||0),0);
 const expense=list.filter(t=>t.kind==="expense").reduce((s,t)=>s+Number(t.amount||0),0);
 const transferIn=list.filter(t=>t.kind==="transfer"&&matches(t.businessId)).reduce((s,t)=>s+Number(t.amount||0),0);
 const transferOut=list.filter(t=>t.kind==="transfer"&&matches(t.fromBusinessId)).reduce((s,t)=>s+Number(t.amount||0),0);
 const adjustment=list.filter(t=>t.kind==="balance_adjustment").reduce((s,t)=>s+Number(t.amount||0),0);
 return {income,expense,transferIn,transferOut,adjustment,balance:income-expense+transferIn-transferOut+adjustment,count:list.length};
}
function historicalProfitFor(businessId,liveRecords){
 const rec=liveRecords.find(x=>sameAccountId(x.businessId,businessId)&&x.financeHistory);
 if(!rec)return 0;
 const h=rec.financeHistory;
 return Number(h.profit??h.interimProfit??0)||0;
}
function availableBusinessFunds(businessId,transactions,liveRecords){
 return totalsFor(businessId,transactions).balance+historicalProfitFor(businessId,liveRecords);
}
function businessOptionList(businesses,selected){return `<option value="">Без привязки к бизнесу</option>${businesses.map(b=>`<option value="${b.id}" ${String(selected??"")===String(b.id)?"selected":""}>${esc(b.name)}</option>`).join("")}`;}
function accountOptionList(businesses){return `<option value="">Свободные средства</option>${businesses.map(b=>`<option value="${b.id}">${esc(b.name)}</option>`).join("")}`;}
function accountName(id,businesses){return id==null?"Свободные средства":businesses.find(b=>b.id===id)?.name||"Неизвестный бизнес";}
const KREDO_STAFF_SCHEDULES=[
 {name:"KREDO STRIP",days:[5,6,0],daysLabel:"Пятница — воскресенье",start:"21:00",end:"05:00",staff:14,roles:[["Управляющий",1],["VIP-менеджер",1],["Администратор",1],["Хостес",1],["Официанты",2],["Бармены",2],["Охрана",2],["Техник",1],["Уборщик",1],["Артисты",2]],approved:true},
 {name:"KREDO NIGHT CLUB",days:[4,5,6,0],daysLabel:"Четверг — воскресенье",start:"20:00",end:"04:00",staff:19,roles:[["Управляющий",1],["Администраторы",2],["Бармены",3],["Официанты",4],["Охрана",4],["DJ",2],["Уборщики",2],["Техник",1]],approved:true},
 {name:"KREDO GAMING",days:[],daysLabel:"Круглосуточно — план",start:"00:00",end:"23:59",staff:1,roles:[["Администратор",1]],approved:false}
];
function kredoScheduleState(s,now=new Date()){
 if(!s.approved)return "График персонала не утверждён";
 const [sh,sm]=s.start.split(":").map(Number),[eh,em]=s.end.split(":").map(Number);
 const minute=now.getHours()*60+now.getMinutes(),start=sh*60+sm,end=eh*60+em,day=now.getDay(),yesterday=(day+6)%7;
 const active=(s.days.includes(day)&&minute>=start)||(end<start&&s.days.includes(yesterday)&&minute<end);
 if(active)return "Смена сейчас идёт";
 if(s.days.includes(day)&&minute<start)return "Сегодня смена с "+s.start;
 if(s.days.includes(day)&&minute>=start&&end>=start)return "Смена завершена";
 return "Сегодня по графику выходной";
}
function kredoBusinessStatus(b){
 const name=String(b.name||"").replace(/\\s+/g," ").trim().toUpperCase();
 const schedule=KREDO_STAFF_SCHEDULES.find(x=>name.includes("KREDO STRIP")?x.name==="KREDO STRIP":name.includes("KREDO NIGHT CLUB")?x.name==="KREDO NIGHT CLUB":false);
 if(!schedule)return b.status||"Активен";
 if(b.status==="Пауза"||b.status==="Закрыт")return b.status;
 const now=new Date(),minute=now.getHours()*60+now.getMinutes(),[sh,sm]=schedule.start.split(":").map(Number),[eh,em]=schedule.end.split(":").map(Number),start=sh*60+sm,end=eh*60+em,day=now.getDay(),yesterday=(day+6)%7;
 const running=(schedule.days.includes(day)&&minute>=start)||(end<start&&schedule.days.includes(yesterday)&&minute<end);
 if(running)return "Работает";
 if(schedule.days.includes(day)&&minute<start)return "Откроется сегодня в "+schedule.start;
 if(schedule.days.includes(day)&&minute>=start&&end>=start)return "Смена завершена";
 return "Выходной по графику";
}
function kredoScheduleMarkup(){
 const now=new Date();
 return `<div class="card" style="margin-top:14px"><div class="section-head"><div><h2>Утверждённые графики персонала</h2><small class="muted">Автоматический контроль расписания · время устройства</small></div><span class="tag">Графики</span></div><div class="grid">${KREDO_STAFF_SCHEDULES.map(s=>`<article class="live-record"><div class="section-head"><div><h3>${esc(s.name)}</h3><small class="muted">${esc(s.daysLabel)} · ${s.start}–${s.end}</small></div><span class="tag">${s.approved?"Утверждён":"План"}</span></div><p class="muted live-body"><strong>${s.staff} сотрудников.</strong> ${s.roles.map(r=>esc(r[0])+": "+r[1]).join(" · ")}</p><small class="muted">${esc(kredoScheduleState(s,now))}</small></article>`).join("")}</div></div><div class="card" style="margin-top:14px"><h2>Автоматическая работа</h2><p class="muted live-body">Автоматически рассчитывается состояние смен по утверждённому графику: сегодня рабочий день или выходной, смена ожидается, идёт или завершена. Статус пересчитывается при каждом открытии раздела. Это виртуальная симуляция: приложение не может само управлять реальными сотрудниками и не выполняет фоновые действия, когда закрыто. Зарплаты, закупки и финансовые операции без подтверждённых данных автоматически не проводятся.</p><span class="tag">Автоконтроль расписания включён</span></div>`;
}

async function ensureKredoFinanceHistoryV1(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoFinanceHistoryV1");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const businesses=await all("businesses"),records=await all("liveRecords");
 const club=businesses.find(x=>String(x.name||"").trim().toUpperCase()==="KREDO NIGHT CLUB");
 if(club&&!records.some(x=>x.title==="KREDO NIGHT CLUB — финансовая история из отдельного чата")){
  await add("liveRecords",{type:"note",title:"KREDO NIGHT CLUB — финансовая история из отдельного чата",date:"2026-12-07",businessName:"KREDO NIGHT CLUB",businessId:club.id,body:"Перенос исторических финансовых сведений из отдельного финансового чата. Стартовый капитал 10 000 000 ₽ подтверждён пользователем. В прежней сводке по сменам №001–004 указана общая выручка 1 435 500 ₽ и расчётная прибыль 478 512 ₽; подробная разбивка ниже сохранена как историческая и требует сверки с первичными записями. Смена №004 BAR NIGHT: в прежней сводке указаны дата 10.12.2026, выручка 297 000 ₽, себестоимость 73 150 ₽, расходы 72 941 ₽, расчётная прибыль 150 909 ₽; смена отмечалась как ожидающая закрытия, поэтому не считать её закрытой. Дата №004 также требует сверки. Эти значения не создают доходные или расходные операции и не прибавляются к текущему балансу. Переводы между клубом и личным бюджетом здесь не фиксируются из-за противоречивых исторических отметок.",recordStatus:"Стартовый капитал подтверждён пользователем; разбивка смен — историческая сводка, требует сверки; №004 не закрыта",confidence:"Смешанный источник: капитал подтверждён пользователем, суммы смен из прежней сводки",financeHistory:{startingCapital:10000000,revenue:1435500,profit:478512,shifts:[{number:"001",revenue:521000,profit:14545,status:"Историческая сводка; требует сверки"},{number:"002",revenue:275000,profit:146609,status:"Историческая сводка; требует сверки"},{number:"003",revenue:342500,profit:166449,status:"Историческая сводка; требует сверки"},{number:"004",revenue:297000,cost:73150,expenses:72941,profit:150909,status:"Закрыта пользователем; итог смены сохранён; дата закрытия не указана"}]},restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:30:00Z")});
 }
 const strip=businesses.find(x=>String(x.name||"").trim().toUpperCase()==="KREDO STRIP");
 if(strip&&!records.some(x=>x.title==="KREDO STRIP — подтверждённая финансовая история")){
  await add("liveRecords",{type:"note",title:"KREDO STRIP — подтверждённая финансовая история",date:"2026-12-07",businessName:"KREDO STRIP",businessId:strip.id,body:"Перенос подтверждённых пользователем сведений из отдельного финансового чата. Стартовый капитал — 10 000 000 ₽. Последняя подтверждённая смена: номер и дата в доступной истории не указаны; выручка 86 500 ₽, расходы 31 200 ₽, промежуточный финансовый результат +55 300 ₽. По кассе недостач не было. Не включены суммы 150 000 ₽ и 175 000 ₽, а также 478 512 ₽ и другие накопленные итоги: в истории они отмечены как неподтверждённые или относящиеся к другим данным. Историческая запись не создаёт повторных операций и сама по себе не устанавливает текущий остаток счёта.",recordStatus:"Подтверждено пользователем; дата и номер смены не указаны",confidence:"Подтверждено пользователем",financeHistory:{startingCapital:10000000,revenue:86500,expenses:31200,interimProfit:55300,cashStatus:"Недостач не было",shiftLabel:"Последняя подтверждённая смена; номер и дата не указаны"},restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:31:00Z")});
 }
 await put("settings",{key:"kredoFinanceHistoryV1",value:true,restoredAt:new Date().toISOString()});
}
async function ensureKredoNightClubShiftCloseV1(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoNightClubShiftCloseV1");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const records=await all("liveRecords");
 const rec=records.find(x=>x.title==="KREDO NIGHT CLUB — финансовая история из отдельного чата");
 if(rec&&rec.financeHistory&&Array.isArray(rec.financeHistory.shifts)){
  const shifts=rec.financeHistory.shifts.map(x=>{
   if(String(x.number)!=="004")return x;
   const closed={...x,status:"Закрыта пользователем; итог смены сохранён; дата закрытия не указана"};
   delete closed.date;
   return closed;
  });
  await put("liveRecords",{...rec,financeHistory:{...rec.financeHistory,shifts},recordStatus:"Смена №004 закрыта пользователем; исторические финансовые суммы сохранены без повторного проведения.",body:String(rec.body||"").replace(/Смена №004 отмечалась как ожидающая закрытия\.?/,"Смена №004 закрыта пользователем. Дата закрытия в доступной записи не указана.")});
 }
 await put("settings",{key:"kredoNightClubShiftCloseV1",value:true,checkedAt:new Date().toISOString()});
}
async function ensureKredoFinanceReconciliationV1(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoFinanceReconciliationV1");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const [businesses,transactions,records]=await Promise.all([all("businesses"),all("transactions"),all("liveRecords")]);
 const knownIds=new Set(businesses.map(x=>String(x.id)));
 const testCandidates=transactions.filter(t=>t.kind==="income"&&([1000000,1].includes(Number(t.amount)))&&(t.businessId==null||!knownIds.has(String(t.businessId))));
 const million=testCandidates.filter(t=>Number(t.amount)===1000000),ruble=testCandidates.filter(t=>Number(t.amount)===1);
 let removedCount=0,removedTotal=0,cleanupStatus="";
 if(million.length===2&&ruble.length===1&&testCandidates.length===3){
  for(const t of testCandidates){await remove("transactions",t.id);removedCount++;removedTotal+=Number(t.amount)||0;}
  cleanupStatus="Удалены три подтверждённые тестовые операции: 1 000 000 ₽, 1 000 000 ₽ и 1 ₽.";
 }else{
  cleanupStatus="Автоматическое удаление тестовых операций пропущено: найденный набор не совпал ровно с двумя доходами по 1 000 000 ₽ и одним доходом 1 ₽ среди операций без действующего бизнеса. Ничего лишнего не удалено.";
 }
 const club=businesses.find(x=>String(x.name||"").trim().toUpperCase()==="KREDO NIGHT CLUB");
 let transferStatus="KREDO NIGHT CLUB не найден; перевод 200 000 ₽ не создан.";
 if(club){
  const existingTransfer=transactions.find(t=>t.kind==="transfer"&&sameAccountId(t.fromBusinessId,club.id)&&t.businessId==null&&Number(t.amount)===200000);
  if(existingTransfer)transferStatus="Перевод 200 000 ₽ из KREDO NIGHT CLUB на личный счёт уже был в журнале; повторная проводка не создавалась.";
  else{
   await add("transactions",{kind:"transfer",title:"Перевод: KREDO NIGHT CLUB → личный счёт (снятие пользователем)",amount:200000,date:"2026-12-07",fromBusinessId:club.id,businessId:null,createdAt:Date.parse("2026-12-07T12:00:00Z")});
   transferStatus="Добавлен перевод 200 000 ₽ из KREDO NIGHT CLUB на личный счёт датой 07.12.2026.";
  }
 }
 if(!records.some(x=>x.title==="KREDO OS — сверка тестовых операций и снятия 200 000 ₽")){
  await add("liveRecords",{type:"note",title:"KREDO OS — сверка тестовых операций и снятия 200 000 ₽",date:"2026-12-07",businessName:"KREDO GROUP",body:cleanupStatus+" "+transferStatus+" Удаление тестовых пополнений не считается расходом; перевод между счетами не является доходом или расходом и не меняет общий капитал.",recordStatus:cleanupStatus+" "+transferStatus,confidence:"Подтверждено пользователем в чате",restoredFromHistory:true,createdAt:Date.parse("2026-12-07T12:00:00Z")});
 }
 await put("settings",{key:"kredoFinanceReconciliationV1",value:true,removedCount,removedTotal,transferHandled:true,checkedAt:new Date().toISOString()});
}
async function ensureKredoFinanceReconciliationV2(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoFinanceReconciliationV2");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const [businesses,transactions,records]=await Promise.all([all("businesses"),all("transactions"),all("liveRecords")]);
 const byId=new Map(businesses.map(b=>[String(b.id),b]));
 const candidates=transactions.filter(t=>{
  if(t.kind!=="income")return false;
  const amount=Number(t.amount);
  if(amount!==1000000&&amount!==1)return false;
  const id=t.businessId==null?null:String(t.businessId),owner=id===null?null:byId.get(id);
  const orphan=id!==null&&!owner;
  const testOwner=owner&&/test|тест/i.test(String(owner.name||""));
  return id===null||orphan||testOwner;
 });
 let removedTotal=0;
 for(const t of candidates){removedTotal+=Number(t.amount)||0;await remove("transactions",t.id);}
 const oldNote=records.find(x=>x.title==="KREDO OS — сверка тестовых операций и снятия 200 000 ₽");
 if(oldNote)await put("liveRecords",{...oldNote,body:"Повторная сверка: удалены тестовые доходные операции по 1 000 000 ₽ и 1 ₽, если они были без привязки, привязаны к удалённому бизнесу или тестовому бизнесу. Удалено операций: "+candidates.length+" на сумму "+money(removedTotal)+". Перевод 200 000 ₽ из KREDO NIGHT CLUB на личный счёт учитывается отдельной операцией от 07.12.2026.",recordStatus:"Повторная очистка выполнена: "+candidates.length+" операций, "+money(removedTotal)+".",confidence:"Пользователь подтвердил удаление тестовых пополнений."});
 else await add("liveRecords",{type:"note",title:"KREDO OS — повторная сверка тестовых операций",date:"2026-12-07",body:"Удалены тестовые доходные операции по 1 000 000 ₽ и 1 ₽, если они были без привязки, привязаны к удалённому бизнесу или тестовому бизнесу. Удалено операций: "+candidates.length+" на сумму "+money(removedTotal)+". Перевод 200 000 ₽ из KREDO NIGHT CLUB на личный счёт учтён отдельной операцией.",recordStatus:"Повторная очистка выполнена: "+candidates.length+" операций, "+money(removedTotal)+".",confidence:"Пользователь подтвердил удаление тестовых пополнений.",createdAt:Date.now()});
 await put("settings",{key:"kredoFinanceReconciliationV2",value:true,removedCount:candidates.length,removedTotal,checkedAt:new Date().toISOString()});
}
async function ensureKredoRemoveDuplicateClubTransferV1(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoRemoveDuplicateClubTransferV1");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const [businesses,transactions]=await Promise.all([all("businesses"),all("transactions")]);
 const club=businesses.find(x=>String(x.name||"").trim().toUpperCase()==="KREDO NIGHT CLUB");
 const duplicate=club?transactions.find(t=>t.kind==="transfer"&&sameAccountId(t.fromBusinessId,club.id)&&t.businessId==null&&Number(t.amount)===200000&&String(t.title||"")==="Перевод: KREDO NIGHT CLUB → личный счёт (снятие пользователем)"):null;
 if(duplicate)await remove("transactions",duplicate.id);
 await put("settings",{key:"kredoRemoveDuplicateClubTransferV1",value:true,removed:!!duplicate,removedAmount:duplicate?200000:0,checkedAt:new Date().toISOString()});
}
async function ensureKredoLivePersonalBalanceSyncV1(){
 const marker=await new Promise((resolve,reject)=>{const r=db.transaction("settings").objectStore("settings").get("kredoLivePersonalBalanceSyncV1");r.onsuccess=()=>resolve(r.result?.value||null);r.onerror=()=>reject(r.error);});
 if(marker)return;
 const transactions=await all("transactions");
 const current=totalsFor(null,transactions).balance;
 const target=923812;
 const delta=Math.round((target-current)*100)/100;
 if(Math.abs(delta)>=0.01){
  await add("transactions",{kind:"balance_adjustment",title:"Сверка личного баланса с KREDO LIVE",amount:delta,date:"2026-12-07",businessId:null,createdAt:Date.parse("2026-12-07T13:00:00Z"),source:"KREDO LIVE — Личный бюджет",note:"Установлен подтверждённый личный баланс KREDO LIVE: 923 812 ₽. Корректировка баланса не является доходом или расходом."});
 }
 await put("settings",{key:"kredoLivePersonalBalanceSyncV1",value:true,targetBalance:target,previousBalance:current,adjustment:delta,checkedAt:new Date().toISOString()});
}
async function ensureKredoFinanceHistoryV2(){
 const businesses=await all("businesses");
 const records=await all("liveRecords");
 const configs=[
  {name:"KREDO NIGHT CLUB",title:"KREDO NIGHT CLUB — финансовая история из отдельного чата",financeHistory:{startingCapital:10000000,revenue:1435500,profit:478512,shifts:[{number:"001",revenue:521000,profit:14545,status:"Историческая сводка; требует сверки"},{number:"002",revenue:275000,profit:146609,status:"Историческая сводка; требует сверки"},{number:"003",revenue:342500,profit:166449,status:"Историческая сводка; требует сверки"},{number:"004",revenue:297000,cost:73150,expenses:72941,profit:150909,status:"Закрыта пользователем; итог смены сохранён; дата закрытия не указана"}]},body:"Историческая сводка из отдельного финансового чата. Стартовый капитал 10 000 000 ₽ подтверждён пользователем. В прежней сводке по сменам №001–004 указана выручка 1 435 500 ₽ и расчётная прибыль 478 512 ₽; разбивка требует сверки. Смена №004 закрыта пользователем. Дата закрытия в доступной записи не указана. Эти значения не создают финансовых операций и не устанавливают текущий остаток."},
  {name:"KREDO STRIP",title:"KREDO STRIP — подтверждённая финансовая история",financeHistory:{startingCapital:10000000,revenue:86500,expenses:31200,interimProfit:55300,cashStatus:"Недостач не было",shiftLabel:"Последняя подтверждённая смена; номер и дата не указаны"},body:"Историческая сводка из отдельного финансового чата. Стартовый капитал 10 000 000 ₽. Последняя подтверждённая смена: выручка 86 500 ₽, расходы 31 200 ₽, промежуточный результат +55 300 ₽. Пользователь уточнял, что общий доход выше; точная исправленная сумма не установлена. Эти значения не создают финансовых операций и не устанавливают текущий остаток."}
 ];
 for(const cfg of configs){
  const business=businesses.find(x=>String(x.name||"").trim().toUpperCase()===cfg.name);
  if(!business)continue;
  const existing=records.find(x=>x.title===cfg.title);
  if(existing){
   if(!sameAccountId(existing.businessId,business.id)||existing.businessName!==cfg.name){
    await put("liveRecords",{...existing,businessId:business.id,businessName:cfg.name});
   }
  }else{
   await add("liveRecords",{type:"note",title:cfg.title,date:"2026-12-07",businessName:cfg.name,businessId:business.id,body:cfg.body,recordStatus:"Историческая сводка; не проведено в финансовый журнал",confidence:"Перенос из предыдущей истории; требует сверки",financeHistory:cfg.financeHistory,restoredFromHistory:true,createdAt:Date.parse("2026-12-07T10:30:00Z")});
  }
 }
 await put("settings",{key:"kredoFinanceHistoryV2",value:true,checkedAt:new Date().toISOString()});
}
function kredoFinanceHistoryMarkup(b,liveRecords){
 const rec=liveRecords.find(x=>sameAccountId(x.businessId,b.id)&&x.financeHistory);
 if(!rec)return "";
 const h=rec.financeHistory,stat=(label,value)=>'<div class="card"><div class="stat-label">'+label+'</div><div class="stat-value">'+value+'</div></div>';
 let html='<div class="card" style="margin-top:14px"><div class="section-head"><h2>Историческая финансовая сводка</h2><span class="tag">Не проведено повторно</span></div><div class="grid stats">';
 if(h.startingCapital!=null)html+=stat("Стартовый капитал",money(h.startingCapital));
 if(h.revenue!=null)html+=stat(h.shifts?"Выручка по сменам 001–004":"Выручка последней подтверждённой смены",money(h.revenue));
 if(h.expenses!=null)html+=stat("Расходы последней подтверждённой смены",money(h.expenses));
 if(h.profit!=null)html+=stat("Расчётная прибыль по сводке",money(h.profit));
 if(h.interimProfit!=null)html+=stat("Промежуточный результат",money(h.interimProfit));
 if(h.cashStatus)html+=stat("Касса",esc(h.cashStatus));
 html+='</div>';
 if(h.shifts&&h.shifts.length){
  html+='<h3 style="margin:14px 0 8px">Смены из исторической сводки</h3><div class="table-wrap"><table class="table"><thead><tr><th>Смена</th><th>Выручка</th><th>Прибыль</th><th>Статус / примечание</th></tr></thead><tbody>';
  h.shifts.forEach(x=>{const detail=[x.date?'Дата: '+x.date:'',x.cost!=null?'Себестоимость: '+money(x.cost):'',x.expenses!=null?'Расходы: '+money(x.expenses):'',x.status||''].filter(Boolean).join(' · ');html+='<tr><td>№'+esc(x.number)+'</td><td>'+money(x.revenue)+'</td><td>'+money(x.profit)+'</td><td>'+esc(detail)+'</td></tr>';});
  html+='</tbody></table></div>';
 }
 if(h.shiftLabel)html+='<p class="muted live-body">'+esc(h.shiftLabel)+'</p>';
 html+='<p class="muted live-body">'+esc(rec.recordStatus||'Исторические данные; требуют сверки')+'. Текущий баланс рассчитывается отдельно по операциям в разделе «Финансы».</p></div>';
 return html;
}


function kredoBusinessFinanceSummaryMarkup(b,t,liveRecords){
 const historical=historicalProfitFor(b.id,liveRecords),available=t.balance+historical;
 if(t.count>0||historical!==0)return '<div class="business-mini-stats"><span>Доходы <b class="positive">'+money(t.income)+'</b></span><span>Расходы <b>'+money(t.expense)+'</b></span><span>Расчётный остаток <b class="positive">'+money(available)+'</b></span></div><div class="stat-note">Остаток включает сохранённую историческую чистую прибыль.</div>';
 return '<div class="business-mini-stats"><span>Финансовые операции ещё не восстановлены</span></div>';
}
function kredoFinanceCardMarkup(b,liveRecords){
 const rec=liveRecords.find(x=>sameAccountId(x.businessId,b.id)&&x.financeHistory);
 if(!rec)return "";
 const h=rec.financeHistory;
 if(h.profit!=null)return '<div class="business-mini-stats"><span>Историческая прибыль учтена в расчётном остатке <b class="positive">'+money(h.profit)+'</b></span></div>';
 if(h.interimProfit!=null)return '<div class="business-mini-stats"><span>Исторический результат учтён в расчётном остатке <b class="positive">+'+money(h.interimProfit)+'</b></span></div>';
 return "";
}

async function render(){
 const titles={home:"Главная",businesses:"Мои бизнесы",businessDetail:"Кабинет бизнеса",finance:"Финансы",tasks:"Задачи",documents:"Документы",ai:"ИИ-центр",settings:"Настройки",kredoLive:"KREDO LIVE"};
 const [businesses,transactions,tasks,documents,liveRecords]=await Promise.all(["businesses","transactions","tasks","documents","liveRecords"].map(all));
 const income=transactions.filter(t=>t.kind==="income").reduce((s,t)=>s+Number(t.amount||0),0),expense=transactions.filter(t=>t.kind==="expense").reduce((s,t)=>s+Number(t.amount||0),0),openTasks=tasks.filter(t=>!t.done),view=$("#view");
 const freeTotals=totalsFor(null,transactions),businessTotals=businesses.map(b=>({business:b,totals:totalsFor(b.id,transactions),available:availableBusinessFunds(b.id,transactions,liveRecords)})),knownBusinessIds=new Set(businesses.map(b=>String(b.id))),orphanAccountIds=[...new Set(transactions.flatMap(t=>[t.businessId,t.fromBusinessId]).filter(id=>id!=null&&!knownBusinessIds.has(String(id))).map(String))],orphanAccounts=orphanAccountIds.map(id=>({id,totals:totalsFor(id,transactions)})),orphanTransactions=transactions.filter(t=>(t.businessId!=null&&!knownBusinessIds.has(String(t.businessId)))||(t.fromBusinessId!=null&&!knownBusinessIds.has(String(t.fromBusinessId)))),totalCapital=freeTotals.balance+businessTotals.reduce((sum,x)=>sum+x.available,0);
 $("#pageTitle").textContent=titles[currentView]||"KREDO OS";
 if(currentView==="home"){
  view.innerHTML=`<div class="notice">KREDO OS 2.4 · Данные хранятся локально в браузере на этом устройстве. Регулярно создавайте резервную копию в разделе «Настройки».</div><div class="grid stats"><div class="card"><div class="stat-label">Личный баланс</div><div class="stat-value">${money(freeTotals.balance)}</div><div class="stat-note">Деньги на личном счёте</div></div><div class="card"><div class="stat-label">Общий капитал KREDO</div><div class="stat-value">${money(totalCapital)}</div><div class="stat-note">Личный счёт + остатки бизнесов</div></div><div class="card"><div class="stat-label">Бизнесы</div><div class="stat-value">${businesses.length}</div><div class="stat-note">Добавлено в систему</div></div><div class="card"><div class="stat-label">Доходы</div><div class="stat-value positive">${money(income)}</div><div class="stat-note">Все операции</div></div><div class="card"><div class="stat-label">Расходы</div><div class="stat-value">${money(expense)}</div><div class="stat-note">Все операции</div></div><div class="card"><div class="stat-label">Активные задачи</div><div class="stat-value">${openTasks.length}</div><div class="stat-note">Ожидают выполнения</div></div></div><div class="grid two-col"><div class="card"><div class="section-head"><h2>Мои бизнесы</h2><button class="btn secondary" data-go="businesses">Все бизнесы</button></div>${businesses.length?businesses.slice(0,5).map(b=>businessRow(b)).join(""):'<div class="empty">Пока нет бизнесов. Добавьте первый.</div>'}</div><div class="card"><div class="section-head"><h2>Ближайшие задачи</h2><button class="btn secondary" data-go="tasks">Все задачи</button></div>${openTasks.slice(0,5).map(taskRow).join("")||'<div class="empty">Активных задач пока нет.</div>'}</div></div><div class="quick-actions"><button class="btn primary" id="quickBusiness">＋ Добавить бизнес</button><button class="btn secondary" id="quickTask">＋ Добавить задачу</button><button class="btn secondary" data-go="finance">Открыть финансы</button></div>`;
 }else if(currentView==="businesses"){
  view.innerHTML=`<div class="section-head"><div><h2>Все компании</h2><div class="muted" style="font-size:12px;margin-top:5px">У каждого бизнеса свой кабинет и финансовая статистика</div></div><button class="btn primary" id="addBusiness">＋ Новый бизнес</button></div><div class="grid page-grid">${businesses.map(b=>{const t=totalsFor(b.id,transactions);return `<article class="card business-card"><div class="card-top"><div class="business-icon">${esc((b.name||"Б").slice(0,1).toUpperCase())}</div><span class="tag ${kredoBusinessStatus(b)==="Работает"?"":"tag-muted"}">${esc(kredoBusinessStatus(b))}</span></div><h2 style="margin-top:14px">${esc(b.name)}</h2><div class="muted" style="font-size:11px;margin-top:4px">${esc(b.type||"Без категории")}</div><p>${esc(b.description||"Описание не добавлено.")}</p>${kredoBusinessFinanceSummaryMarkup(b,t,liveRecords)}${kredoFinanceCardMarkup(b,liveRecords)}<button class="btn secondary" data-open-business="${b.id}">Открыть кабинет</button></article>`;}).join("")||'<div class="card empty">Бизнесов пока нет. Создайте первый.</div>'}</div>`;
 }else if(currentView==="businessDetail"){
  const b=businesses.find(x=>x.id===currentBusinessId);if(!b){currentView="businesses";return render();}const t=totalsFor(b.id,transactions),historicalFunds=historicalProfitFor(b.id,liveRecords),availableFunds=t.balance+historicalFunds,related=transactions.filter(x=>sameAccountId(x.businessId,b.id)||sameAccountId(x.fromBusinessId,b.id)).sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));const historyMarkup=kredoFinanceHistoryMarkup(b,liveRecords);
  view.innerHTML=`<div class="quick-actions" style="margin-top:0;margin-bottom:14px"><button class="btn secondary" id="backBusinesses">← Все бизнесы</button></div><div class="card business-profile"><div class="section-head"><div><div class="eyebrow">BUSINESS CABINET</div><h2>${esc(b.name)}</h2><div class="muted" style="font-size:12px;margin-top:5px">${esc(b.type||"Без категории")} · Создан ${new Date(b.createdAt||Date.now()).toLocaleDateString("ru-RU")}</div></div><span class="tag">${esc(kredoBusinessStatus(b))}</span></div><p class="muted">${esc(b.description||"Описание не добавлено.")}</p><form id="businessEditForm" class="grid business-edit"><label>Название<input name="name" required maxlength="60" value="${esc(b.name)}"></label><label>Категория / тип<input name="type" maxlength="60" value="${esc(b.type||"")}"></label><label>Статус<select name="status"><option ${(!b.status||b.status==="Активен")?"selected":""}>Активен</option><option ${b.status==="Пауза"?"selected":""}>Пауза</option><option ${b.status==="Закрыт"?"selected":""}>Закрыт</option></select></label><label>Описание<textarea name="description" rows="3" maxlength="500">${esc(b.description||"")}</textarea></label><button class="btn primary">Сохранить профиль</button></form></div><div class="grid stats business-stats"><div class="card"><div class="stat-label">Выручка</div><div class="stat-value positive">${money(t.income)}</div></div><div class="card"><div class="stat-label">Расходы</div><div class="stat-value">${money(t.expense)}</div></div><div class="card"><div class="stat-label">Чистый результат</div><div class="stat-value ${t.income-t.expense>=0?"positive":"negative"}">${money(t.income-t.expense)}</div><div class="stat-note">Выручка минус расходы, без переводов</div></div><div class="card"><div class="stat-label">Расчётный остаток</div><div class="stat-value ${availableFunds>=0?"positive":"negative"}">${money(availableFunds)}</div><div class="stat-note">Доступно к переводу: ${money(Math.max(0,availableFunds))} · включая исторический финансовый результат</div></div></div>${historyMarkup}<div class="card"><h2 style="margin-bottom:12px">Финансовая история</h2><div class="table-wrap"><table class="table"><thead><tr><th>Дата</th><th>Операция</th><th>Тип</th><th>Сумма</th></tr></thead><tbody>${related.map(x=>{const incoming=x.kind==="transfer"&&sameAccountId(x.businessId,b.id);const label=x.kind==="transfer"?(incoming?"Перевод получен":"Перевод отправлен"):x.kind==="income"?"Доход":"Расход";const positive=x.kind==="income"||incoming;return `<tr><td>${dateText(x.date)}</td><td>${esc(x.title)}</td><td>${label}</td><td class="${positive?"positive":"negative"}">${positive?"+":"−"}${money(x.amount)}</td></tr>`;}).join("")||'<tr><td colspan="4" class="empty">Пока нет операций, привязанных к этому бизнесу.</td></tr>'}</tbody></table></div></div><div class="card" style="margin-top:14px"><h2 style="margin-bottom:8px">Управление деньгами</h2><p class="muted live-body">Доступная сумма включает остаток финансового журнала и сохранённую историческую чистую прибыль. Переводы и новые расходы уменьшают доступную сумму.</p><form id="businessAccountAction" class="form-row"><label>Куда перевести<select name="destinationId"><option value="">На мой личный счёт</option>${businesses.filter(x=>x.id!==b.id).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select></label><label>Сумма, ₽<input name="amount" type="number" min="0.01" step="0.01" placeholder="Сумма перевода" required></label><label>Дата<input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required></label><button class="btn primary">Перевести деньги</button></form><div class="stat-note">Историческая прибыль учитывается как начальный расчётный остаток один раз; оборот и стартовый/плановый капитал в доступные средства не включаются.</div></div><div class="quick-actions" style="margin-top:14px"><button class="btn secondary" id="businessFinance">Добавить финансовую операцию</button><button class="btn secondary danger" id="deleteBusiness">Удалить бизнес</button></div>`;
 }else if(currentView==="finance"){
  view.innerHTML=`<div class="grid stats"><div class="card"><div class="stat-label">Общий капитал KREDO</div><div class="stat-value">${money(totalCapital)}</div><div class="stat-note">Личный счёт + остатки бизнесов</div></div><div class="card"><div class="stat-label">Личный баланс</div><div class="stat-value">${money(freeTotals.balance)}</div><div class="stat-note">Средства на личном счёте</div></div><div class="card"><div class="stat-label">Свободные средства</div><div class="stat-value">${money(freeTotals.balance)}</div><div class="stat-note">Без привязки к бизнесу</div></div><div class="card"><div class="stat-label">Деньги в бизнесах</div><div class="stat-value">${money(totalCapital-freeTotals.balance)}</div><div class="stat-note">Сумма балансов бизнесов</div></div><div class="card"><div class="stat-label">Операций</div><div class="stat-value">${transactions.length}</div></div></div><div class="card" style="margin-bottom:14px"><h2 style="margin-bottom:12px">Баланс по счетам</h2><div class="balance-list"><div class="balance-line"><span>Свободные средства</span><strong>${money(freeTotals.balance)}</strong></div>${businessTotals.map(x=>`<div class="balance-line"><span>${esc(x.business.name)}</span><strong>${money(x.available)}</strong></div>`).join("")||'<div class="empty">Бизнесов пока нет</div>'}</div></div>${orphanAccounts.length ? '<div class="card" style="margin-bottom:14px"><h2>Операции удалённых бизнесов</h2><p>Остались в истории, пока не включены в балансы. Автоматически ничего не переносим.</p>' + orphanAccounts.map(x => '<div class="balance-line"><span>Удалённый бизнес #' + esc(x.id) + ' · ' + orphanTransactions.filter(t => String(t.businessId) === x.id || String(t.fromBusinessId) === x.id).length + ' операций</span><strong>' + money(x.totals.balance) + '</strong></div>').join('') + '</div>' : ''}<div class="card"><div class="section-head"><h2>Добавить операцию</h2></div><form id="transactionForm" class="form-row"><select name="kind"><option value="income">Доход</option><option value="expense">Расход</option></select><input name="title" placeholder="Название операции" required maxlength="80"><input name="amount" type="number" min="0.01" step="0.01" placeholder="Сумма ₽" required><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}"><select name="businessId">${businessOptionList(businesses)}</select><button class="btn primary">Сохранить</button></form></div><div class="card" style="margin-top:14px"><h2 style="margin-bottom:12px">Перевести между счетами</h2><form id="transferForm" class="form-row"><select name="fromAccount"><option value="">Свободные средства</option>${businesses.map(b=>`<option value="${b.id}">${esc(b.name)}</option>`).join("")}</select><select name="toAccount"><option value="">Свободные средства</option>${businesses.map(b=>`<option value="${b.id}">${esc(b.name)}</option>`).join("")}</select><input name="amount" type="number" min="0.01" step="0.01" placeholder="Сумма ₽" required><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}"><button class="btn primary">Перевести</button></form><div class="stat-note">Перевод не меняет общий капитал и не считается доходом или расходом.</div></div><div class="card" style="margin-top:14px"><h2 style="margin-bottom:12px">История операций</h2><div class="table-wrap"><table class="table"><thead><tr><th>Дата</th><th>Операция</th><th>Бизнес</th><th>Тип</th><th>Сумма</th><th></th></tr></thead><tbody>${transactions.sort((a,b)=>b.createdAt-a.createdAt).map(t=>{const owner=businesses.find(x=>sameAccountId(x.id,t.businessId));const isTransfer=t.kind==="transfer";const from=accountName(t.fromBusinessId,businesses),to=accountName(t.businessId,businesses);const isAdjustment=t.kind==="balance_adjustment";const label=isTransfer?"Перевод":isAdjustment?"Сверка баланса":t.kind==="income"?"Доход":"Расход";const positive=t.kind==="income"||isTransfer||(isAdjustment&&Number(t.amount)>=0);return `<tr><td>${dateText(t.date)}</td><td>${esc(t.title)}</td><td>${isTransfer?`${esc(from)} → ${esc(to)}`:esc(owner?.name||(t.businessId!=null?"Удалённый бизнес #"+t.businessId:"Без привязки"))}</td><td>${label}</td><td class="${positive?"positive":"negative"}">${isTransfer?"↔":positive?"+":"−"}${money(Math.abs(Number(t.amount)||0))}</td><td><button class="icon-btn" data-delete-transaction="${t.id}" aria-label="Удалить">×</button></td></tr>`;}).join("")||'<tr><td colspan="6" class="empty">Операций пока нет</td></tr>'}</tbody></table></div></div>`;
 }else if(currentView==="kredoLive"){
  const liveTypes={event:"Событие",decision:"Решение",budget:"Бюджет",agreement:"Договорённость",note:"Запись"};
  const liveItems=liveRecords.slice().sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
  view.innerHTML=`<div class="notice">KREDO LIVE — отдельный модуль истории и управления. Записи здесь не меняют реальные балансы бизнесов и не смешиваются с финансовыми операциями.</div>${kredoScheduleMarkup()}<div class="grid stats"><div class="card"><div class="stat-label">Записей в KREDO LIVE</div><div class="stat-value">${liveRecords.length}</div><div class="stat-note">События, решения и договорённости</div></div><div class="card"><div class="stat-label">Бюджетные записи</div><div class="stat-value">${liveRecords.filter(x=>x.type==="budget").length}</div><div class="stat-note">Планы, не проведённые платежи</div></div></div><div class="card"><h2 style="margin-bottom:14px">Добавить запись KREDO LIVE</h2><form id="liveRecordForm" class="grid live-form"><label>Тип записи<select name="type"><option value="event">Событие</option><option value="decision">Решение</option><option value="budget">Бюджет / план</option><option value="agreement">Договорённость</option><option value="note">Заметка</option></select></label><label>Название<input name="title" required maxlength="120" placeholder="Например, открытие нового объекта"></label><label>Связанный бизнес<select name="businessId">${businessOptionList(businesses)}</select></label><label>Дата<input name="date" type="date" value="${new Date().toISOString().slice(0,10)}"></label><label>Сумма бюджета, ₽ <span class="muted">(не влияет на баланс)</span><input name="amount" type="number" min="0" step="0.01" placeholder="Необязательно"></label><label>Подробности<textarea name="body" rows="4" maxlength="4000" placeholder="Описание, участники, условия, этапы…"></textarea></label><button class="btn primary">Сохранить запись</button></form></div><div class="card" style="margin-top:14px"><h2 style="margin-bottom:12px">История KREDO LIVE</h2><div class="live-record-list">${liveItems.map(x=>`<article class="live-record"><div class="section-head"><div><span class="tag">${liveTypes[x.type]||"Запись"}</span><h3>${esc(x.title)}</h3><small class="muted">${dateText(x.date)} · ${esc(x.businessName||"Общий реестр")}</small>${x.recordStatus?`<small class="muted">${esc(x.recordStatus)} · ${esc(x.confidence||"")}</small>`:""}</div><button class="icon-btn" data-delete-live-record="${x.id}" aria-label="Удалить запись">×</button></div>${x.amount?'<div class="live-amount">Плановый бюджет: '+money(x.amount)+'</div>':""}<p class="muted live-body">${esc(x.body||"Подробности не добавлены.")}</p></article>`).join("")||'<div class="empty">История пока пустая. Здесь будут сохраняться события, решения, бюджеты и договорённости KREDO LIVE.</div>'}</div></div>`;
 }else if(currentView==="tasks"){
  view.innerHTML=`<div class="section-head"><div><h2>Мои задачи</h2><div class="muted" style="font-size:12px;margin-top:5px">${openTasks.length} активных</div></div><button class="btn primary" id="addTask">＋ Новая задача</button></div><div class="card">${tasks.sort((a,b)=>(a.done-b.done)||(a.due||"9999").localeCompare(b.due||"9999")).map(t=>`<div class="task-row"><input class="task-check" type="checkbox" data-task-check="${t.id}" ${t.done?"checked":""}><div class="grow"><strong style="${t.done?"text-decoration:line-through;color:var(--muted)":""}">${esc(t.title)}</strong><small>${esc(t.category)} · ${dateText(t.due)}</small></div><button class="icon-btn" data-delete-task="${t.id}">×</button></div>`).join("")||'<div class="empty">Задач пока нет. Добавьте первую.</div>'}</div>`;
 }else if(currentView==="documents"){
  view.innerHTML=`<div class="notice">Раздел документов — локальный реестр заметок. Файловое хранилище добавим отдельным этапом.</div><div class="card"><form id="documentForm" class="grid"><input name="title" required placeholder="Название документа" maxlength="100"><textarea name="body" required rows="4" placeholder="Текст заметки или краткое содержание"></textarea><button class="btn primary">Сохранить в архив</button></form></div><div class="grid" style="margin-top:14px">${documents.map(d=>`<article class="card"><div class="section-head"><h2>${esc(d.title)}</h2><button class="icon-btn" data-delete-document="${d.id}">×</button></div><p class="muted" style="font-size:12px;white-space:pre-wrap">${esc(d.body)}</p><small class="muted">${new Date(d.createdAt).toLocaleString("ru-RU")}</small></article>`).join("")||'<div class="card empty">Архив пока пуст.</div>'}</div>`;
 }else if(currentView==="ai"){
  view.innerHTML=`<div class="notice">ИИ пока не подключён. Для безопасного подключения нужен сервер-посредник: API-ключ нельзя хранить в открытом JavaScript-коде.</div><div class="card"><h2>ИИ-центр</h2><p class="muted" style="font-size:13px;line-height:1.6">На следующем этапе добавим чат для анализа выбранных данных KREDO OS.</p><span class="tag">Ожидает подключения API</span></div>`;
 }else if(currentView==="settings"){
  view.innerHTML=`<div class="card"><h2>Хранение и безопасность</h2><div class="setting-row"><div><strong>База данных</strong><small>IndexedDB · локально в этом браузере</small></div><span class="tag">Активна</span></div><div class="setting-row"><div><strong>Синхронизация</strong><small>Автоматическая синхронизация пока не включена</small></div><span class="muted">Отключена</span></div><div class="quick-actions"><button class="btn primary" id="backupBtn">Экспортировать резервную копию</button><button class="btn secondary" id="restoreBtn">Импортировать копию</button><button class="btn secondary danger" id="clearBtn">Очистить все данные</button></div></div><div class="card" style="margin-top:14px"><h2>Важно</h2><p class="muted" style="font-size:12px;line-height:1.6">Данные привязаны к браузеру и его профилю. Не очищайте данные браузера до экспорта JSON-копии. Обновление файлов на том же адресе сайта обычно сохраняет IndexedDB.</p></div>`;
 }
 bindViewActions();
}
function businessRow(b){return `<button class="business-row business-row-button" data-open-business="${b.id}"><span class="business-icon">${esc((b.name||"Б").slice(0,1).toUpperCase())}</span><span class="grow"><strong>${esc(b.name)}</strong><small>${esc(b.type||"Без категории")}</small></span><span class="tag">${esc(kredoBusinessStatus(b))}</span><span class="open-hint">Открыть →</span></button>`;}
function taskRow(t){return `<div class="task-row"><div class="grow"><strong>${esc(t.title)}</strong><small>${esc(t.category)} · ${dateText(t.due)}</small></div>${t.done?"✓":""}</div>`;}
// Делегированный обработчик: работает и для карточек, которые создаются заново при render().
// Это также исключает потерю обработчика после перерисовки списка.
document.addEventListener("click",event=>{
 const trigger=event.target.closest("[data-open-business]");
 if(!trigger)return;
 const id=Number(trigger.dataset.openBusiness);
 if(!Number.isFinite(id))return;
 currentBusinessId=id;
 setView("businessDetail");
});

function bindViewActions(){
 ["quickBusiness","addBusiness"].forEach(id=>{const el=$("#"+id);if(el)el.onclick=()=>$("#businessDialog").showModal();});["quickTask","addTask"].forEach(id=>{const el=$("#"+id);if(el)el.onclick=()=>$("#taskDialog").showModal();});
 document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>setView(b.dataset.go));
 document.querySelectorAll("[data-delete-business]").forEach(b=>b.onclick=async()=>{if(confirm("Удалить запись о бизнесе? Финансовые операции останутся без привязки.")){await remove("businesses",Number(b.dataset.deleteBusiness));render();}});
 document.querySelectorAll("[data-delete-transaction]").forEach(b=>b.onclick=async()=>{if(confirm("Удалить операцию?")){await remove("transactions",Number(b.dataset.deleteTransaction));render();}});document.querySelectorAll("[data-delete-task]").forEach(b=>b.onclick=async()=>{await remove("tasks",Number(b.dataset.deleteTask));render();});
 document.querySelectorAll("[data-task-check]").forEach(b=>b.onchange=async()=>{const ts=await all("tasks"),t=ts.find(x=>x.id===Number(b.dataset.taskCheck));if(t){t.done=b.checked;await put("tasks",t);render();}});document.querySelectorAll("[data-delete-document]").forEach(b=>b.onclick=async()=>{await remove("documents",Number(b.dataset.deleteDocument));render();});
 const tf=$("#transactionForm");if(tf)tf.onsubmit=async e=>{e.preventDefault();const f=new FormData(tf),raw=f.get("businessId"),amount=Number(f.get("amount"));if(!Number.isFinite(amount)||amount<=0){alert("Укажи сумму больше нуля.");return;}await add("transactions",{kind:f.get("kind"),title:f.get("title").trim(),amount,date:f.get("date"),businessId:raw?Number(raw):null,createdAt:Date.now()});render();};
 const trf=$("#transferForm");if(trf)trf.onsubmit=async e=>{e.preventDefault();const f=new FormData(trf),fromRaw=f.get("fromAccount"),toRaw=f.get("toAccount"),amount=Number(f.get("amount"));if(fromRaw===toRaw){alert("Выбери два разных счёта.");return;}if(!Number.isFinite(amount)||amount<=0){alert("Укажи сумму больше нуля.");return;}const fromId=fromRaw?Number(fromRaw):null,toId=toRaw?Number(toRaw):null,txs=await all("transactions"),businessList=await all("businesses"),records=await all("liveRecords"),fromBalance=fromId==null?totalsFor(null,txs).balance:availableBusinessFunds(fromId,txs,records);if(amount>fromBalance){alert("На счёте отправителя недостаточно средств.");return;}await add("transactions",{kind:"transfer",title:`Перевод: ${accountName(fromId,businessList)} → ${accountName(toId,businessList)}`,amount,date:f.get("date"),fromBusinessId:fromId,businessId:toId,createdAt:Date.now()});render();};
 const lrf=$("#liveRecordForm");if(lrf)lrf.onsubmit=async e=>{e.preventDefault();const f=new FormData(lrf),raw=f.get("businessId"),businessList=await all("businesses"),business=raw?businessList.find(x=>x.id===Number(raw)):null;await add("liveRecords",{type:f.get("type"),title:f.get("title").trim(),body:f.get("body").trim(),date:f.get("date"),businessId:raw?Number(raw):null,businessName:business?.name||null,amount:Number(f.get("amount"))||0,createdAt:Date.now()});render();};
 document.querySelectorAll("[data-delete-live-record]").forEach(b=>b.onclick=async()=>{if(confirm("Удалить запись KREDO LIVE?")){await remove("liveRecords",Number(b.dataset.deleteLiveRecord));render();}});
 const df=$("#documentForm");if(df)df.onsubmit=async e=>{e.preventDefault();const f=new FormData(df);await add("documents",{title:f.get("title").trim(),body:f.get("body").trim(),createdAt:Date.now()});render();};
 const bf=$("#businessEditForm");if(bf)bf.onsubmit=async e=>{e.preventDefault();const f=new FormData(bf),b=(await all("businesses")).find(x=>x.id===currentBusinessId);if(!b)return;Object.assign(b,{name:f.get("name").trim(),type:f.get("type").trim(),status:f.get("status"),description:f.get("description").trim()});await put("businesses",b);render();};
 const baf=$("#businessAccountAction");if(baf)baf.onsubmit=async e=>{e.preventDefault();const f=new FormData(baf),raw=f.get("destinationId"),amount=Number(f.get("amount")),fromId=currentBusinessId,toId=raw?Number(raw):null,txs=await all("transactions"),businessList=await all("businesses"),records=await all("liveRecords"),available=availableBusinessFunds(fromId,txs,records);if(!Number.isFinite(amount)||amount<=0){alert("Укажи сумму больше нуля.");return;}if(amount>available){alert("Недостаточно средств. Доступно с учётом исторической прибыли: "+money(Math.max(0,available)));return;}if(toId===fromId){alert("Нельзя переводить деньги на тот же счёт.");return;}await add("transactions",{kind:"transfer",title:`Перевод: ${accountName(fromId,businessList)} → ${accountName(toId,businessList)}`,amount,date:f.get("date"),fromBusinessId:fromId,businessId:toId,createdAt:Date.now()});render();};
 const back=$("#backBusinesses");if(back)back.onclick=()=>setView("businesses");const goFinance=$("#businessFinance");if(goFinance)goFinance.onclick=()=>setView("finance");const del=$("#deleteBusiness");if(del)del.onclick=async()=>{if(confirm("Удалить бизнес? Его операции сохранятся, но потеряют привязку.")){await remove("businesses",currentBusinessId);currentBusinessId=null;setView("businesses");}};
 const backup=$("#backupBtn");if(backup)backup.onclick=exportBackup;const restore=$("#restoreBtn");if(restore)restore.onclick=()=>$("#importFile").click();const clear=$("#clearBtn");if(clear)clear.onclick=clearData;
}
$("#businessForm").addEventListener("submit",async e=>{if(e.submitter?.id!=="saveBusiness")return;e.preventDefault();const f=new FormData(e.currentTarget);await add("businesses",{name:f.get("name").trim(),type:f.get("type").trim(),description:f.get("description").trim(),status:"Активен",createdAt:Date.now()});e.currentTarget.reset();$("#businessDialog").close();render();});
$("#taskForm").addEventListener("submit",async e=>{if(e.submitter?.id!=="saveTask")return;e.preventDefault();const f=new FormData(e.currentTarget);await add("tasks",{title:f.get("title").trim(),due:f.get("due"),category:f.get("category"),done:false,createdAt:Date.now()});e.currentTarget.reset();$("#taskDialog").close();render();});
$("#exportBtn").onclick=exportBackup;
async function exportBackup(){const data={app:"KREDO OS",version:2,exportedAt:new Date().toISOString(),businesses:await all("businesses"),transactions:await all("transactions"),tasks:await all("tasks"),documents:await all("documents"),liveRecords:await all("liveRecords")};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`kredo-os-backup-${new Date().toISOString().slice(0,10)}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("#importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.app!=="KREDO OS")throw Error("Это не резервная копия KREDO OS");if(!confirm("Импорт заменит текущие данные. Продолжить?"))return;for(const s of ["businesses","transactions","tasks","documents","liveRecords"]){await new Promise((res,rej)=>{const tx=db.transaction(s,"readwrite");tx.objectStore(s).clear();tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});for(const item of data[s]||[])await put(s,item);}alert("Резервная копия восстановлена.");render();}catch(err){alert("Не удалось импортировать: "+err.message);}e.target.value="";};
async function clearData(){if(!confirm("Точно удалить ВСЕ данные KREDO OS? Сначала экспортируйте резервную копию."))return;if(!confirm("Последнее подтверждение: удалить все бизнесы, операции, задачи и документы?"))return;for(const s of ["businesses","transactions","tasks","documents","liveRecords"])await new Promise((res,rej)=>{const tx=db.transaction(s,"readwrite");tx.objectStore(s).clear();tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});render();}
(async()=>{try{db=await openDB();await restoreKredoHistory();await enforceKredoLiveScope();await ensureKredoAuditRecords();await ensureKredoPropertyDetails();await ensureKredoNightClubStatusV4();await ensureKredoFinanceHistoryV1();await ensureKredoFinanceHistoryV2();await ensureKredoNightClubShiftCloseV1();await ensureKredoFinanceReconciliationV1();await ensureKredoFinanceReconciliationV2();await ensureKredoRemoveDuplicateClubTransferV1();await ensureKredoLivePersonalBalanceSyncV1();if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});await render();}catch(e){$("#view").innerHTML='<div class="notice">Не удалось открыть локальную базу. Откройте приложение через HTTPS в современном браузере.</div>';console.error(e);}})();
