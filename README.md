# CCIRIK

Türkiye odaklı demo e-ticaret. Stripe test ödeme, sipariş timeline, kargo takip no, admin panel.

## Kurulum

```bash
npm install
npm run db:setup
npm run dev
```

`.env` içinde Neon `DATABASE_URL`, Stripe test key'leri ve (opsiyonel) `RESEND_API_KEY` olmalı.

## Hesaplar

- Mağaza: http://localhost:3000
- Admin: http://localhost:3000/admin  
  - `celil.cirik.7@gmail.com` / (seed şifresi)

## Ödeme (test)

Kart: `4242 4242 4242 4242` · herhangi SKT/CVC

Webhook opsiyonel; success sayfası Stripe session'ı doğrulayıp siparişi tamamlar.

## E-posta

`RESEND_API_KEY` yoksa sipariş/kargo mailleri konsola yazılır. Key ekleyince gerçek mail gider.
