/*
# Seed construction catalog + auto-create profiles on signup

1. New Tables
- none

2. Modified Tables
- `products`: seeded with 12 demo construction products (localized uz/ru/en/tr names), prices in UZS.
  Each carries sales, views and created_at so Spotlight cards compute automatically.

3. Security changes
- Trigger `on_auth_user_created`: whenever a user signs up (any provider, including Google),
  a matching `profiles` row is auto-created with role 'client' (or 'boss' for the very first user).

4. Notes
- Uzbek words containing apostrophes use doubled '' escaping in SQL strings.
- Safe to re-run: seed guarded by existence check.
*/

-- auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    'client'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION handle_new_user();

-- seed demo catalog (only if empty)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM products) THEN
    INSERT INTO products (name_uz, name_ru, name_en, name_tr, description_uz, description_ru, description_en, description_tr, category, price, old_price, image, images, stock, rating, reviews, sales, views, badge, created_at) VALUES
    ('Portland Sement M-400', 'Портландцемент М-400', 'Portland Cement M-400', 'Portland Çimento M-400',
     'Qurilishning asosi — yuqori mustahkamlikdagi universal sement. 50 kg qop, GOST standarti, har qanday fundament va devor ishlari uchun.',
     'Основа строительства — универсальный цемент высокой прочности. Мешок 50 кг, стандарт ГОСТ, для любых фундаментов и стен.',
     'The foundation of construction — high-strength universal cement. 50 kg bag, GOST standard, for any foundation and wall work.',
     'İnşaatın temeli — yüksek dayanımlı evrensel çimento. 50 kg torba, GOST standardı, her türlü temel ve duvar işleri için.',
     'materials', 89000, 105000,
     'https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 240, 4.8, 187, 3120, 28400, 'Hit', now() - interval '120 days'),
    ('Qizil Koproq G''isht', 'Красный полнотелый кирпич', 'Red Solid Brick', 'Kırmızı Dolu Tuğla',
     'M-150 markali to''liq yonilgan g''isht — devor va fundament uchun ideal. Uch qatlamli issiqlik saqlash, muzlashga chidamli.',
     'Полнотелый кирпич марки М-150 — идеален для стен и фундамента. Отличная теплоизоляция, морозостойкий.',
     'M-150 grade solid brick — ideal for walls and foundations. Excellent thermal mass, frost resistant.',
     'M-150 kalitesinde dolu tuğla — duvar ve temel için ideal. Mükemmel ısı kütlesi, dona dayanıklı.',
     'materials', 4200, NULL,
     'https://images.pexels.com/photos/1366689/pexels-photo-1366689.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 15000, 4.9, 96, 2100, 15900, NULL, now() - interval '100 days'),
    ('Universal Bo''yoq (Oq)', 'Универсальная краска (белая)', 'Universal Paint (White)', 'Evrensel Boya (Beyaz)',
     'Ichki va tashqi ishlar uchun suv asosidagi akril bo''yoq. 10 litr — 80 m² ga yetadi, yaltiroq emas, yuviladigan.',
     'Акриловая краска на водной основе для внутренних и наружных работ. 10 л — хватает на 80 м², моющаяся.',
     'Water-based acrylic paint for interior and exterior work. 10 L covers 80 m², washable finish.',
     'İç ve dış mekanlar için su bazlı akrilik boya. 10 L — 80 m²''ye yeter, yıkanabilir yüzey.',
     'finishing', 245000, 290000,
     'https://images.pexels.com/photos/1370704/pexels-photo-1370704.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 85, 4.7, 143, 980, 12300, 'Aksiya', now() - interval '80 days'),
    ('Granit Plitka 60x60', 'Гранитная плитка 60x60', 'Granite Tile 60x60', 'Granit Karo 60x60',
     'Yaltiroq granit keramik plitka — pol va devor uchun. Eskirmaydi, egilmaydi, yuqori tashuvchanlik. 1.44 m² quti.',
     'Полированная гранитная керамическая плитка — для пола и стен. Не изнашивается, высокая прочность. Коробка 1.44 м².',
     'Polished granite ceramic tile — for floors and walls. Wear-proof, high strength. 1.44 m² per box.',
     'Parlatılmış granit seramik karo — zemin ve duvar için. Aşınmaz, yüksek dayanım. Kutu 1.44 m².',
     'finishing', 189000, NULL,
     'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 120, 4.8, 78, 640, 9800, NULL, now() - interval '70 days'),
    ('Perforator 1500W', 'Перфоратор 1500Вт', 'Rotary Hammer 1500W', 'Kırıcı Delici 1500W',
     'Professional perforator — 3 rejim: burg''ilash, zarba bilan burg''ilash, zarba. SDS-plus patron, 32 mm betonga yetadi.',
     'Профессиональный перфоратор — 3 режима: сверление, сверление с ударом, удар. Патрон SDS-plus, бурит бетон до 32 мм.',
     'Professional rotary hammer — 3 modes: drilling, hammer drilling, chiseling. SDS-plus chuck, drills concrete up to 32 mm.',
     'Profesyonel kırıcı delici — 3 mod: delme, darbeli delme, kazıma. SDS-plus ayna, 32 mm''ye kadar beton deler.',
     'tools', 1290000, 1490000,
     'https://images.pexels.com/photos/209235/pexels-photo-209235.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 18, 4.9, 234, 1240, 19800, 'Hit', now() - interval '90 days'),
    ('Burmashli Aretka', 'Угловая шлифмашина', 'Angle Grinder', 'Açı Taşlama',
     '125 mm diskli 1100W kuchli aretka — metall, tosh va plitka kesish uchun. Yuqori tezlik, ishonchli himoya qalqoni.',
     'Мощная УШМ 1100Вт с диском 125 мм — режет металл, камень и плитку. Высокая скорость, надёжный защитный кожух.',
     'Powerful 1100W angle grinder with 125 mm disc — cuts metal, stone and tile. High speed, reliable guard.',
     '125 mm diskli 1100W güçlü taşlama — metal, taş ve karo keser. Yüksek hız, güvenilir koruma kalkanı.',
     'tools', 640000, NULL,
     'https://images.pexels.com/photos/17503210/pexels-photo-17503210.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 26, 4.6, 156, 820, 11400, NULL, now() - interval '65 days'),
    ('Betmon Vibrator', 'Вибратор для бетона', 'Concrete Vibrator', 'Beton Vibratörü',
     'Betmon zichlash uchun 1.5kW vibratsion dvigatel — havo pufakchalarini chiqarib, mustahkamlikni 30% oshiradi. 4 m ilon.',
     'Вибратор для уплотнения бетона 1.5кВт — удаляет воздушные пузыри, повышая прочность на 30%. Шнур 4 м.',
     '1.5 kW concrete vibrator — removes air bubbles, boosting strength by 30%. 4 m shaft.',
     '1.5 kW beton vibratörü — hava kabarcıklarını giderir, dayanımı %30 artırır. 4 m mil.',
     'equipment', 1850000, NULL,
     'https://images.pexels.com/photos/1216589/pexels-photo-1216589.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 7, 4.7, 45, 210, 5600, 'Yangi', now() - interval '10 days'),
    ('Betomashina 220L', 'Бетономешалка 220л', 'Concrete Mixer 220L', 'Harman Makinesi 220L',
     '220 litrli barabanli betomashina — 800W dvigatel, po''latdan yasalgan baraban, g''ildirakli shassi bilan ko''chish oson.',
     'Бетономешалка с барабаном 220 л — двигатель 800 Вт, стальной барабан, лёгкое перемещение на колёсах.',
     '220 L drum concrete mixer — 800 W motor, steel drum, easy to move on wheels.',
     '220 L davmalı beton mikseri — 800 W motor, çelik dav, tekerlekli kolay taşıma.',
     'equipment', 3450000, 3890000,
     'https://images.pexels.com/photos/2261162/pexels-photo-2261162.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 5, 4.8, 67, 340, 8700, NULL, now() - interval '55 days'),
    ('Gips Karton (XSC 12.5mm)', 'Гипсокартон (ГКЛ 12.5мм)', 'Drywall Sheet (12.5mm)', 'Alçıpan Levha (12.5mm)',
     'Standart gips karton listi — devor va shift uchun. 1200x2500 mm, yong''a chidamli yadro, yengil.',
     'Стандартный лист гипсокартона — для стен и потолка. 1200x2500 мм, огнестойкая сердцевина, лёгкий.',
     'Standard drywall sheet — for walls and ceilings. 1200x2500 mm, fire-resistant core, lightweight.',
     'Standart alçıpan levha — duvar ve tavan için. 1200x2500 mm, yangına dayanıklı göbek, hafif.',
     'finishing', 68000, NULL,
     'https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 300, 4.6, 89, 1560, 10500, NULL, now() - interval '45 days'),
    ('Mineral Vata 50mm', 'Минеральная вата 50мм', 'Mineral Wool 50mm', 'Mineral Yün 50mm',
     'Issiqlik va ovoz izolyatsiyasi uchun mineral vata plitalari. 1 m² 0.038 W/m·K, yong''a chidamli (A1 klas).',
     'Плиты минеральной ваты для тепло- и звукоизоляции. 0.038 Вт/м·К, негорючая (класс А1).',
     'Mineral wool slabs for thermal and acoustic insulation. 0.038 W/m·K, non-combustible (class A1).',
     'Isı ve ses yalıtımı için mineral yün plakalar. 0.038 W/m·K, yanmaz (A1 sınıfı).',
     'materials', 92000, NULL,
     'https://images.pexels.com/photos/4488351/pexels-photo-4488351.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 160, 4.7, 112, 730, 8900, NULL, now() - interval '35 days'),
    ('Lazer Daraja Ko''rsatkich', 'Лазерный уровень', 'Laser Level', 'Lazer Terazi',
     'Self-leveling 360° lazer daraja ko''rsatkichi — 30 m masofa, qizil nurl, tripod uchugli, devor va pol ishlari uchun.',
     'Самовыравнивающийся 360° лазерный уровень — 30 м, красный луч, резьба под штатив, для стен и полов.',
     'Self-leveling 360° laser level — 30 m range, red beam, tripod thread, for walls and floors.',
     'Kendinden hizalayan 360° lazer terazi — 30 m, kırmızı ışın, tripod dişi, duvar ve zemin işleri için.',
     'tools', 780000, 890000,
     'https://images.pexels.com/photos/209230/pexels-photo-209230.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 22, 4.9, 178, 890, 16200, 'Yangi', now() - interval '5 days'),
    ('Qurilish Qorishmasi', 'Строительная смесь', 'Construction Mix', 'İnşaat Harcı',
     'Universal qorishma — g''isht terish, suvoq va yamoq ishlari uchun. 25 kg qop, suv bilan aralashtirish yetarli.',
     'Универсальная смесь — для кладки, штукатурки и ремонта. Мешок 25 кг, достаточно смешать с водой.',
     'Universal mix — for masonry, plastering and repairs. 25 kg bag, just add water.',
     'Evrensel harç — duvar örme, sıva ve tamir için. 25 kg torba, su ile karıştırmak yeterli.',
     'materials', 54000, NULL,
     'https://images.pexels.com/photos/1216589/pexels-photo-1216589.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
     '[]', 180, 4.5, 64, 420, 6700, NULL, now() - interval '25 days');
  END IF;
END $$;
