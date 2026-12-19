import {paidByOrder,validateEntry,type Entry} from './src/finance.ts';
import {telegramMember,verifySubscriptions,type Network} from './src/server/subscriptions.ts';
import {inviteCode,referralPoints} from './src/server/referrals.ts';
import {storyRoutes} from './src/server/stories.ts';
import {readRewards,award,available,earnedPoints,wallet,allocate,type Rewards} from './src/rewards.ts';
import {replay} from './src/flight.ts';
import {productImage} from './src/server/product-image.ts';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  CUSTOM_STEMS,
  CUSTOM_WRAPPINGS,
  DELIVERY_OPTIONS,
  DELIVERY_SLOTS,
  TASHKENT_DISTRICTS,
  formatSom, storefrontProduct,
  type FlowerOrder,
  type OrderItemRecord,
  type OrderStatus,
} from './src/data/catalog.ts';
import {randomUUID,createHmac,timingSafeEqual} from 'node:crypto';
import {requireAdmin, editedProduct} from './src/server/admin.ts';
import * as redis from './src/server/redis.ts';
import * as blob from './src/server/blob.ts';
const cloud = redis.configured ? redis : blob.configured ? blob : redis;
const storage = process.env.VERCEL ? cloud : await import('./src/server/db.ts');
const {clearBotSession, createProductInDb, deleteProductFromDb, getBotSession, getCatalogFromDb, getDbStats, getNextOrderNumber, getOrdersFromDb, getSetting, insertOrderToDb, setBotSession, setSetting, updateOrderStatusInDb, updateProductDiscountInDb, upsertTelegramUser, saveCatalogProduct} = storage;


const __dirname = process.cwd();

const PORT = Number(process.env.PORT) || 3000;

const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const TELEGRAM_ADMIN_CHAT_ID = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
const ENV_APP_URL = (
  process.env.PUBLIC_APP_URL ||
  process.env.APP_URL ||
  `http://localhost:${PORT}`
).replace(/\/$/, '');

function isPublicHttpsUrl(url: string): boolean {
  return (
    url.startsWith('https://') &&
    !url.includes('ais-dev-') &&
    !url.includes('localhost') &&
    !url.includes('127.0.0.1')
  );
}

async function getActiveMiniAppUrl(): Promise<string> {
  const saved = await getSetting('miniapp_url');
  if (saved && isPublicHttpsUrl(saved)) {
    return saved;
  }
  return ENV_APP_URL;
}

async function syncTelegramMenuButton(): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN) return;
  const activeUrl = await getActiveMiniAppUrl();
  if (isPublicHttpsUrl(activeUrl)) {
    await telegramApiCall('setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: '🌸 SOFIA FLOWERS',
        web_app: {url: activeUrl},
      },
    });
  } else {
    await telegramApiCall('setChatMenuButton', {
      menu_button: {type: 'commands'},
    });
  }
}

const VALID_STATUSES: OrderStatus[] = [
  'Qabul qilindi',
  'Florist tayyorlamoqda',
  "Kuryer yo'lda",
  'Yetkazib berildi',
  'Bekor qilindi',
];

async function telegramApiCall(method: string, body?: Record<string, unknown>): Promise<unknown> {
  if (!TELEGRAM_BOT_TOKEN) return null;
  try {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await response.json()) as {ok: boolean; result?: unknown};
    return data.ok ? data.result : null;
  } catch (error) {
    console.error('Telegram API xatoligi:', error);
    return null;
  }
}

interface BotReplyPayload {
  text: string;
  buttons: Array<Array<{text: string; actionType: 'webapp' | 'callback' | 'url'; value: string}>>;
}

async function buildBotReply(command: string, orders: FlowerOrder[]): Promise<BotReplyPayload> {
  const normalized = command.trim().toLowerCase();
  const catalog = (await getCatalogFromDb()).map(storefrontProduct);
  const activeUrl = await getActiveMiniAppUrl();
  const hasPublic = isPublicHttpsUrl(activeUrl);
  const webAppRow: Array<{text: string; actionType: 'webapp' | 'callback'; value: string}> =
    hasPublic
      ? [{text: '🌸 Mini-Ilovani Ochish', actionType: 'webapp', value: activeUrl}]
      : [{text: '🌸 Gullar Katalogi', actionType: 'callback', value: 'catalog'}];

  if (normalized === '/katalog' || normalized === 'catalog' || normalized.includes('katalog')) {
    if (catalog.length === 0) {
      return {
        text: [
          '🌸 SOFIA FLOWERS — Gullar Katalogi',
          '',
          'Yangi gullar va buketlar ro‘yxati hozir yangilanmoqda. Tez orada rasmlari va narxlari bilan shu yerda qo‘shiladi!',
        ].join('\n'),
        buttons: hasPublic ? [webAppRow] : [],
      };
    }

    return {
      text: [
        '🌸 SOFIA FLOWERS — Yangi Gullar Katalogi',
        '',
        'Rasmini ko‘rish va buyurtma berish uchun buketni tanlang:',
      ].join('\n'),
      buttons: [
        ...catalog.map((item) => {
          const firstSize = item.sizes[0];
          const discountSuffix =
            firstSize?.originalPrice && firstSize.originalPrice > firstSize.price
              ? ` (${firstSize.discountLabel || '-50%'})`
              : '';
          return [
            {
              text: `${item.name} · ${formatSom(firstSize?.price || 0)}${discountSuffix}`,
              actionType: 'callback' as const,
              value: `view:${item.id}`,
            },
          ];
        }),
        ...(hasPublic
          ? [[{text: '✨ Mini-Ilovada ochish', actionType: 'webapp' as const, value: activeUrl}]]
          : []),
      ],
    };
  }

  if (normalized === '/yetkazib' || normalized.includes('yetkazib') || normalized === 'delivery_info') {
    return {
      text: [
        '🚚 Tezkor va Ehtiyotkor Yetkazib Berish',
        '',
        '• Toshkent bo‘ylab standart kuryer: 25 000 so‘m (50–70 daq)',
        '• Tezkor ekspress kuryer: 45 000 so‘m (30–40 daq)',
        '• Atelyedan olib ketish (10:00 – 00:00): Bepul',
        '',
        '🎁 600 000 so‘mdan yuqori buyurtmalarga yetkazib berish bepul.',
      ].join('\n'),
      buttons: [
        webAppRow,
        [{text: '📦 Buyurtma holati', actionType: 'callback', value: 'orders'}],
      ],
    };
  }

  if (normalized === '/buyurtmalar' || normalized.includes('buyurtma') || normalized === 'orders') {
    const latest = orders[0];
    if (!latest) {
      return {
        text: '📦 Sizda hozircha faol buyurtmalar yo‘q. Quyidan buket tanlang:',
        buttons: [webAppRow],
      };
    }
    return {
      text: [
        `📦 So‘nggi buyurtma: #${latest.orderNumber}`,
        `Holat: ${latest.status}`,
        `Manzil: ${latest.district}, ${latest.address}`,
        `Vaqt: ${latest.deliverySlot}`,
        `Jami: ${formatSom(latest.total)}`,
      ].join('\n'),
      buttons: [
        [{text: '🌸 Gullar Katalogi', actionType: 'callback', value: 'catalog'}],
        ...(hasPublic
          ? [[{text: '📍 Mini-Ilovada kuzatish', actionType: 'webapp' as const, value: activeUrl}]]
          : []),
      ],
    };
  }

  return {
    text: [
      '🌿 Assalomu alaykum! "SOFIA FLOWERS" gul do‘konining rasmiy Telegram botiga xush kelibsiz.',
      '',
      'Ko‘zga yoqimli ranglar uyg‘unligidagi yangi gullar va mualliflik buketlarini shu yerning o‘zida tanlab buyurtma qilishingiz mumkin.',
    ].join('\n'),
    buttons: [
      webAppRow,
      [
        {text: '🌷 Barcha buketlar', actionType: 'callback', value: 'catalog'},
        {text: '🚚 Yetkazib berish', actionType: 'callback', value: 'delivery_info'},
      ],
      [{text: '📦 Buyurtmamni tekshirish', actionType: 'callback', value: 'orders'}],
    ],
  };
}

function toTelegramReplyMarkup(buttons: BotReplyPayload['buttons']) {
  return {
    inline_keyboard: buttons.map((row) =>
      row.map((btn) => {
        if (btn.actionType === 'webapp') {
          return {text: btn.text, web_app: {url: btn.value}};
        }
        if (btn.actionType === 'url') {
          return {text: btn.text, url: btn.value};
        }
        return {text: btn.text, callback_data: btn.value};
      })
    ),
  };
}

async function sendTelegramPhoto(
  chatId: number,
  relativeImagePath: string,
  caption: string,
  replyMarkup: ReturnType<typeof toTelegramReplyMarkup>
): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN) return;
  try {
    const cleanRel = relativeImagePath.replace(/^\/+/, '');
    const candidatePaths = [
      path.resolve(__dirname, 'public', cleanRel),
      path.resolve(__dirname, cleanRel),
      path.resolve(__dirname, 'dist', cleanRel),
    ];
    const fullPath = candidatePaths.find((p) => fs.existsSync(p));
    if (!fullPath) {
      await telegramApiCall('sendMessage', {
        chat_id: chatId,
        text: caption,
        reply_markup: replyMarkup,
      });
      return;
    }
    const imgBuffer = fs.readFileSync(fullPath);
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('caption', caption);
    form.append('reply_markup', JSON.stringify(replyMarkup));
    form.append('photo', new Blob([imgBuffer], {type: 'image/jpeg'}), 'bouquet.jpg');
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
      method: 'POST',
      body: form,
    });
  } catch (error) {
    console.error('sendPhoto xatosi:', error);
  }
}

async function handleTelegramUpdate(update: Record<string, unknown>): Promise<void> {
  const incoming = update.message as {chat?:{type:string;id:number};text?:string};
  const proof=incoming?.text?.trim().match(/^(?:\/start )?(SF[0-9a-f]{16})$/);
  if(incoming?.chat?.type==='private' && proof){
    await setSetting('telegram-'+proof[1],String(incoming.chat.id));
    return;
  }
  const orders = await getOrdersFromDb();
  const catalog = (await getCatalogFromDb()).map(storefrontProduct);
  const message = update.message as
    | {chat?: {id: number}; from?: {first_name?: string; username?: string}; text?: string}
    | undefined;
  const callback = update.callback_query as
    | {
        id: string;
        data?: string;
        from?: {first_name?: string; username?: string};
        message?: {chat?: {id: number}};
      }
    | undefined;

  if (message?.chat?.id && message.text) {
    const chatId = message.chat.id;
    const text = message.text.trim();
    await upsertTelegramUser(chatId, message.from?.first_name, message.from?.username);

    if (text.startsWith('/')) {
      await clearBotSession(chatId);
      const reply = await buildBotReply(text, orders.filter(o => o.telegramChatId === chatId));
      await telegramApiCall('sendMessage', {
        chat_id: chatId,
        text: reply.text,
        reply_markup: toTelegramReplyMarkup(reply.buttons),
      });
      return;
    }

    const pending = await getBotSession(chatId);
    if (pending) {
      if (pending.step === 'phone') {
        await setBotSession(chatId, {
          ...pending,
          phone: text,
          step: 'address',
        });
        await telegramApiCall('sendMessage', {
          chat_id: chatId,
          text: '📍 Yetkazib berish manzilini yozing (tuman, ko‘cha, uy raqami):',
        });
        return;
      }

      if (pending.step === 'address') {
        const product = catalog.find((p) => p.id === pending.productId);
        const size = product?.sizes.find((s) => s.id === pending.sizeId) || product?.sizes[0];
        await clearBotSession(chatId);

        if (product && size) {
          const deliveryPrice = size.price >= 600000 ? 0 : 25000;
          const total = size.price + deliveryPrice;
          const orderNumber = await getNextOrderNumber();
          const newOrder: FlowerOrder = {
            id: `ord-${randomUUID()}`,
            orderNumber,
            createdAt: new Date().toISOString(),
            status: 'Qabul qilindi',
            customerName: message.from?.first_name || 'Telegram Mijoz',
            customerPhone: pending.phone || '',
            isSurprise: false,
            district: 'Toshkent shahri',
            address: text.slice(0, 200),
            deliverySlot: 'Eng yaqin vaqt (45–60 daq)',
            deliveryMethodId: 'standard-center',
            deliveryMethodTitle: 'Toshkent shahar bo‘ylab kuryer',
            deliveryPrice,
            paymentMethod: 'Naqd (Kuryerga)',
            cardMessage: '',
            telegramUsername: message.from?.username ? `@${message.from.username}` : undefined,
            telegramChatId: chatId,
            items: [
              {
                productId: product.id,
                name: product.name,
                variantLabel: `${size.label} (${size.stemCount})`,
                quantity: 1,
                unitPrice: size.price,
                image: product.image,
              },
            ],
            subtotal: size.price,
            total,
          };
          await insertOrderToDb(newOrder);
          const recipient = await getSetting('notify_recipient') || TELEGRAM_ADMIN_CHAT_ID;
          if (recipient) await telegramApiCall('sendMessage', {chat_id: recipient, text: '🌸 Yangi buyurtma #' + newOrder.orderNumber + '\n' + newOrder.items.map(i => i.name + ' × ' + i.quantity).join('\n')});

          await telegramApiCall('sendMessage', {
            chat_id: chatId,
            text: [
              `✅ Buyurtmangiz #${orderNumber} qabul qilindi!`,
              '',
              `🌸 ${product.name} (${size.label})`,
              `📍 Manzil: ${newOrder.address}`,
              `📞 Telefon: ${newOrder.customerPhone}`,
              `💳 Jami: ${formatSom(total)}`,
              '',
              'Floristlarimiz gullarni tayyorlashni boshlashdi.',
            ].join('\n'),
            reply_markup: toTelegramReplyMarkup([
              [{text: '🌷 Yana buket ko‘rish', actionType: 'callback', value: 'catalog'}],
            ]),
          });
          return;
        }
      }
    }

    const reply = await buildBotReply(text, orders.filter(o => o.telegramChatId === chatId));
    await telegramApiCall('sendMessage', {
      chat_id: chatId,
      text: reply.text,
      reply_markup: toTelegramReplyMarkup(reply.buttons),
    });
  } else if (callback?.message?.chat?.id && callback.data) {
    const chatId = callback.message.chat.id;
    const data = callback.data;
    await upsertTelegramUser(chatId, callback.from?.first_name, callback.from?.username);
    await telegramApiCall('answerCallbackQuery', {callback_query_id: callback.id});

    if (data.startsWith('view:')) {
      const productId = data.slice(5);
      const product = catalog.find((p) => p.id === productId);
      if (product) {
        const firstSize = product.sizes[0];
        const priceNote =
          firstSize?.originalPrice && firstSize.originalPrice > firstSize.price
            ? `🏷 Aksiya ${firstSize.discountLabel || '-50%'}: ${formatSom(firstSize.originalPrice)} o‘rniga ${formatSom(firstSize.price)}`
            : '';
        const caption = [
          `🌸 ${product.name}`,
          `${product.subtitle} · ${product.deliveryTime}`,
          ...(priceNote ? ['', priceNote] : []),
          '',
          product.description,
          '',
          'Buyurtma berish uchun o‘lchamni tanlang:',
        ].join('\n');
        const markup = toTelegramReplyMarkup([
          ...product.sizes.map((s) => [
            {
              text: `🛒 ${s.label} (${s.stemCount}) — ${formatSom(s.price)}`,
              actionType: 'callback' as const,
              value: `pick:${product.id}:${s.id}`,
            },
          ]),
          [{text: '⬅️ Katalogga qaytish', actionType: 'callback' as const, value: 'catalog'}],
        ]);
        await sendTelegramPhoto(chatId, product.image, caption, markup);
        return;
      }
    }

    if (data.startsWith('pick:')) {
      const [, productId, sizeId] = data.split(':');
      const product = catalog.find((p) => p.id === productId);
      const size = product?.sizes.find((s) => s.id === sizeId);
      if (product && size) {
        await setBotSession(chatId, {productId, sizeId, step: 'phone'});
        await telegramApiCall('sendMessage', {
          chat_id: chatId,
          text: [
            `🌷 Tanlandi: ${product.name} (${size.label}) — ${formatSom(size.price)}`,
            '',
            '📞 Telefon raqamingizni yuboring (masalan: +998 90 123 45 67):',
          ].join('\n'),
        });
        return;
      }
    }

    const reply = await buildBotReply(data, orders.filter(o => o.telegramChatId === chatId));
    await telegramApiCall('sendMessage', {
      chat_id: chatId,
      text: reply.text,
      reply_markup: toTelegramReplyMarkup(reply.buttons),
    });
  }
}

let pollingOffset = 0;
async function startTelegramPollingIfConfigured(): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN) return;
  const me = (await telegramApiCall('getMe')) as {username?: string} | null;
  if (!me) {
    console.warn('TELEGRAM_BOT_TOKEN noto‘g‘ri yoki Telegram API javob bermadi.');
    return;
  }
  console.log(`Telegram Bot faollashtirildi: @${me.username || 'bot'}`);

  // Remove any stale webhook so long-polling receives all updates cleanly
  await telegramApiCall('deleteWebhook', {drop_pending_updates: false});

  await telegramApiCall('setMyCommands', {
    commands: [
      {command: 'start', description: 'SOFIA FLOWERS botini boshlash'},
      {command: 'katalog', description: 'Yangi gullar va buketlar katalogi'},
      {command: 'yetkazib', description: 'Yetkazib berish shartlari'},
      {command: 'buyurtmalar', description: 'Buyurtma holatini tekshirish'},
    ],
  });

  await syncTelegramMenuButton();

  const poll = async () => {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?offset=${pollingOffset}&timeout=25`
      );
      const data = (await response.json()) as {
        ok: boolean;
        result?: Array<Record<string, unknown> & {update_id: number}>;
      };
      if (data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          pollingOffset = Math.max(pollingOffset, upd.update_id + 1);
          await handleTelegramUpdate(upd);
        }
      }
    } catch {
      // Ignore transient network errors during polling
    } finally {
      setTimeout(poll, 1500);
    }
  };
  void poll();
}

export async function createAppServer() {
  const serverless = Boolean(process.env.VERCEL);
  const app = express();
  // All API routes use this wrapper, including remote storage failures.
  function route(handler: express.RequestHandler): express.RequestHandler {
    return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
  }
  app.use(express.json({limit: '1mb', verify(req,_res,buf) {
    if (req.url?.split('?')[0] !== '/api/instagram') return;
    const secret = process.env.IG_APP_SECRET;
    if (!secret) throw Error();
    const expected = Buffer.from('sha256='+createHmac('sha256',secret).update(buf).digest('hex'));
    const given = Buffer.from(String(req.headers['x-hub-signature-256']||''));
    if (given.length!==expected.length || !timingSafeEqual(given,expected)) throw Error();
    Object.assign(req,{igVerified:true});
  }}));

  // Allow Telegram WebView & auto-capture public HTTPS host if deployed or tunneled
  app.use(async (req, res, next) => {
    res.removeHeader('X-Frame-Options');
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim();
    const isTunnelHost =
      hostHeader.endsWith('.trycloudflare.com') ||
      hostHeader.endsWith('.ngrok-free.app') ||
      hostHeader.endsWith('.ngrok.io') ||
      hostHeader.endsWith('.loca.lt');
    const proto = isTunnelHost ? 'https' : rawProto;

    if (!serverless && hostHeader && !hostHeader.includes('ais-dev-') && !hostHeader.includes('localhost')) {
      const candidate = `${proto}://${hostHeader}`;
      if (isPublicHttpsUrl(candidate) && !await getSetting('miniapp_url')) {
        await setSetting('miniapp_url', candidate);
        void syncTelegramMenuButton();
      }
    }
    next();
  });

  storyRoutes(app);
  app.post('/api/admin/login', requireAdmin, (_req, res) => res.json({ok: true}));
  app.get('/api/admin/recipient', requireAdmin, route(async (_req, res) => {
    res.set('Cache-Control','private, no-store').json({subscriptions:{instagram:ig,telegram:!!bot},recipient: await getSetting('notify_recipient') || TELEGRAM_ADMIN_CHAT_ID, botConfigured: Boolean(TELEGRAM_BOT_TOKEN)});
  }));
  app.put('/api/admin/recipient', requireAdmin, route(async (req, res) => {
    const value = req.body?.recipient;
    if (typeof value !== 'string' || (value && !/^(-?\d{1,20}|@[A-Za-z0-9_]{5,32})$/.test(value)))
      return res.status(400).json({error: 'Telegram Chat ID yoki kanal nomini tekshiring.'});
    if (value && TELEGRAM_BOT_TOKEN && !await telegramApiCall('getChat', {chat_id: value}))
      return res.status(400).json({error: 'Bot bu chatni topmadi. Botda /start ni bosing va raqamli Chat ID kiriting.'});
    await setSetting('notify_recipient', value);
    res.json({recipient: value});
  }));
  app.use('/api', (req, res, next) => {
    if (serverless && !cloud.configured && !['GET', 'HEAD'].includes(req.method))
      return res.status(503).json({error: 'Saqlash uchun hostingda doimiy bazani ulang.'});
    next();
  });
  app.patch('/api/admin/products/:id', requireAdmin, route(async (req, res) => {
    const original = (await getCatalogFromDb()).find(p => p.id === req.params.id);
    if (!original) return res.status(404).json({error: 'Buket topilmadi.'});
    if (JSON.stringify(original) !== JSON.stringify(req.body?.original))
      return res.status(409).json({error: 'Buket yangilangan. Panelni qayta oching.'});
    const edit = req.body?.product;
    if (edit && edit.image !== original.image) {
      try { edit.image = await productImage(edit.image); }
      catch { return res.status(400).json({error: 'Rasm manzilini tekshiring.'}); }
    }
    const product = editedProduct(original, edit);
    if (!product) return res.status(400).json({error: 'Buket ma’lumotlarini tekshiring.'});
    if (!await saveCatalogProduct(product, original)) return res.status(409).json({error: 'Buket yangilangan.'});
    return res.json({product});
  }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/api/health', route(async (_req, res) => {
    res.json({ok: true, database: await getDbStats()});
  }));

  app.get('/api/products', route(async (_req, res) => {
    res.json({
      catalog: await getCatalogFromDb(),
      customStems: CUSTOM_STEMS,
      customWrappings: CUSTOM_WRAPPINGS,
      deliveryOptions: DELIVERY_OPTIONS,
      districts: TASHKENT_DISTRICTS,
      deliverySlots: DELIVERY_SLOTS,
    });
  }));

  app.post('/api/products', requireAdmin, route(async (req, res) => {
    const body = req.body as {
      name?: string;
      category?: string;
      subtitle?: string;
      description?: string;
      image?: string;
      price?: number;
      stemCount?: string;
      deliveryTime?: string;
      discountPercent?: number;
    };

    if (!body.name || !body.price || Number(body.price) <= 0) {
      res.status(400).json({error: 'Mahsulot nomi va narxi majburiy'});
      return;
    }

    const id = `prod-${randomUUID()}`;
    let image: string;
    try { image = await productImage(body.image?.trim() || ''); }
    catch { return res.status(400).json({error: 'Ochilgan rasmning HTTPS manzilini kiriting.'}); }
    const priceNum = Math.round(Number(body.price));
    const discountPercent = Math.max(0, Math.min(90, Math.round(Number(body.discountPercent || 0))));

    const newProduct = await createProductInDb({
      id,
      name: body.name.trim(),
      category: (body.category as any) || 'Atirgullar',
      subtitle: body.subtitle?.trim() || '',
      description: body.description?.trim() || '',
      image,
      gallery: [image],
      deliveryTime: body.deliveryTime?.trim() || '',
      featured: true,
      discountPercent,
      palette: [],
      sizes: [
        {
          id: 'standard',
          label: 'Standart',
          stemCount: body.stemCount?.trim() || '',
          price: priceNum,
        },
      ],
    });

    res.status(201).json({product: newProduct});
  }));

  app.patch('/api/products/:id/discount', requireAdmin, route(async (req, res) => {
    const {discountPercent} = req.body as {discountPercent?: number};
    const updated = await updateProductDiscountInDb(req.params.id, Number(discountPercent || 0));
    if (!updated) {
      res.status(404).json({error: 'Mahsulot topilmadi'});
      return;
    }
    res.json({product: updated});
  }));

  app.delete('/api/products/:id', requireAdmin, route(async (req, res) => {
    const deleted = await deleteProductFromDb(req.params.id);
    if (!deleted) {
      res.status(404).json({error: 'Mahsulot topilmadi'});
      return;
    }
    res.json({ok: true});
  }));

  const journalKey='admin-cash-v1';
  function journal(raw:string|null|undefined):Entry[]{return JSON.parse(raw??'[]')}
  app.get('/api/orders', requireAdmin, route(async (_req, res) => {
    const [orders,raw]=await Promise.all([getOrdersFromDb(),getSetting(journalKey)]);
    res.json({orders,entries:journal(raw)});
  }));
  app.post('/api/admin/entries',requireAdmin,route(async(req,res)=>{
    const [orders,previous]=await Promise.all([getOrdersFromDb(),getSetting(journalKey)]);
    const entries=journal(previous);
    if(entries.some(e=>e.id===req.body?.id)){res.json({entries});return}
    if(entries.length!==req.body?.version){res.sendStatus(409);return}
    const entry=validateEntry(req.body,orders,entries);
    if(!entry){res.sendStatus(422);return}
    entries.unshift(entry);
    if(!await storage.saveRewards(journalKey,previous,JSON.stringify(entries))){res.sendStatus(409);return}
    res.status(201).json({entries});
  }));

  async function verifiedAccount(req: express.Request, res: express.Response) {
    const token = req.get('authorization');
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!token?.startsWith('Bearer ')) {res.sendStatus(401); return null;}
    if (!url || !key) {res.sendStatus(503); return null;}
    const result = await fetch(new URL('/auth/v1/user', url), {headers: {authorization: token, apikey: key}});
    if (!result.ok) {res.sendStatus(result.status >= 500 ? 503 : 401); return null;}
    const user = await result.json();
    if (typeof user.id !== 'string' || !user.id) {res.sendStatus(401); return null;}
    return user.id as string;
  }
  app.get('/api/instagram',(req,res)=>{
    if (!process.env.IG_VERIFY_TOKEN || req.query['hub.verify_token']!==process.env.IG_VERIFY_TOKEN) {
      res.sendStatus(403);return;
    }
    res.type('text').send(String(req.query['hub.challenge']));
  });
  app.post('/api/instagram',route(async(req,res)=>{
    if (!(req as any).igVerified || !process.env.IG_ACCOUNT_ID) {res.sendStatus(403);return;}
    for(const entry of req.body.entry||[]) for(const event of entry.messaging||[]) {
      const code=event.message?.text?.trim();
      if (!event.message?.is_echo && event.recipient?.id===process.env.IG_ACCOUNT_ID &&
          /^SF[0-9a-f]{16}$/.test(code) && /^\d+$/.test(event.sender?.id)) {
        await setSetting('instagram-'+code,String(event.sender.id));
      }
    }
    res.sendStatus(200);
  }));
  const bot = TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_WEBHOOK_SECRET &&
    process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/,'');
  const ig = Boolean(process.env.IG_ACCOUNT_ID && process.env.IG_ACCESS_TOKEN &&
    process.env.IG_VERIFY_TOKEN && process.env.IG_APP_SECRET);
  const challenge = (id:string, slot:number) => 'SF'+createHmac('sha256',
    process.env.IG_APP_SECRET || TELEGRAM_BOT_TOKEN || 'disabled').update(id+':'+slot).digest('hex').slice(0,16);
  async function follows(network:string, sender:string) {
    if (network==='telegram' && bot) {
      const response=await fetch('https://api.telegram.org/bot'+TELEGRAM_BOT_TOKEN+'/getChatMember',{
        method:'POST',headers:{'Content-Type':'application/json'},
        cache:'no-store',signal:AbortSignal.timeout(5000),
        body:JSON.stringify({chat_id:'@sofia_flowerss',user_id:Number(sender)})});
      if (!response.ok) throw Error();
      const data=await response.json();
      if(data.ok!==true)throw Error('Telegram unavailable');
      return telegramMember(data.result,sender);
    }
    if(network==='instagram' && ig) {
      const response=await fetch('https://graph.instagram.com/'+(process.env.IG_API_VERSION||'v23.0')+'/'+sender+'?fields=is_user_follow_business',{
        headers:{Authorization:'Bearer '+process.env.IG_ACCESS_TOKEN},cache:'no-store',signal:AbortSignal.timeout(5000)});
      if (!response.ok) throw Error();
      const state=(await response.json()).is_user_follow_business;
      if (typeof state!=='boolean') throw Error();
      return state;
    }
    throw Error('Verification unavailable');
  }
  async function checkedRewards(key:string,link?:Network) {
    const id=key.slice('promo-'.length);
    for(let attempt=0;attempt<3;attempt++){
      const previous=await getSetting(key);
      const r=readRewards(previous);
      let linked=false;
      if(link&&!r.linked?.[link]&&(link==='telegram'?bot:ig)){
        const slot=Math.floor(Date.now()/600000);
        const sender=await getSetting(link+'-'+challenge(id,slot))||await getSetting(link+'-'+challenge(id,slot-1));
        if(sender&&/^\d+$/.test(sender)&&await follows(link,sender)){
          const k='owner-'+link+'-'+sender;
          if(await getSetting(k)===id || await storage.saveRewards(k,null,id)){
            r.linked={...r.linked,[link]:sender};
            linked=true;
          }
        }
      }
      const {changed,pending}=await verifySubscriptions(r,id,async k=>getSetting(k),follows);
      if(!changed&&!linked)return {previous,r,pending};
      const next=JSON.stringify(r);
      if(await storage.saveRewards(key,previous,next))return {previous:next,r,pending};
    }
    throw Error('Bonus o‘zgardi');
  }
  function balance(r: Rewards) {
    return r.game + (r.instagram ? 20000 : 0) + (r.telegram ? 20000 : 0);
  }
  app.post('/api/rewards', route(async (req,res) => {
    res.set('Cache-Control','private, no-store');
    const id = await verifiedAccount(req,res);
    if (!id) return;
    const key = 'promo-' + id;
    const {action, run, frames, taps} = req.body || {};
    const link=action==='status'&&(req.body.link==='instagram'||req.body.link==='telegram')?req.body.link:undefined;
    const {previous,r,pending}=await checkedRewards(key,link);
    const slot=Math.floor(Date.now()/600000);
    const before = balance(r);
    if (action === 'instagram' || action === 'telegram') {
      const code=req.body.code;
      if (![challenge(id,slot),challenge(id,slot-1)].includes(code)) {res.sendStatus(410);return;}
      const sender=await getSetting(action+'-'+code);
      if (!sender || !await follows(action,sender)) {res.sendStatus(422);return;}
      if(r.linked?.[action as Network]&&r.linked[action as Network]!==sender){res.sendStatus(409);return;}
      const ownerKey='owner-'+action+'-'+sender;
      if (await getSetting(ownerKey)!==id && !await storage.saveRewards(ownerKey,null,id)) {
        res.sendStatus(409);return;
      }
      r.linked={...r.linked,[action]:sender};
      r[action] = true;
    } else if (action === 'start') {
      r.run = {id:randomUUID(), seed:parseInt(randomUUID().slice(0,8),16), start:Date.now()};
    } else if (action === 'finish' && r.run && r.run.id === run) {
      const score = replay(r.run.seed,frames,taps,Date.now()-r.run.start);
      if (score === null) {res.sendStatus(400); return;}
      award(r,score);
      delete r.run;
    } else if (action !== 'status') {res.sendStatus(409); return;}
    if (action !== 'status' && !await storage.saveRewards(key,previous,JSON.stringify(r))) {
      res.sendStatus(409); return;
    }
    res.json({...r,connected:Object.keys(r.linked||{}),pending,debits:undefined,linked:undefined,discountCount:available(r).length,bot:bot||null,ig,code:challenge(id,slot),added:balance(r)-before});
  }));
  app.get('/api/account', route(async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const accountId = await verifiedAccount(req, res);
    if (!accountId) return;
    const allOrders=await getOrdersFromDb();
    const referrals=referralPoints(allOrders,accountId);
    const paid=paidByOrder(journal(await getSetting(journalKey)));
    const orders = allOrders.filter(order => order.accountId === accountId)
      .map(({id,orderNumber,status,subtotal,total,deliveryMethodId,deliverySlot}) => ({orderNumber,status,total,
        pickup:deliveryMethodId==='pickup',slot:deliverySlot,paid:paid.get(id)??0,
        points: status === 'Yetkazib berildi' ? earnedPoints(subtotal) : 0}));
    const {r}=await checkedRewards("promo-" + accountId);
    const funds=wallet(r,allOrders,accountId,referrals);
    res.json({orders,referrals,invite:inviteCode(accountId),gamePoints:r.game,nextBonus:r.resetAt,
      points:funds.points,social:funds.instagram+funds.telegram,used:funds.used});
  }));

  // Only the unguessable receipt ID returned to the ordering browser can resolve this status.
  app.post('/api/order-progress',route(async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    const id=req.body?.id;
    if(typeof id!=='string'||!/^ord-[a-f0-9-]{36}$/.test(id)){res.sendStatus(404);return}
    const order=(await getOrdersFromDb()).find(o=>o.id===id);
    if(!order){res.sendStatus(404);return}
    res.json({status:order.status});
  }));
  app.post('/api/orders', route(async (req, res) => {
    const body = req.body as Partial<FlowerOrder> & {pointsToUse?:number;socialDiscount?: number; items?: OrderItemRecord[]};

    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const pickup=String(body.deliveryMethodId || '').trim()==='pickup';
    const district = pickup?'SOFIA FLOWERS':String(body.district || '').trim();
    const address = pickup?'Do‘kondan olib ketish':String(body.address || '').trim();
    const deliverySlot = String(body.deliverySlot || DELIVERY_SLOTS[0]).trim();
    const deliveryMethodId = String(body.deliveryMethodId || 'standard-center').trim();
    const paymentMethod =
      body.paymentMethod === 'Click / Payme'
        ? body.paymentMethod
        : pickup?'Naqd (do‘konda)':'Naqd (Kuryerga)';
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || !address || items.length === 0) {
      res.status(400).json({
        error: "Iltimos, ism, telefon raqami, yetkazib berish manzili va kamida bitta buketni kiriting.",
      });
      return;
    }

    const accountId = req.get('authorization') ? await verifiedAccount(req, res) : undefined;
    if (accountId === null) return;
    const catalog = (await getCatalogFromDb()).map(storefrontProduct);
    const sanitizedItems: OrderItemRecord[] = [];
    for (const item of items) {
      const product = catalog.find(p => p.id === item?.productId);
      const size = product?.sizes.find(s => item.variantLabel === s.label + ' (' + s.stemCount + ')');
      if (!product || !size || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 50 || size.price !== item.unitPrice) {
        res.status(400).json({error: 'Mahsulot narxi yoki miqdori o‘zgargan. Buketni savatga qayta qo‘shing.'});
        return;
      }
      sanitizedItems.push({productId: product.id, name: product.name, image: product.image, variantLabel: item.variantLabel,
        quantity: item.quantity, unitPrice: size.price});
    }

    const subtotal = sanitizedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const deliveryOption =
      DELIVERY_OPTIONS.find((opt) => opt.id === deliveryMethodId) || DELIVERY_OPTIONS[0];
    const qualifiesFreeDelivery = subtotal >= 600000 && deliveryOption.id === 'standard-center';
    const deliveryPrice = qualifiesFreeDelivery ? 0 : deliveryOption.price;
    const discount=body.pointsToUse??0;
    if(body.socialDiscount || !Number.isSafeInteger(discount)||discount<0||discount>subtotal|| (discount>0&&!accountId)){
      res.status(409).json({error:'Bonus o‘zgardi. Savatni qayta tekshiring.'});return;
    }
    const key='promo-'+accountId;
    const {previous,r:rewards}=discount&&accountId?await checkedRewards(key):{previous:null,r:readRewards(null)};
    const total = subtotal - discount + deliveryPrice;

    const orderNumber = await getNextOrderNumber();

    const newOrder: FlowerOrder = {
      id: `ord-${randomUUID()}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      status: 'Qabul qilindi',
      accountId,
      referral:accountId && typeof body.referral==='string' && /^[a-f0-9]{32}$/.test(body.referral)
        && body.referral!==inviteCode(accountId) ? body.referral : undefined,
      customerName: customerName.slice(0, 80),
      customerPhone: customerPhone.slice(0, 40),
      recipientName: body.recipientName ? String(body.recipientName).trim().slice(0, 80) : undefined,
      recipientPhone: body.recipientPhone ? String(body.recipientPhone).trim().slice(0, 40) : undefined,
      isSurprise: Boolean(body.isSurprise),
      district: district || TASHKENT_DISTRICTS[0],
      address: address.slice(0, 200),
      deliverySlot,
      deliveryMethodId: deliveryOption.id,
      deliveryMethodTitle: deliveryOption.title,
      deliveryPrice,
      paymentMethod:total===0?'Ball bilan':paymentMethod,
      cardMessage: String(body.cardMessage || '').trim().slice(0, 280),
      telegramUsername: body.telegramUsername
        ? String(body.telegramUsername).trim().slice(0, 60)
        : undefined,
      telegramChatId:
        typeof body.telegramChatId === 'number' && Number.isFinite(body.telegramChatId)
          ? body.telegramChatId
          : undefined,
      items: sanitizedItems,
      subtotal: subtotal - discount,
      total,
    };

    if(discount&&accountId){
      const orders=await getOrdersFromDb();
      const debit=allocate(wallet(rewards,orders,accountId,referralPoints(orders,accountId)),discount,subtotal);
      if(!debit){res.status(409).json({error:'Bonus o‘zgardi. Savatni qayta tekshiring.'});return;}
      rewards.debits={...rewards.debits,[newOrder.id]:debit};
    }
    const reserved=JSON.stringify(rewards);
    if (discount && !await storage.saveRewards(key,previous,reserved)) {
      res.status(409).json({error:'Bonus o‘zgardi. Savatni qayta tekshiring.'});
      return;
    }
    try {
      await insertOrderToDb(newOrder);
    } catch (error) {
      if (discount && !(await getOrdersFromDb()).some(o=>o.id===newOrder.id)) {
        await storage.saveRewards(key,reserved,previous??'{"game":0}');
      }
      throw error;
    }

    // Send live Telegram notifications if bot token is configured
    const summaryLines = [
      `🌸 Yangi buyurtma #${newOrder.orderNumber}`,
      `Mijoz: ${newOrder.customerName} (${newOrder.customerPhone})`,
      `Manzil: ${newOrder.district}, ${newOrder.address}`,
      `Yetkazish: ${newOrder.deliveryMethodTitle} · ${newOrder.deliverySlot}`,
      '',
      ...newOrder.items.map(
        (it) => `• ${it.name} (${it.variantLabel}) × ${it.quantity} — ${formatSom(it.unitPrice * it.quantity)}`
      ),
      '',
      ...(discount ? [`Ball bilan to‘landi: −${formatSom(discount)}`] : []),
      `Jami to‘lov: ${formatSom(newOrder.total)} (${newOrder.paymentMethod})`,
    ];
    if (newOrder.cardMessage) {
      summaryLines.push(`💌 Tabriknoma: "${newOrder.cardMessage}"`);
    }

    const recipient = await getSetting('notify_recipient') || TELEGRAM_ADMIN_CHAT_ID;
    if (TELEGRAM_BOT_TOKEN && recipient) {
      await telegramApiCall('sendMessage', {
        chat_id: recipient,
        text: summaryLines.join('\n'),
      });
    }
    if (TELEGRAM_BOT_TOKEN && newOrder.telegramChatId) {
      await telegramApiCall('sendMessage', {
        chat_id: newOrder.telegramChatId,
        text: `✅ Buyurtmangiz #${newOrder.orderNumber} qabul qilindi!\nFloristlarimiz gullarni tayyorlashni boshlashdi.\n\nJami: ${formatSom(newOrder.total)}`,
      });
    }

    res.status(201).json({order: newOrder});
  }));

  app.patch('/api/orders/:id/status', requireAdmin, route(async (req, res) => {
    const {id} = req.params;
    const nextStatus = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(nextStatus)) {
      res.status(400).json({error: "Noto‘g‘ri buyurtma holati."});
      return;
    }

    if(nextStatus==='Bekor qilindi' && req.body.confirmCancel!==true){
      res.status(400).json({error:'Bekor qilishni tasdiqlang.'});return;
    }
    const updatedOrder = await updateOrderStatusInDb(id, nextStatus);
    if (!updatedOrder) {
      res.status(404).json({error: 'Buyurtma topilmadi.'});
      return;
    }

    if (TELEGRAM_BOT_TOKEN && updatedOrder.telegramChatId) {
      await telegramApiCall('sendMessage', {
        chat_id: updatedOrder.telegramChatId,
        text: `🌿 Buyurtma #${updatedOrder.orderNumber} holati yangilandi:\nYangi holat: ${nextStatus}`,
      });
    }

    res.json({order: updatedOrder});
  }));

  app.get('/api/bot/status', requireAdmin, route(async (_req, res) => {
    let botUsername: string | null = null;
    if (TELEGRAM_BOT_TOKEN) {
      const me = (await telegramApiCall('getMe')) as {username?: string} | null;
      botUsername = me?.username || null;
    }
    const activeUrl = await getActiveMiniAppUrl();
    res.json({
      configured: Boolean(TELEGRAM_BOT_TOKEN && botUsername),
      botUsername,
      miniAppUrl: activeUrl,
      isPrivateDevUrl: !isPublicHttpsUrl(activeUrl),
      webhookUrl: `${activeUrl}/api/telegram/webhook`,
      database: await getDbStats(),
      botFatherCommands: [
        'start - Gul do‘koni va Mini-ilovani ochish',
        'katalog - Yangi buketlar katalogi',
        'yetkazib - Yetkazib berish shartlari va narxlari',
        'buyurtmalar - Faol buyurtma holatini tekshirish',
      ],
    });
  }));

  app.post('/api/bot/miniapp-url', requireAdmin, route(async (req, res) => {
    const rawUrl = String(req.body?.url || '').trim().replace(/\/$/, '');
    if (!isPublicHttpsUrl(rawUrl)) {
      res.status(400).json({
        error:
          "Iltimos, hamma uchun ochiq HTTPS havola kiriting (masalan, Deploy qilingan Cloud Run yoki ngrok/cloudflare https havolasi; ais-dev-* va localhost ishlamaydi).",
      });
      return;
    }
    await setSetting('miniapp_url', rawUrl);
    await syncTelegramMenuButton();
    res.json({ok: true, miniAppUrl: rawUrl});
  }));

  app.post('/api/bot/simulate', requireAdmin, route(async (req, res) => {
    const command = String(req.body?.command || '/start');
    const orders = await getOrdersFromDb();
    const reply = await buildBotReply(command, orders);
    res.json({reply});
  }));

  app.post('/api/telegram/webhook', route(async (req, res) => {
    if ((!process.env.TELEGRAM_WEBHOOK_SECRET ||
        req.get('X-Telegram-Bot-Api-Secret-Token') !== process.env.TELEGRAM_WEBHOOK_SECRET))
      return res.sendStatus(403);
    if (req.body && typeof req.body === 'object') {
      const change=req.body.chat_member;
      if (change) {
        const member=change.new_chat_member;
        if (bot && process.env.TELEGRAM_WEBHOOK_SECRET &&
            req.get('X-Telegram-Bot-Api-Secret-Token')===process.env.TELEGRAM_WEBHOOK_SECRET &&
            change.chat?.username?.toLowerCase()==='sofia_flowerss' &&
            (['left','kicked'].includes(member?.status) || (member?.status==='restricted' && !member.is_member))) {
          const sender=String(member.user.id);
          const owner=await getSetting('owner-telegram-'+sender);
          if (owner) {
            const key='promo-'+owner;
            for(let i=0;i<4;i++){
              const previous=await getSetting(key);
              const state=readRewards(previous);
              if(!state.telegram || state.linked?.telegram!==sender) break;
              state.telegram=false;
              if(await storage.saveRewards(key,previous,JSON.stringify(state))) break;
              if(i===3) throw Error('Retry membership event');
            }
          }
        }
      } else await handleTelegramUpdate(req.body as Record<string, unknown>);
    }
    res.json({ok: true});
  }));

  app.use('/api', ((err, _req, res, _next) => {
    res.status(503).json({error: 'Saqlash xizmati bilan aloqa yo‘q. Keyinroq qayta urinib ko‘ring.'});
  }) as express.ErrorRequestHandler);
  if (!process.env.VERCEL) void startTelegramPollingIfConfigured();
  return app;
}
