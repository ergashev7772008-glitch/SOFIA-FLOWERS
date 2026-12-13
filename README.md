# SOFIA FLOWERS

Next.js vitrinasini va Node.js (Express) API xizmatini ishga tushirish uchun Node.js 24, `npm ci` va `npm run dev` ishlatiladi. Production uchun `npm run build` va `npm start`.

### Mijoz kabinetini ulash

Supabase Auth loyihasida Google va Phone provayderlarini yoqing. Google OAuth klientini va SMS yuborish xizmatini sozlang. Google OAuth klientida Supabase ko‘rsatgan callback URL, Supabase redirect ro‘yxatida esa saytning `/?kabinet=1` manzili bo‘lsin. `.env.local` yoki hostingda `NEXT_PUBLIC_SUPABASE_URL` va `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public/anon kalit) qiymatlarini o‘rnating va qayta build qiling.

Kabinetga kirgan mijoz yetkazilgan buyurtmasidagi chegirmadan keyingi gullar qiymatining 10 foizini ball sifatida ko‘radi. Yetkazish to‘lovi hisobga kirmaydi. Admin buyurtma holatini qayta saqlasa, ball ikki marta qo‘shilmaydi.

### Hosting va admin panel

Yopiq Vercel Blob ombori loyihaga ulanganda server avtomatik ravishda
`BLOB_READ_WRITE_TOKEN` orqali katalog va buyurtmalarni saqlaydi.

Muqobil usul sifatida Vercel loyihasida Upstash Redis bazasini Production muhitiga ulang.
Server integratsiya bergan `UPSTASH_REDIS_REST_URL` va
`UPSTASH_REDIS_REST_TOKEN` qiymatlarini o‘qiydi. `KV_REST_API_URL` va
`KV_REST_API_TOKEN` nomlari ham qo‘llanadi. Ulagach qayta deploy qiling.
`/api/health` dagi `database.connected` baza sozlanganini bildiradi.
Lokal Node.js server o‘zining SQLite bazasidan foydalanadi.

Panelni ochish uchun do‘kon sarlavhasini ketma-ket besh marta bosing.
Kirish kodini almashtirish uchun serverda `ADMIN_PASSWORD` o‘rnating.
