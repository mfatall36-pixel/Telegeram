const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

const pages = {
  home: ['خانه', 'به محیط اختصاصی Telegeram خوش آمدید.'],
  chats: ['گفت‌وگوها', 'محیط گفت‌وگو در مرحله طراحی است؛ هنوز پیام‌رسان فعال نیست.'],
  contacts: ['مخاطبین', 'بخش مخاطبین پس از طراحی مدل دسترسی و حریم خصوصی فعال می‌شود.'],
  profile: ['پروفایل', 'اتصال امن اطلاعات حساب در مرحله بعد انجام می‌شود.'],
  settings: ['تنظیمات', 'تنظیمات زبان، ظاهر و اعلان‌ها در مرحله توسعه است.']
};

function openPage(page) {
  const item = pages[page] || pages.home;
  const panel = document.getElementById('contentPanel');

  panel.innerHTML = `<strong>${item[0]}</strong><p>${item[1]}</p>`;

  document.querySelectorAll('.nav-item').forEach(button => {
    button.classList.toggle('active', button.dataset.page === page);
  });
}

document.querySelectorAll('[data-page]').forEach(button => {
  button.addEventListener('click', () => openPage(button.dataset.page));
});

document.getElementById('profileButton').addEventListener('click', () => {
  openPage('profile');
});

const telegramName = tg?.initDataUnsafe?.user?.first_name;
if (telegramName) {
  document.getElementById('welcomeTitle').textContent =
    `خوش آمدید، ${telegramName} 👋`;
}
