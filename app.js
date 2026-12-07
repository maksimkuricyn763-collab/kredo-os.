const DB_NAME = "kredo-os";
const DB_VERSION = 1;
let db;
let currentView = "home";
const $ = (s) => document.querySelector(s);
const money = (n) => new Intl.NumberFormat("ru-RU",{style:"currency",currency:"RUB",maximumFractionDigits:0}).format(Number(n)||0);
const dateText = (d) => d ? new Date(d+"T00:00:00").toLocaleDateString("ru-RU") : "Без срока";

function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{
      const d=req.result;
      if(!d.objectStoreNames.contains("businesses")) d.createObjectStore("businesses",{keyPath:"id",autoIncrement:true});
      if(!d.objectStoreNames.contains("transactions")) d.createObjectStore("transactions",{keyPath:"id",autoIncrement:true});
      if(!d.objectStoreNames.contains("tasks")) d.createObjectStore("tasks",{keyPath:"id",autoIncrement:true});
      if(!d.objectStoreNames.contains("documents")) d.createObjectStore("documents",{keyPath:"id",autoIncrement:true});
      if(!d.objectStoreNames.contains("settings")) d.createObjectStore("settings",{keyPath:"key"});
    };
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
function all(store){return new Promise((res,rej)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function add(store,value){return new Promise((res,rej)=>{const r=db.transaction(store,"readwrite").objectStore(store).add(value);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function put(store,value){return new Promise((res,rej)=>{const r=db.transaction(store,"readwrite").objectStore(store).put(value);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function remove(store,id){return new Promise((res,rej)=>{const r=db.transaction(store,"readwrite").objectStore(store).delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setView(view){currentView=view;document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));render()}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));

async function render(){
  const titles={home:"Главная",businesses:"Мои бизнесы",finance:"Финансы",tasks:"Задачи",documents:"Документы",ai:"ИИ-центр",settings:"Настройки"};
  $("#pageTitle").textContent=titles[currentView]||"KREDO OS";
  const [businesses,transactions,tasks,documents]=await Promise.all(["businesses","transactions","tasks","documents"].map(all));
  const income=transactions.filter(t=>t.kind==="income").reduce((s,t)=>s+Number(t.amount),0);
  const expense=transactions.filter(t=>t.kind==="expense").reduce((s,t)=>s+Number(t.amount),0);
  const openTasks=tasks.filter(t=>!t.done);
  const view=$("#view");
  if(currentView==="home"){
    view.innerHTML=`
      <div class="notice">Это первая локальная версия KREDO OS. Данные сохраняются в памяти браузера на этом устройстве. Регулярно создавайте резервную копию в разделе «Настройки».</div>
      <div class="grid stats">
        <div class="card"><div class="stat-label">Бизнесы</div><div class="stat-value">${businesses.length}</div><div class="stat-note">Добавлено в систему</div></div>
        <div class="card"><div class="stat-label">Доходы</div><div class="stat-value positive">${money(income)}</div><div class="stat-note">Сумма внесённых операций</div></div>
        <div class="card"><div class="stat-label">Расходы</div><div class="stat-value">${money(expense)}</div><div class="stat-note">Сумма внесённых операций</div></div>
        <div class="card"><div class="stat-label">Активные задачи</div><div class="stat-value">${openTasks.length}</div><div class="stat-note">Ожидают выполнения</div></div>
      </div>
      <div class="grid two-col">
        <div class="card"><div class="section-head"><h2>Мои бизнесы</h2><button class="btn secondary" data-go="businesses">Все бизнесы</button></div>${businesses.length?businesses.slice(0,5).map(b=>businessRow(b)).join(""):'<div class="empty">Пока нет бизнесов. Добавьте первый.</div>'}</div>
        <div class="card"><div class="section-head"><h2>Ближайшие задачи</h2><button class="btn secondary" data-go="tasks">Все задачи</button></div>${openTasks.slice(0,5).map(taskRow).join("")||'<div class="empty">Активных задач пока нет.</div>'}</div>
      </div>
      <div class="quick-actions"><button class="btn primary" id="quickBusiness">＋ Добавить бизнес</button><button class="btn secondary" id="quickTask">＋ Добавить задачу</button><button class="btn secondary" data-go="finance">Открыть финансы</button></div>`;
  }else if(currentView==="businesses"){
    view.innerHTML=`<div class="section-head"><div><h2>Все компании</h2><div class="muted" style="font-size:12px;margin-top:5px">Каждый бизнес — отдельная запись в локальной базе</div></div><button class="btn primary" id="addBusiness">＋ Новый бизнес</button></div><div class="grid page-grid">${businesses.map(b=>`<div class="card business-card"><div class="card-top"><div class="business-icon">${esc((b.name||"Б").slice(0,1).toUpperCase())}</div><span class="tag">Виртуальный</span></div><h2 style="margin-top:14px">${esc(b.name)}</h2><div class="muted" style="font-size:11px;margin-top:4px">${esc(b.type||"Без категории")}</div><p>${esc(b.description||"Описание не добавлено.")}</p><button class="btn secondary" data-delete-business="${b.id}">Удалить запись</button></div>`).join("")||'<div class="card empty">Бизнесов пока нет. Создайте первый — например, KREDO STRIP.</div>'}</div>`;
  }else if(currentView==="finance"){
    view.innerHTML=`<div class="grid stats"><div class="card"><div class="stat-label">Все доходы</div><div class="stat-value positive">${money(income)}</div></div><div class="card"><div class="stat-label">Все расходы</div><div class="stat-value">${money(expense)}</div></div><div class="card"><div class="stat-label">Разница</div><div class="stat-value">${money(income-expense)}</div></div><div class="card"><div class="stat-label">Операций</div><div class="stat-value">${transactions.length}</div></div></div>
      <div class="card"><div class="section-head"><h2>Добавить операцию</h2></div><form id="transactionForm" class="form-row"><select name="kind"><option value="income">Доход</option><option value="expense">Расход</option></select><input name="title" placeholder="Название операции" required maxlength="80"><input name="amount" type="number" min="0.01" step="0.01" placeholder="Сумма ₽" required><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}"><button class="btn primary">Сохранить</button></form></div>
      <div class="card" style="margin-top:14px"><h2 style="margin-bottom:12px">История операций</h2><table class="table"><thead><tr><th>Дата</th><th>Операция</th><th>Тип</th><th>Сумма</th><th></th></tr></thead><tbody>${transactions.sort((a,b)=>b.createdAt-a.createdAt).map(t=>`<tr><td>${dateText(t.date)}</td><td>${esc(t.title)}</td><td>${t.kind==="income"?"Доход":"Расход"}</td><td class="${t.kind==="income"?"positive":"negative"}">${t.kind==="income"?"+":"−"}${money(t.amount)}</td><td><button class="icon-btn" data-delete-transaction="${t.id}" aria-label="Удалить">×</button></td></tr>`).join("")||'<tr><td colspan="5" class="empty">Операций пока нет</td></tr>'}</tbody></table></div>`;
  }else if(currentView==="tasks"){
    view.innerHTML=`<div class="section-head"><div><h2>Мои задачи</h2><div class="muted" style="font-size:12px;margin-top:5px">${openTasks.length} активных</div></div><button class="btn primary" id="addTask">＋ Новая задача</button></div><div class="card">${tasks.sort((a,b)=>(a.done-b.done)||(a.due||"9999").localeCompare(b.due||"9999")).map(t=>`<div class="task-row"><input class="task-check" type="checkbox" data-task-check="${t.id}" ${t.done?"checked":""}><div class="grow"><strong style="${t.done?"text-decoration:line-through;color:var(--muted)":""}">${esc(t.title)}</strong><small>${esc(t.category)} · ${dateText(t.due)}</small></div><button class="icon-btn" data-delete-task="${t.id}">×</button></div>`).join("")||'<div class="empty">Задач пока нет. Добавьте первую.</div>'}</div>`;
  }else if(currentView==="documents"){
    view.innerHTML=`<div class="notice">В первой версии раздел документов — локальный реестр заметок. Файловое хранилище и прикрепление сканов добавим следующим этапом.</div><div class="card"><form id="documentForm" class="grid"><input name="title" required placeholder="Название документа" maxlength="100"><textarea name="body" required rows="4" placeholder="Текст заметки или краткое содержание"></textarea><button class="btn primary">Сохранить в архив</button></form></div><div class="grid" style="margin-top:14px">${documents.map(d=>`<article class="card"><div class="section-head"><h2>${esc(d.title)}</h2><button class="icon-btn" data-delete-document="${d.id}">×</button></div><p class="muted" style="font-size:12px;white-space:pre-wrap">${esc(d.body)}</p><small class="muted">${new Date(d.createdAt).toLocaleString("ru-RU")}</small></article>`).join("")||'<div class="card empty">Архив пока пуст.</div>'}</div>`;
  }else if(currentView==="ai"){
    view.innerHTML=`<div class="notice">ИИ пока не подключён. Для безопасного подключения нужен небольшой сервер-посредник: API-ключ нельзя хранить в открытом JavaScript-коде или IndexedDB.</div><div class="card"><h2>ИИ-центр</h2><p class="muted" style="font-size:13px;line-height:1.6">На следующем этапе добавим чат, который сможет по твоему разрешению читать выбранные данные KREDO OS, анализировать показатели и готовить действия. До подключения API этот раздел работает как информационная заглушка.</p><span class="tag">Ожидает подключения API</span></div>`;
  }else if(currentView==="settings"){
    view.innerHTML=`<div class="card"><h2>Хранение и безопасность</h2><div class="setting-row"><div><strong>База данных</strong><small>IndexedDB · локально в этом браузере</small></div><span class="tag">Активна</span></div><div class="setting-row"><div><strong>Синхронизация</strong><small>В первой версии не включена</small></div><span class="muted">Отключена</span></div><div class="setting-row"><div><strong>ИИ API</strong><small>Подключим через защищённый сервер</small></div><span class="muted">Позже</span></div><div class="quick-actions"><button class="btn primary" id="backupBtn">Экспортировать резервную копию</button><button class="btn secondary" id="restoreBtn">Импортировать копию</button><button class="btn secondary danger" id="clearBtn">Очистить все данные</button></div></div><div class="card" style="margin-top:14px"><h2>Важно</h2><p class="muted" style="font-size:12px;line-height:1.6">Данные IndexedDB привязаны к браузеру и его профилю. Очистка данных браузера, удаление профиля или приложения может привести к потере данных. Делайте экспорт JSON и храните копию отдельно.</p></div>`;
  }
  bindViewActions();
}
function businessRow(b){return `<div class="business-row"><div class="business-icon">${esc((b.name||"Б").slice(0,1).toUpperCase())}</div><div class="grow"><strong>${esc(b.name)}</strong><small>${esc(b.type||"Без категории")}</small></div><span class="tag">Активен</span></div>`}
function taskRow(t){return `<div class="task-row"><div class="grow"><strong>${esc(t.title)}</strong><small>${esc(t.category)} · ${dateText(t.due)}</small></div>${t.done?"✓":""}</div>`}
function bindViewActions(){
  ["quickBusiness","addBusiness"].forEach(id=>{const el=$("#"+id);if(el)el.onclick=()=>$("#businessDialog").showModal()});
  ["quickTask","addTask"].forEach(id=>{const el=$("#"+id);if(el)el.onclick=()=>$("#taskDialog").showModal()});
  document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>setView(b.dataset.go));
  document.querySelectorAll("[data-delete-business]").forEach(b=>b.onclick=async()=>{if(confirm("Удалить запись о бизнесе?")){await remove("businesses",Number(b.dataset.deleteBusiness));render()}});
  document.querySelectorAll("[data-delete-transaction]").forEach(b=>b.onclick=async()=>{if(confirm("Удалить операцию?")){await remove("transactions",Number(b.dataset.deleteTransaction));render()}});
  document.querySelectorAll("[data-delete-task]").forEach(b=>b.onclick=async()=>{await remove("tasks",Number(b.dataset.deleteTask));render()});
  document.querySelectorAll("[data-task-check]").forEach(b=>b.onchange=async()=>{const ts=await all("tasks");const t=ts.find(x=>x.id===Number(b.dataset.taskCheck));if(t){t.done=b.checked;await put("tasks",t);render()}});
  document.querySelectorAll("[data-delete-document]").forEach(b=>b.onclick=async()=>{await remove("documents",Number(b.dataset.deleteDocument));render()});
  const tf=$("#transactionForm");if(tf)tf.onsubmit=async e=>{e.preventDefault();const f=new FormData(tf);await add("transactions",{kind:f.get("kind"),title:f.get("title").trim(),amount:Number(f.get("amount")),date:f.get("date"),createdAt:Date.now()});render()};
  const df=$("#documentForm");if(df)df.onsubmit=async e=>{e.preventDefault();const f=new FormData(df);await add("documents",{title:f.get("title").trim(),body:f.get("body").trim(),createdAt:Date.now()});render()};
  const backup=$("#backupBtn");if(backup)backup.onclick=exportBackup;
  const restore=$("#restoreBtn");if(restore)restore.onclick=()=>$("#importFile").click();
  const clear=$("#clearBtn");if(clear)clear.onclick=clearData;
}
$("#businessForm").addEventListener("submit",async e=>{if(e.submitter?.id!=="saveBusiness")return;e.preventDefault();const f=new FormData(e.currentTarget);await add("businesses",{name:f.get("name").trim(),type:f.get("type").trim(),description:f.get("description").trim(),createdAt:Date.now()});e.currentTarget.reset();$("#businessDialog").close();render()});
$("#taskForm").addEventListener("submit",async e=>{if(e.submitter?.id!=="saveTask")return;e.preventDefault();const f=new FormData(e.currentTarget);await add("tasks",{title:f.get("title").trim(),due:f.get("due"),category:f.get("category"),done:false,createdAt:Date.now()});e.currentTarget.reset();$("#taskDialog").close();render()});
$("#exportBtn").onclick=exportBackup;
async function exportBackup(){
  const data={app:"KREDO OS",version:1,exportedAt:new Date().toISOString(),businesses:await all("businesses"),transactions:await all("transactions"),tasks:await all("tasks"),documents:await all("documents")};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`kredo-os-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);
}
$("#importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.app!=="KREDO OS")throw Error("Это не резервная копия KREDO OS");if(!confirm("Импорт заменит текущие данные. Продолжить?"))return;for(const s of ["businesses","transactions","tasks","documents"]){await new Promise((res,rej)=>{const tx=db.transaction(s,"readwrite");tx.objectStore(s).clear();tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});for(const item of data[s]||[])await put(s,item)}alert("Резервная копия восстановлена.");render()}catch(err){alert("Не удалось импортировать: "+err.message)}e.target.value=""};
async function clearData(){if(!confirm("Точно удалить ВСЕ данные KREDO OS на этом устройстве? Сначала экспортируйте резервную копию."))return;if(!confirm("Последнее подтверждение: удалить все бизнесы, операции, задачи и документы?"))return;for(const s of ["businesses","transactions","tasks","documents"])await new Promise((res,rej)=>{const tx=db.transaction(s,"readwrite");tx.objectStore(s).clear();tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});render()}
(async()=>{try{db=await openDB();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});await render()}catch(e){$("#view").innerHTML='<div class="notice">Не удалось открыть локальную базу. Откройте приложение через localhost или HTTPS в современном браузере.</div>';console.error(e)}})();
