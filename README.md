# QurilishBozor

Qurilish materiallari uchun ko'p tilli onlayn do'kon. Ilova React, TypeScript va Vite bilan qurilgan; Supabase backend ixtiyoriy, backend sozlanmaganda demo ma'lumotlari brauzerda saqlanadi.

## Ishga tushirish

Talablar: Node.js va npm.

```bash
npm ci
```

Mahalliy sozlamalar kerak bo'lsa, `.env.example` faylidan `.env` yarating va faqat ommaviy frontend qiymatlarini kiriting:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_GOOGLE_MAPS_API_KEY=
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

So'ng ishlab chiqish serverini ishga tushiring:

```bash
npm run dev
```

## Tekshiruv va build

```bash
npm run typecheck
npm run lint
npm run build
```

Build natijasi `dist/` papkasida hosil bo'ladi. Netlify sozlamalari (`npm run build`, `dist`) `netlify.toml` faylida ko'rsatilgan.

## Supabase va deploy

Supabase loyihasini ulash, migratsiyalarni qo'llash va Edge Functions'ni deploy qilish bo'yicha ko'rsatmalar:

- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)
- [BACKEND_SETUP.md](./BACKEND_SETUP.md)
- [PAYMENTS_SETUP.md](./PAYMENTS_SETUP.md)
- [MASTER_SETUP.md](./MASTER_SETUP.md)

Frontend sozlamalari uchun faqat `VITE_` prefiksli ommaviy kalitlardan foydalaning. `service_role` kaliti, to'lov/SMS maxfiy kalitlari va boshqa server sirlarini repozitoriyga yoki frontend `.env` fayliga qo'shmang; ularni Supabase Edge Function secrets ichida saqlang.

## GitHub'ga joylash

GitHub'da bo'sh repozitoriy yarating, so'ng loyiha papkasida quyidagilarni bajaring:

```bash
git add .
git commit -m "Prepare QurilishBozor project"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

`.gitignore` lokal `.env` fayllari, `node_modules`, build natijalari va mahalliy vositalar holatini Git'ga qo'shmaydi.
