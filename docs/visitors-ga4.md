# «Tashriflar» paneli — Google Analytics 4 dan haqiqiy raqamlar

Bosh sahifadagi «Tashriflar» paneli (jami / yil / oy / kun) raqamlarni `https://liting.uz/visitors.php` dan oladi.
Bu fayl loyihada (`public/visitors.php`) turadi va `npm run build` bilan `build/` ga tushadi, ya'ni oddiy deploy bilan
`public_html` ga yuklanadi. Uni qo'lda yaratish shart emas.

Faylning o'zida maxfiy narsa yo'q. Google kaliti va sozlamalar **`public_html` dan tashqarida**, uning yonidagi
`liting-ga` papkasida turadi. Brauzer u yerni ocha olmaydi, kalit git'ga ham tushmaydi.

Sozlanmaguncha (yoki Google javob bermasa) panel eski statik raqamlarni ko'rsatadi, sayt buzilmaydi.

---

## 1. Hostingda PHP ishlashini tekshirish

Yangi build yuklangach brauzerda `https://liting.uz/visitors.php` ni oching:

- `{"error":"not configured"}` chiqsa, PHP ishlayapti, keyingi qadamlarga o'ting;
- fayl yuklab olinsa yoki PHP kodi matn bo'lib ko'rinsa, PHP o'chiq: DirectAdmin → **Domain Setup** (yoki
  **PHP Version Selector**) da liting.uz uchun PHP 7.4+ ni yoqing; `openssl` va `curl` kengaytmalari yoqilgan bo'lsin
  (odatda yoqilgan bo'ladi).

## 2. Google Cloud: loyiha va API

1. https://console.cloud.google.com ga GA4 ulangan Google akkaunt bilan kiring.
2. Yuqoridagi loyiha tanlagichdan → **New project** → nomi masalan `liting-analytics` → **Create**.
3. Shu loyiha tanlangan holda: **APIs & Services → Library** → «Google Analytics Data API» ni toping → **Enable**.

## 3. Service account va JSON kalit

1. **IAM & Admin → Service Accounts → Create service account**.
2. Nomi: `liting-visitors` → **Create and continue**. Rol berish shart emas → **Done**.
3. Yaratilgan hisobni oching → **Keys** → **Add key → Create new key → JSON → Create**.
   Kompyuteringizga `.json` fayl yuklanadi — bu kalit, uni hech kimga yubormang va git'ga qo'shmang.
4. Hisobning e-mail manzilini nusxalab oling (`liting-visitors@...iam.gserviceaccount.com` ko'rinishida).

## 4. GA4: service account'ga ko'rish huquqi va Property ID

1. https://analytics.google.com → chap pastda **Admin** (tishli g'ildirak).
2. **Property** ustunida → **Property access management** → **+** → **Add users**.
3. E-mail: 3-qadamdagi service account manzili, rol: **Viewer**, «Notify new users» belgisini olib tashlang → **Add**.
4. **Property details** (Property settings) → **Property ID** ni nusxalang (faqat raqam, masalan `412345678`;
   bu `G-VMJE0WDBQ5` emas).

## 5. Hostingda `liting-ga` papkasi

DirectAdmin → **File Manager** → `domains/liting.uz/` (ichida `public_html` turgan papka):

1. **Create folder** → `liting-ga`.
2. `liting-ga` ichiga 3-qadamdagi JSON faylni yuklang va nomini `service-account.json` qiling.
3. `liting-ga` ichida yangi fayl `config.php` yarating va quyidagini qo'ying (`property` ga o'z raqamingizni yozing):

   ```php
   <?php return [
       'property'   => '412345678',
       'key'        => __DIR__ . '/service-account.json',
       'since'      => '2015-08-14',
       'base_total' => 0,
       'ttl'        => 3600,
   ];
   ```

4. Ruxsatlar: papka `liting-ga` — `755` (PHP unga kesh faylini yozadi), `config.php` va `service-account.json` — `640`.

Natijada:

```
domains/liting.uz/
  public_html/
    visitors.php
  liting-ga/
    config.php
    service-account.json
    visitors-cache.json   ← birinchi so'rovda o'zi paydo bo'ladi
```

## 6. Tekshirish

`https://liting.uz/visitors.php` ni oching. Shunga o'xshash javob chiqishi kerak:

```json
{"total":18420,"year":5310,"month":412,"day":37,"updated":"2026-12-09T14:00:00+05:00"}
```

Bosh sahifadagi panel ostida «Google Analytics · yangilangan 09.12.2026, 14:00» qatori paydo bo'ladi.
Raqamlar soatiga bir marta yangilanadi (`ttl`). Kun, oy va yil Toshkent vaqti bilan hisoblanadi.
Ko'rsatkich — tashriflar (GA4 «sessions», botlar chiqarib tashlangan).

## 7. «Jami» haqida (`base_total`)

GA4 tashriflarni faqat u saytga ulangan kundan sanaydi. Avval `visitors.php` dagi `total` ni ko'ring:

- agar u eski saytdagi «jami»dan (15 930) katta yoki unga yaqin bo'lsa, `base_total` ni `0` qoldiring;
- agar GA4 yaqinda ulangan va son kichik bo'lsa, ungacha bo'lgan eski hisobni `base_total` ga yozing
  (masalan `15930`). Shunda «jami» = eski hisob + GA4.

## 8. Muqobil: service account o'rniga Google akkaunt (OAuth)

GA4 service account'ni qo'shmasa («Этот адрес электронной почты не соответствует аккаунту Google»), `visitors.php`
GA4'ga resurs Administratori bo'lgan Google akkaunt nomidan, faqat o'qish huquqi bilan murojaat qiladi.

1. Google Cloud (`liting-analytics`) → **APIs & Services → OAuth consent screen** (Google Auth Platform):
   - **Get started**: App name `liting visitors`, User support email — o'sha akkaunt, Audience **External**,
     Contact email — o'sha akkaunt → **Create**.
   - **Audience** → **Publish app** → **Confirm**. Holati **In production** bo'lishi shart: «Testing» da token
     7 kundan keyin o'chadi va hisoblagich to'xtaydi.
2. **Clients** → **Create client** → Application type **Web application**, Name `visitors`,
   **Authorized redirect URIs** → `https://developers.google.com/oauthplayground` → **Create**.
   Client ID va Client secret'ni nusxalang (secret faqat shu oynada to'liq ko'rinadi).
3. https://developers.google.com/oauthplayground ni oching:
   - o'ng yuqoridagi ⚙ → **Use your own OAuth credentials** belgisi → Client ID va secret'ni qo'ying → **Close**;
   - chapdagi maydonga `https://www.googleapis.com/auth/analytics.readonly` yozing → **Authorize APIs**;
   - GA4 Administratori bo'lgan akkauntni tanlang; «Google hasn't verified this app» chiqsa — **Advanced** →
     **Go to liting visitors (unsafe)** → **Continue** (bu sizning o'z ilovangiz);
   - **Exchange authorization code for tokens** → **Refresh token** qiymatini nusxalang.
4. `liting-ga/config.php` ga `'oauth'` qo'shing (`'key'` qatori qolishi mumkin, ishlatilmaydi):

   ```php
   <?php return [
       'property'   => '350928973',
       'oauth'      => [
           'client_id'     => '…apps.googleusercontent.com',
           'client_secret' => '…',
           'refresh_token' => '1//…',
       ],
       'since'      => '2015-08-14',
       'base_total' => 0,
       'ttl'        => 3600,
   ];
   ```

5. Yangi `visitors.php` ni `public_html` ga yuklang (yoki build bilan) va 6-qadamdagidek tekshiring.

Client secret va refresh token — parol kabi: faqat `config.php` da (640), git'ga, chatga yoki `public_html` ga
qo'ymang. Bekor qilish: https://myaccount.google.com/permissions → `liting visitors` → **Remove access**.
Error log'da `oauth token 400 ... invalid_grant` — token bekor qilingan yoki ilova «Testing» da qolgan:
3-qadamni takrorlab yangi token oling.

## Muammo bo'lsa

- `{"error":"not configured"}`: `liting-ga/config.php` topilmadi. Papka `public_html` bilan **yonma-yon**
  turganini va nomi to'g'riligini tekshiring.
- `{"error":"unavailable"}`: Google bilan bog'lanib bo'lmadi. Sababi DirectAdmin → **Error log** da
  `visitors.php:` bilan boshlanadi:
  - `bad service account key` — JSON fayl nomi/joyi noto'g'ri;
  - `token 400 ... invalid_grant` — kalit o'chirilgan yoki server soati noto'g'ri;
  - `runReport 403` — 4-qadam (Viewer huquqi) yoki 2-qadam (API yoqilmagan) bajarilmagan;
  - `runReport 400` — Property ID noto'g'ri;
  - `cannot write cache` — `liting-ga` papkasiga yozish ruxsati yo'q (755).
- Kalit begona qo'lga tushsa: Google Cloud → Service account → **Keys** dan uni o'chiring va yangisini yarating.

Lokal serverlarda (`npm start`, `npm run preview`) PHP ishlamaydi: `vite.config.js` `/visitors.php` so'rovini jonli
`https://liting.uz/visitors.php` ga uzatadi (proxy), shuning uchun panel localhost'da ham haqiqiy sonlarni ko'rsatadi.
Internet bo'lmasa yoki liting.uz javob bermasa — eski statik raqamlar.
