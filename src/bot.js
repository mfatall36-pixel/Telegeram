import 'dotenv/config';
import { Bot, InlineKeyboard } from 'grammy';
import { saveUser, getUser, getUserCount, getTodayUserCount } from './database.js';

const token = process.env.BOT_TOKEN;
const adminId = process.env.ADMIN_ID;

if (!token || !adminId || !/^\d+$/.test(adminId)) {
  console.error('BOT_TOKEN or ADMIN_ID is missing or invalid.');
  process.exit(1);
}

const bot = new Bot(token);

const isAdmin = (ctx) => String(ctx.from?.id) === adminId;

function mainKeyboard(userId) {
  const kb = new InlineKeyboard()
    .text('🎁 هدایا', 'gifts')
    .text('🗂 مجموعه‌ها', 'collections')
    .row()
    .text('👤 پروفایل', 'profile')
    .text('⚙️ تنظیمات', 'settings')
    .row()
    .text('🌐 زبان', 'language')
    .text('ℹ️ راهنما', 'help');

  if (String(userId) === adminId) {
    kb.row().text('🛡 پنل مدیریت', 'admin');
  }

  return kb;
}

function adminKeyboard() {
  return new InlineKeyboard()
    .text('🔄 به‌روزرسانی آمار', 'admin')
    .row()
    .text('↩️ بازگشت به منو', 'home');
}

function adminPanel() {
  let databaseStatus = 'نامشخص';
  let userCount = 'نامشخص';

  try {
    userCount = getUserCount();
    databaseStatus = 'متصل و قابل خواندن';
  } catch (error) {
    databaseStatus = 'خطا در خواندن دیتابیس';
  }

  return [
    '🛡 پنل مدیریت Telegeram',
    '',
    `👥 تعداد کل کاربران: ${userCount}`,
    `🆕 ثبت‌نام‌های امروز: ${getTodayUserCount()}`,
    `🗄 وضعیت پایگاه داده: ${databaseStatus}`,
    '🤖 وضعیت سرویس: فعال',
    '',
    'این پنل مخصوص مدیر ربات است.'
  ].join('\n');
}

bot.command('start', async (ctx) => {
  saveUser(ctx.from);

  await ctx.reply(
    '🌟 به Telegeram خوش آمدید!\n\nاز منوی زیر استفاده کنید:',
    { reply_markup: mainKeyboard(ctx.from.id) }
  );
});

bot.command('admin', async (ctx) => {
  if (!isAdmin(ctx)) {
    await ctx.reply('⛔ دسترسی مجاز نیست.');
    return;
  }

  await ctx.reply(adminPanel(), {
    reply_markup: adminKeyboard()
  });
});

bot.callbackQuery('admin', async (ctx) => {
  if (!isAdmin(ctx)) {
    await ctx.answerCallbackQuery({
      text: '⛔ دسترسی مجاز نیست.',
      show_alert: true
    });
    return;
  }

  await ctx.answerCallbackQuery();
  await ctx.editMessageText(adminPanel(), {
    reply_markup: adminKeyboard()
  });
});

bot.command('user', async (ctx) => {
  if (!isAdmin(ctx)) {
    await ctx.reply('⛔ دسترسی مجاز نیست.');
    return;
  }

  const rawId = ctx.match?.trim() ?? '';
  const userId = Number(rawId);

  if (!/^[0-9]+$/.test(rawId) || !Number.isSafeInteger(userId)) {
    await ctx.reply('روش استفاده:\n/user شناسه_عددی_کاربر');
    return;
  }

  const user = getUser(userId);

  if (!user) {
    await ctx.reply('کاربری با این شناسه در پایگاه داده پیدا نشد.');
    return;
  }

  const details = [
    '🔎 نتیجه جست‌وجوی کاربر',
    '',
    `نام: ${user.first_name}`,
    `نام خانوادگی: ${user.last_name ?? 'ثبت نشده'}`,
    `نام کاربری: ${user.username ? '@' + user.username : 'ندارد'}`,
    `شناسه تلگرام: ${user.telegram_id}`,
    `زبان: ${user.preferred_language}`,
    `تاریخ عضویت: ${user.joined_at}`,
    `آخرین فعالیت ثبت‌شده: ${user.last_seen_at}`
  ].join('\\n');

  await ctx.reply(details);
});

bot.callbackQuery('profile', async (ctx) => {
  saveUser(ctx.from);

  const user = getUser(ctx.from.id);

  if (!user) {
    await ctx.answerCallbackQuery('پروفایل پیدا نشد.');
    return;
  }

  const profileText = [
    '👤 پروفایل کاربری Telegeram',
    '',
    `نام: ${user.first_name}`,
    `نام خانوادگی: ${user.last_name ?? 'ثبت نشده'}`,
    `نام کاربری: ${user.username ? '@' + user.username : 'ندارد'}`,
    `شناسه تلگرام: ${user.telegram_id}`,
    `زبان: ${user.preferred_language}`,
    `تاریخ عضویت: ${user.joined_at.slice(0, 10)}`
  ].join('\n');

  await ctx.answerCallbackQuery();
  await ctx.editMessageText(profileText, {
    reply_markup: new InlineKeyboard().text('↩️ بازگشت به منو', 'home')
  });
});

bot.callbackQuery('home', async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    '🌟 منوی اصلی Telegeram\n\nیک بخش را انتخاب کنید:',
    { reply_markup: mainKeyboard(ctx.from.id) }
  );
});

const sections = {
  gifts: '🎁 بخش هدایا\nاین بخش در مرحله توسعه است.',
  collections: '🗂 بخش مجموعه‌ها\nاین بخش در مرحله توسعه است.',
  settings: '⚙️ تنظیمات\nاین بخش در مرحله توسعه است.',
  language: '🌐 انتخاب زبان\nاین بخش در مرحله توسعه است.',
  help: 'ℹ️ راهنمای Telegeram'
};

for (const [key, message] of Object.entries(sections)) {
  bot.callbackQuery(key, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(message, {
      reply_markup: new InlineKeyboard().text('↩️ بازگشت به منو', 'home')
    });
  });
}

bot.catch((err) => {
  console.error('BOT ERROR:', err.message);
});

bot.start({
  onStart: () => {
    console.log('Bot connected.');
    console.log('Project: Telegeram');
    console.log('Database: data/telegeram.sqlite');
    console.log('Registered users:', getUserCount());
    console.log('Admin panel: enabled');
  }
});
