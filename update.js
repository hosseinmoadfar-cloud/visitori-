// ایمپورت: قبل از اولین کاما «نام»، بعد از آن «آدرس»
importText = function (text) {
  let n = 0;
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach(line => {
    line = line.replace(/"/g, '').trim();
    if (!line) return;
    const m = line.match(/^([^,،\t]*)[,،\t]?(.*)$/);
    const name = m[1].trim();
    // اگر در فایل شماره تلفن بود، نادیده گرفته می‌شود
    const address = m[2].trim()
      .replace(/^[\d۰-۹٠-٩+\-\s]{7,}([,،\t]|$)\s*/, '')
      .replace(/[,،\s]+$/, '');
    if (!name || name === 'نام') return;
    db.customers.push({ id: uid(), name, address, zone: zoneOf(address) });
    n++;
  });
  save();
  alert(n + ' مشتری اضافه شد');
};

// حذف تلفن از لیست مشتریان
const baseViewCust = viewCust;
viewCust = function () {
  return baseViewCust()
    .replace('هر خط: نام، تلفن، آدرس (با کاما یا تب جدا شود).', 'هر خط: نام، آدرس (بین نام و آدرس کاما بگذار).')
    .replace('علی احمدی، 09121234567، گلستان', 'علی احمدی، گلستان')
    .replace(/<b>([^<]*)<\/b> <span class="small">[^<]*<\/span>/g, '<b>$1</b>');
};

// حذف تلفن از فرم تسک
const baseTaskForm = taskForm;
taskForm = function () {
  return baseTaskForm().replace(/<input id="np"[^>]*>/, '<input id="np" type="hidden">');
};

// فرم افزودن مشتری
function custForm() {
  return `<div class="modal"><div class="sheet"><h3>مشتری جدید</h3>
  <input id="cn" placeholder="نام مشتری">
  <input id="ca" placeholder="آدرس">
  <label class="small">محله</label>
  <select id="cz"><option value="">انتخاب کن</option>${zoneOptions()}<option value="__new">+ محله جدید</option></select>
  <input id="cnz" placeholder="نام محله جدید" style="display:none">
  <button class="btn" data-act="savecust">ذخیره مشتری</button>
  <button class="btn gray" data-act="cancel">انصراف</button>
  </div></div>`;
}

// دکمه + در تب مشتری‌ها، مشتری اضافه می‌کند
const baseRender = render;
render = function () {
  baseRender();
  document.querySelector('.fab').dataset.act = tab === 'cust' ? 'addcust' : 'addtask';
  if (modal && modal.type === 'cust') $('modal').innerHTML = custForm();
};

document.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  if (b.dataset.act === 'addcust') { modal = { type: 'cust' }; render(); }
  if (b.dataset.act === 'savecust') {
    const name = $('cn').value.trim();
    const address = $('ca').value.trim();
    let zone = $('cz').value;
    if (zone === '__new') {
      zone = $('cnz').value.trim();
      if (!zone) return alert('نام محله جدید را بنویس');
    }
    if (!name) return alert('نام مشتری را بنویس');
    const data = { name, address, zone: zone || zoneOf(address) };
    const old = db.customers.find(c => c.id === modal.id);
    if (old) Object.assign(old, data);
    else db.customers.push({ id: uid(), ...data });
    save();
    modal = null;
    render();
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'cz') $('cnz').style.display = e.target.value === '__new' ? 'block' : 'none';
});

render();

// دکمه‌های ویرایش و حذف مشتری
const renderBeforeEdit = render;
render = function () {
  renderBeforeEdit();
  if (tab === 'cust') {
    // همان ترتیب نمایش لیست: منطقه‌ها مرتب، سپس ترتیب ثبت
    const zones = {};
    db.customers.forEach(c => { (zones[c.zone] = zones[c.zone] || []).push(c); });
    const list = Object.keys(zones).sort().flatMap(z => zones[z]);
    $('app').querySelectorAll('.card > div[style*="border-bottom"]').forEach((row, i) => {
      row.insertAdjacentHTML('beforeend', `<div>
        <button class="btn" data-act="editcust" data-id="${list[i].id}">ویرایش</button>
        <button class="btn del" data-act="delcust" data-id="${list[i].id}">حذف</button></div>`);
    });
  }
  if (modal && modal.type === 'cust' && modal.id) {
    const c = db.customers.find(x => x.id === modal.id);
    $('modal').querySelector('h3').textContent = 'ویرایش مشتری';
    $('cn').value = c.name;
    $('ca').value = c.address;
    $('cz').value = c.zone;
  }
};

document.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  if (b.dataset.act === 'editcust') { modal = { type: 'cust', id: b.dataset.id }; render(); }
  if (b.dataset.act === 'delcust') {
    const c = db.customers.find(x => x.id === b.dataset.id);
    if (!c || !confirm('«' + c.name + '» و تسک‌های انجام‌نشده‌اش حذف شوند؟')) return;
    db.customers = db.customers.filter(x => x.id !== c.id);
    db.tasks = db.tasks.filter(t => t.customerId !== c.id || t.done);
    save();
    render();
  }
});

render();
