/*
# Seed 12 construction categories and verified Uzbekistan suppliers
Safe to re-run (uses ON CONFLICT DO NOTHING).
*/

INSERT INTO categories (slug, name_uz, name_ru, name_en, icon, sort_order, is_active) VALUES
  ('cement', 'Sement', 'Цемент', 'Cement', 'layers', 1, true),
  ('bricks', 'G''isht va bloklar', 'Кирпич и блоки', 'Bricks & Blocks', 'grid-3x3', 2, true),
  ('sand', 'Qum', 'Песок', 'Sand', 'mountain', 3, true),
  ('gravel', 'Shag''al va sheben', 'Щебень и гравий', 'Gravel', 'hexagon', 4, true),
  ('steel', 'Armatura va metall', 'Арматура и металл', 'Steel & Rebar', 'minus', 5, true),
  ('pipes', 'Quvurlar', 'Трубы', 'Pipes', 'cylinder', 6, true),
  ('roofing', 'Tom yopish', 'Кровля', 'Roofing', 'home', 7, true),
  ('insulation', 'Issiqlik izolyatsiya', 'Теплоизоляция', 'Insulation', 'shield', 8, true),
  ('paint', 'Bo''yoq va laklar', 'Краски и лаки', 'Paint & Coatings', 'paintbrush', 9, true),
  ('tools', 'Asboblar', 'Инструменты', 'Tools', 'wrench', 10, true),
  ('electrical', 'Elektrika', 'Электрика', 'Electrical', 'zap', 11, true),
  ('plumbing', 'Santexnika', 'Сантехника', 'Plumbing', 'droplets', 12, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO sellers (name, slug, city, phone, email, commission_rate, rating, verified, status) VALUES
  ('Bekobod Sement Markazi', 'bekobod-cement', 'Toshkent viloyati', '+998 71 201 10 10', 'sales@bekobodcement.uz', 7.50, 4.90, true, 'active'),
  ('O''zMetall Stroy', 'uzmetall-stroy', 'Toshkent', '+998 71 202 20 20', 'info@uzmetall.uz', 6.50, 4.80, true, 'active'),
  ('Samarqand G''isht Zavodi', 'samarqand-brick', 'Samarqand', '+998 66 230 40 50', 'order@samarqandgisht.uz', 9.00, 4.85, true, 'active'),
  ('ProMaster Tools UZ', 'promaster-tools', 'Toshkent', '+998 90 345 67 89', 'shop@promaster.uz', 10.00, 4.92, true, 'active'),
  ('ComfortSantex & Elektro', 'comfort-santex', 'Farg''ona', '+998 73 244 11 22', 'hello@comfortsantex.uz', 8.50, 4.75, true, 'active')
ON CONFLICT (slug) DO NOTHING;
