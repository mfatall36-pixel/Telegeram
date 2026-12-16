const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

const pages = {
  home: ['خانه', 'به محیط اختصاصی Telegeram خوش آمدید.'],
  chats: ['گفت‌وگوها', 'محیط گفت‌وگو هنوز فعال نشده است.'],
  contacts: ['مخاطبین', 'بخش مخاطبین در مرحله توسعه است.'],
  profile: ['پروفایل', 'برای دریافت اطلاعات، برنامه را از داخل تلگرام باز کنید.'],
  settings: ['تنظیمات', 'تنظیمات زبان، ظاهر و اعلان‌ها در مرحله توسعه است.']
};

let verifiedProfile = null;

const panel = document.getElementById('contentPanel');

function showMessage(title, message) {
  panel.replaceChildren();

  const heading = document.createElement('strong');
  heading.textContent = title;

  const paragraph = document.createElement('p');
  paragraph.textContent = message;

  panel.append(heading, paragraph);
}

function openPage(page) {
  const item = pages[page] || pages.home;

  if (page === 'profile') {
    if (verifiedProfile) {
      showProfile(verifiedProfile);
    } else {
      loadProfile();
    }
  } else {
    showMessage(item[0], item[1]);
  }

  document.querySelectorAll('.nav-item').forEach(button => {
    button.classList.toggle('active', button.dataset.page === page);
  });
}

function showProfile(profile) {
  panel.replaceChildren();

  const heading = document.createElement('strong');
  heading.textContent = '👤 پروفایل کاربری';

  const fields = [
    ['نام', profile.first_name],
    ['نام خانوادگی', profile.last_name],
    ['نام کاربری', profile.username ? '@' + profile.username : 'ثبت نشده'],
    ['زبان', profile.preferred_language],
    ['تاریخ عضویت', profile.joined_at]
  ];

  panel.appendChild(heading);

  fields.forEach(([label, value]) => {
    const row = document.createElement('p');
    row.textContent = `${label}: ${value || 'ثبت نشده'}`;
    panel.appendChild(row);
  });
}

async function loadProfile() {
  const initData = tg?.initData;

  if (!initData) {
    showMessage(
      'پروفایل',
      'برای مشاهده پروفایل، Mini App را از داخل تلگرام باز کنید.'
    );
    return;
  }

  showMessage('پروفایل', 'در حال دریافت اطلاعات حساب...');

  try {
    const response = await fetch('/api/profile', {
      method: 'GET',
      headers: {
        Authorization: `tma ${initData}`
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(
        response.status === 401
          ? 'اعتبار اطلاعات تلگرام تأیید نشد.'
          : 'دریافت اطلاعات با خطا مواجه شد.'
      );
    }

    const result = await response.json();

    if (!result.profile) {
      throw new Error('اطلاعات پروفایل ناقص است.');
    }

    verifiedProfile = result.profile;
    showProfile(verifiedProfile);

    if (verifiedProfile.first_name) {
      document.getElementById('welcomeTitle').textContent =
        `خوش آمدید، ${verifiedProfile.first_name} 👋`;
    }
  } catch (error) {
    showMessage('خطای پروفایل', error.message);
  }
}

document.querySelectorAll('[data-page]').forEach(button => {
  button.addEventListener('click', () => openPage(button.dataset.page));
});

document.getElementById('profileButton').addEventListener('click', () => {
  openPage('profile');
});
