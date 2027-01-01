# To‘lov tizimini yagona bank hisob raqamiga ulash qo‘llanmasi — QurilishBozor

Ushbu ilova **Uzum Market** kabi **bitta rasmiy yuridik bank hisob raqamiga** (MChJ yoki YaTT hujjatlari bilan ochilgan 20 xonali `H/r`) barcha to‘lovlarni (**Payme, Click, Uzum Bank, B2B pul o‘tkazish**) qabul qilish uchun tayyorlangan.

---

## 1-qadam: Bankda rasmiy hisob raqami ochish
1. `my.gov.uz` yoki Davlat xizmatlari markazi orqali **MChJ** (yoki **YaTT**) oching.
2. Bankda (masalan: Kapitalbank, Ipak Yo‘li, Agrobank, Xalq Banki, TBC/Uzum) asosiy **20 xonali so‘m hisob raqami (`H/r`)** oching.
3. Quyidagi rekvizitlarni oling:
   - **Yuridik nomi** (masalan: `"QURILISHBOZOR" MChJ`)
   - **Bank nomi** va filiali
   - **Hisob raqami (`H/r`, 20 raqam)**
   - **MFO (5 raqam)**
   - **STIR / INN (9 raqam)**
   - **OKED (5 raqam)**

---

## 2-qadam: Payme / Click / Uzum Business shartnomasi
O‘sha **bitta** bank hisob raqamingiz bilan quyidagi to‘lov provayderlarida biznes-akkaunt oching:
- **Payme Business:** https://business.payme.uz → `Merchant ID` + `Secret Key`
- **Click Business:** https://merchant.click.uz → `Merchant ID` + `Service ID` + `Secret Key`
- **Uzum Business / Uzum Bank:** https://business.uzum.uz → `Merchant ID` + `Terminal ID` + `Secret Key`

> **MUHIM XAVFSIZLIK:** `Secret Key` larni **hech qachon** frontend (`src/` yoki `.env`) ga yozmang! Faqat Supabase Edge Function secrets ichida saqlanadi.

---

## 3-qadam: Saytga kiritish (Admin Panel)
1. **Admin Panel (`#/admin`) → Sozlamalar** bo‘limiga kiring.
2. **Yagona Bank Hisob Raqami va To‘lov Shlyuzlari** bo‘limiga:
   - Yuridik nomi, Bank nomi, 20 xonali H/r, MFO, STIR, OKED kiriting.
   - Faqat **ochiq (public)** `Payme Merchant ID`, `Click Merchant ID`, `Click Service ID`, `Uzum Merchant ID` ni kiriting.
   - Rejimni `test` dan `live` ga o‘tkazing va **Saqlash** tugmasini bosing.

---

## 4-qadam: Backend Webhook (Supabase Edge Functions)
Server tomonida to‘lovni tekshirish va buyurtmani avtomatik `paid` qilish uchun tayyor fayllar:
- `supabase/functions/payme-webhook/index.ts`
- `supabase/functions/click-webhook/index.ts`

Terminalda joylash (Supabase CLI bilan):
```bash
supabase secrets set PAYME_SECRET_KEY=sizning_payme_maxfiy_kalitingiz
supabase secrets set CLICK_SECRET_KEY=sizning_click_maxfiy_kalitingiz
supabase functions deploy payme-webhook
supabase functions deploy click-webhook
```
So‘ngra Payme/Click biznes kabinetiga webhook manzilini kiriting:
- `https://<PROJECT-REF>.supabase.co/functions/v1/payme-webhook`
- `https://<PROJECT-REF>.supabase.co/functions/v1/click-webhook`

---

## 5-qadam: Pul aylanmasi (Single Settlement)
- Mijoz Payme, Click, Uzum yoki B2B pul o‘tkazish orqali to‘laganda barcha mablag‘ **sizning bitta asosiy bank hisob raqamingizga (`H/r`)** tushadi.
- **Admin** va **Boss** panellarida har bir sotuvchining komissiyasi va sof ulushi avtomatik hisoblanadi (`To‘lov va komissiya` / `Sotuvchilar samaradorligi`).
