-- =============================================================================
-- TechStore sample data: categories, brands, phones, laptops, tablets, accessories
--
-- Run after the migrations:  npm run db:seed   (or npm run db:reset: drop + migrate + seed)
-- WARNING: deletes all catalog and order data first. Local development only.
--
-- Prices are in VND and only illustrative; specs are simplified sample data.
-- Images live in web/public/images (served by the web app at /images/...): real photos from
-- Wikimedia Commons where one exists, plus illustrations drawn by web/scripts/generate-product-images.mjs.
-- More photos can be uploaded in the admin pages.
-- =============================================================================
-- If any statement fails, PostgreSQL rolls the whole transaction back:
-- never half the data
BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Clean up and restart identity counters at 1
-- TRUNCATE empties the tables in one go; RESTART IDENTITY makes the next id 1 again.
-- Users are kept (accounts survive a re-seed), so CASCADE is not needed.
-- -----------------------------------------------------------------------------
TRUNCATE "Banners", "OrderItems", "Orders", "ProductImages", "ProductVariants",
         "Products", "Brands", "Categories" RESTART IDENTITY;

-- -----------------------------------------------------------------------------
-- 2. Categories
-- -----------------------------------------------------------------------------
INSERT INTO "Categories" (name, slug, "sortOrder") VALUES
  ('Điện thoại',     'dien-thoai', 1),
  ('Laptop',         'laptop',     2),
  ('Máy tính bảng',  'tablet',     3),
  ('Phụ kiện',       'phu-kien',   4);

-- -----------------------------------------------------------------------------
-- 3. Brands
-- -----------------------------------------------------------------------------
INSERT INTO "Brands" (name, slug) VALUES
  ('Apple',   'apple'),
  ('Samsung', 'samsung'),
  ('Xiaomi',  'xiaomi'),
  ('OPPO',    'oppo'),
  ('vivo',    'vivo'),
  ('ASUS',    'asus'),
  ('Dell',    'dell'),
  ('HP',      'hp'),
  ('Lenovo',  'lenovo'),
  ('Acer',    'acer'),
  ('Sony',    'sony'),
  ('Logitech','logitech'),
  ('Anker',   'anker');

-- Logo of every brand (a simple text badge, see web/public/images/brands)
UPDATE "Brands" SET "logoUrl" = '/images/brands/' || slug || '.svg';

-- -----------------------------------------------------------------------------
-- 4. Products
-- Each row names its category and brand by slug; the JOINs turn slugs into ids.
-- -----------------------------------------------------------------------------
-- isFeatured is written 0/1 below: "= 1" turns it into a boolean
INSERT INTO "Products" ("categoryId", "brandId", name, slug, "shortDescription", specs, "isFeatured")
SELECT c.id, b.id, v.name, v.slug, v.shortDescription, v.specs, v.isFeatured = 1
FROM (VALUES
  -- ===== Phones =====
  ('dien-thoai', 'apple', 'iPhone 17 Pro Max', 'iphone-17-pro-max',
   'Màn hình lớn nhất, camera tele 5x, pin dùng cả ngày.',
   '{"screen":"6.9 inch OLED 120Hz","chip":"Apple A19 Pro","ram":"12GB","rearCamera":"48MP + 48MP + 48MP","frontCamera":"18MP","battery":"4832 mAh","os":"iOS 26"}', 1),
  ('dien-thoai', 'apple', 'iPhone 17 Pro', 'iphone-17-pro',
   'Thiết kế nhôm nguyên khối, chip A19 Pro mạnh mẽ.',
   '{"screen":"6.3 inch OLED 120Hz","chip":"Apple A19 Pro","ram":"12GB","rearCamera":"48MP + 48MP + 48MP","frontCamera":"18MP","battery":"3998 mAh","os":"iOS 26"}', 1),
  ('dien-thoai', 'apple', 'iPhone 17', 'iphone-17',
   'Màn hình 120Hz lần đầu trên bản tiêu chuẩn.',
   '{"screen":"6.3 inch OLED 120Hz","chip":"Apple A19","ram":"8GB","rearCamera":"48MP + 48MP","frontCamera":"18MP","battery":"3692 mAh","os":"iOS 26"}', 0),
  ('dien-thoai', 'apple', 'iPhone 16', 'iphone-16',
   'Nút Camera Control, chip A18 tiết kiệm pin.',
   '{"screen":"6.1 inch OLED 60Hz","chip":"Apple A18","ram":"8GB","rearCamera":"48MP + 12MP","frontCamera":"12MP","battery":"3561 mAh","os":"iOS 26"}', 0),
  ('dien-thoai', 'samsung', 'Samsung Galaxy S25 Ultra', 'samsung-galaxy-s25-ultra',
   'Bút S Pen, camera 200MP, Galaxy AI.',
   '{"screen":"6.9 inch Dynamic AMOLED 2X 120Hz","chip":"Snapdragon 8 Elite for Galaxy","ram":"12GB","rearCamera":"200MP + 50MP + 50MP + 10MP","frontCamera":"12MP","battery":"5000 mAh","os":"Android 15"}', 1),
  ('dien-thoai', 'samsung', 'Samsung Galaxy Z Fold7', 'samsung-galaxy-z-fold7',
   'Điện thoại gập mỏng nhẹ, màn hình trong 8 inch.',
   '{"screen":"8.0 inch (chính) + 6.5 inch (phụ) 120Hz","chip":"Snapdragon 8 Elite for Galaxy","ram":"12GB","rearCamera":"200MP + 12MP + 10MP","frontCamera":"10MP","battery":"4400 mAh","os":"Android 16"}', 0),
  ('dien-thoai', 'samsung', 'Samsung Galaxy A56 5G', 'samsung-galaxy-a56-5g',
   'Tầm trung bền bỉ, 6 năm cập nhật hệ điều hành.',
   '{"screen":"6.7 inch Super AMOLED 120Hz","chip":"Exynos 1580","ram":"8GB","rearCamera":"50MP + 12MP + 5MP","frontCamera":"12MP","battery":"5000 mAh","os":"Android 15"}', 0),
  ('dien-thoai', 'xiaomi', 'Xiaomi 15T Pro', 'xiaomi-15t-pro',
   'Camera Leica, sạc nhanh 90W.',
   '{"screen":"6.83 inch AMOLED 144Hz","chip":"MediaTek Dimensity 9400+","ram":"12GB","rearCamera":"50MP + 50MP + 12MP","frontCamera":"32MP","battery":"5500 mAh","os":"Android 15"}', 0),
  ('dien-thoai', 'xiaomi', 'Xiaomi Redmi Note 14 Pro 5G', 'xiaomi-redmi-note-14-pro-5g',
   'Camera 200MP, chống nước IP68 trong tầm giá.',
   '{"screen":"6.67 inch AMOLED 120Hz","chip":"MediaTek Dimensity 7300 Ultra","ram":"8GB","rearCamera":"200MP + 8MP + 2MP","frontCamera":"20MP","battery":"5110 mAh","os":"Android 14"}', 0),
  ('dien-thoai', 'oppo', 'OPPO Reno14 5G', 'oppo-reno14-5g',
   'Chuyên gia chân dung, thiết kế mỏng nhẹ.',
   '{"screen":"6.59 inch AMOLED 120Hz","chip":"MediaTek Dimensity 8350","ram":"12GB","rearCamera":"50MP + 50MP + 8MP","frontCamera":"50MP","battery":"6000 mAh","os":"Android 15"}', 0),
  ('dien-thoai', 'vivo', 'vivo V50 5G', 'vivo-v50-5g',
   'Camera ZEISS, pin 6000 mAh.',
   '{"screen":"6.77 inch AMOLED 120Hz","chip":"Snapdragon 7 Gen 3","ram":"12GB","rearCamera":"50MP + 50MP","frontCamera":"50MP","battery":"6000 mAh","os":"Android 15"}', 0),

  -- ===== Laptops =====
  ('laptop', 'apple', 'MacBook Air 13 inch M4', 'macbook-air-13-m4',
   'Mỏng nhẹ, pin đến 18 giờ, không quạt tản nhiệt.',
   '{"cpu":"Apple M4 10 nhân","ram":"16GB","storage":"SSD 256GB / 512GB","screen":"13.6 inch Liquid Retina","gpu":"GPU 8 nhân","weight":"1.24 kg","os":"macOS"}', 1),
  ('laptop', 'apple', 'MacBook Pro 14 inch M5', 'macbook-pro-14-m5',
   'Màn hình XDR, hiệu năng cho dân sáng tạo.',
   '{"cpu":"Apple M5 10 nhân","ram":"16GB","storage":"SSD 512GB / 1TB","screen":"14.2 inch Liquid Retina XDR","gpu":"GPU 10 nhân","weight":"1.55 kg","os":"macOS"}', 0),
  ('laptop', 'asus', 'ASUS Vivobook 15', 'asus-vivobook-15',
   'Laptop học tập, văn phòng giá tốt.',
   '{"cpu":"Intel Core i5-13420H","ram":"16GB","storage":"SSD 512GB","screen":"15.6 inch Full HD","gpu":"Intel UHD Graphics","weight":"1.7 kg","os":"Windows 11"}', 0),
  ('laptop', 'asus', 'ASUS ROG Strix G16', 'asus-rog-strix-g16',
   'Laptop gaming RTX 50 series, màn hình 165Hz.',
   '{"cpu":"Intel Core i7-14650HX","ram":"16GB","storage":"SSD 1TB","screen":"16 inch QHD+ 165Hz","gpu":"NVIDIA GeForce RTX 5060 8GB","weight":"2.5 kg","os":"Windows 11"}', 1),
  ('laptop', 'dell', 'Dell Inspiron 15 3530', 'dell-inspiron-15-3530',
   'Bền bỉ, bàn phím số tiện cho dân văn phòng.',
   '{"cpu":"Intel Core i5-1334U","ram":"16GB","storage":"SSD 512GB","screen":"15.6 inch Full HD 120Hz","gpu":"Intel Iris Xe Graphics","weight":"1.62 kg","os":"Windows 11"}', 0),
  ('laptop', 'hp', 'HP Pavilion 15', 'hp-pavilion-15',
   'Thiết kế thanh lịch, loa B&O.',
   '{"cpu":"Intel Core i5-1335U","ram":"16GB","storage":"SSD 512GB","screen":"15.6 inch Full HD IPS","gpu":"Intel Iris Xe Graphics","weight":"1.74 kg","os":"Windows 11"}', 0),
  ('laptop', 'lenovo', 'Lenovo ThinkPad E14 Gen 6', 'lenovo-thinkpad-e14-gen-6',
   'Dòng ThinkPad doanh nhân, bàn phím gõ êm.',
   '{"cpu":"Intel Core Ultra 5 125U","ram":"16GB","storage":"SSD 512GB","screen":"14 inch WUXGA IPS","gpu":"Intel Graphics","weight":"1.44 kg","os":"Windows 11"}', 0),
  ('laptop', 'lenovo', 'Lenovo Legion 5', 'lenovo-legion-5',
   'Gaming mạnh mẽ, tản nhiệt hiệu quả.',
   '{"cpu":"AMD Ryzen 7 8745HX","ram":"32GB","storage":"SSD 1TB","screen":"15.1 inch 2.5K OLED 165Hz","gpu":"NVIDIA GeForce RTX 5060 8GB","weight":"1.95 kg","os":"Windows 11"}', 0),
  ('laptop', 'acer', 'Acer Nitro V 15', 'acer-nitro-v-15',
   'Laptop gaming nhập môn giá dễ tiếp cận.',
   '{"cpu":"Intel Core i5-13420H","ram":"16GB","storage":"SSD 512GB","screen":"15.6 inch Full HD 144Hz","gpu":"NVIDIA GeForce RTX 4050 6GB","weight":"2.1 kg","os":"Windows 11"}', 0),

  -- ===== Tablets =====
  ('tablet', 'apple', 'iPad Air 11 inch M3 Wi-Fi', 'ipad-air-11-m3-wifi',
   'Chip M3, hỗ trợ Apple Pencil Pro.',
   '{"screen":"11 inch Liquid Retina","chip":"Apple M3","ram":"8GB","rearCamera":"12MP","frontCamera":"12MP","battery":"Lên đến 10 giờ","os":"iPadOS 26"}', 0),
  ('tablet', 'samsung', 'Samsung Galaxy Tab S10 FE', 'samsung-galaxy-tab-s10-fe',
   'Kèm bút S Pen, màn hình 10.9 inch.',
   '{"screen":"10.9 inch TFT LCD 90Hz","chip":"Exynos 1580","ram":"8GB","rearCamera":"13MP","frontCamera":"12MP","battery":"8000 mAh","os":"Android 15"}', 0),

  -- ===== Accessories =====
  ('phu-kien', 'apple', 'AirPods 4', 'airpods-4',
   'Tai nghe không dây, âm thanh không gian.',
   '{"type":"Tai nghe True Wireless","connection":"Bluetooth 5.3","battery":"Đến 30 giờ (kèm hộp sạc)","charging":"USB-C"}', 0),
  ('phu-kien', 'samsung', 'Củ sạc nhanh Samsung 25W Type-C', 'cu-sac-samsung-25w',
   'Sạc siêu nhanh cho điện thoại Galaxy.',
   '{"type":"Củ sạc","power":"25W","port":"USB-C","standard":"Super Fast Charging, PD 3.0"}', 0),
  ('phu-kien', 'xiaomi', 'Pin sạc dự phòng Xiaomi 10000mAh 22.5W', 'pin-du-phong-xiaomi-10000mah',
   'Nhỏ gọn, sạc nhanh 2 chiều 22.5W.',
   '{"type":"Pin sạc dự phòng","capacity":"10000 mAh","power":"22.5W","ports":"USB-A, USB-C"}', 0),
  -- ===== Added later: more phones =====
  ('dien-thoai', 'apple', 'iPhone Air', 'iphone-air',
   'Mỏng nhất từ trước đến nay, chỉ 5.6 mm.',
   '{"screen":"6.5 inch OLED 120Hz","chip":"Apple A19 Pro","ram":"12GB","rearCamera":"48MP","frontCamera":"18MP","battery":"3149 mAh","os":"iOS 26"}', 1),
  ('dien-thoai', 'samsung', 'Samsung Galaxy Z Flip7', 'samsung-galaxy-z-flip7',
   'Gập vỏ sò nhỏ gọn, màn hình ngoài 4.1 inch.',
   '{"screen":"6.9 inch (chính) + 4.1 inch (phụ) 120Hz","chip":"Exynos 2500","ram":"12GB","rearCamera":"50MP + 12MP","frontCamera":"10MP","battery":"4300 mAh","os":"Android 16"}', 1),
  ('dien-thoai', 'samsung', 'Samsung Galaxy S25 FE', 'samsung-galaxy-s25-fe',
   'Cấu hình cao cấp, giá dễ chịu.',
   '{"screen":"6.7 inch Dynamic AMOLED 2X 120Hz","chip":"Exynos 2400","ram":"8GB","rearCamera":"50MP + 12MP + 8MP","frontCamera":"12MP","battery":"4900 mAh","os":"Android 16"}', 0),
  ('dien-thoai', 'xiaomi', 'Xiaomi Redmi 15C', 'xiaomi-redmi-15c',
   'Pin 6000 mAh, màn hình lớn, giá rẻ.',
   '{"screen":"6.9 inch IPS LCD 120Hz","chip":"MediaTek Helio G81 Ultra","ram":"4GB / 8GB","rearCamera":"50MP","frontCamera":"8MP","battery":"6000 mAh","os":"Android 15"}', 0),
  ('dien-thoai', 'oppo', 'OPPO A5 Pro', 'oppo-a5-pro',
   'Bền bỉ chuẩn quân đội, chống nước IP69.',
   '{"screen":"6.67 inch IPS LCD 120Hz","chip":"MediaTek Dimensity 6300","ram":"8GB","rearCamera":"50MP + 2MP","frontCamera":"8MP","battery":"5800 mAh","os":"Android 15"}', 0),

  -- ===== Added later: more laptops =====
  ('laptop', 'apple', 'MacBook Air 15 inch M4', 'macbook-air-15-m4',
   'Màn hình 15 inch rộng rãi mà vẫn mỏng nhẹ.',
   '{"cpu":"Apple M4 10 nhân","ram":"16GB","storage":"SSD 256GB / 512GB","screen":"15.3 inch Liquid Retina","gpu":"GPU 10 nhân","weight":"1.51 kg","os":"macOS"}', 0),
  ('laptop', 'asus', 'ASUS Zenbook 14 OLED', 'asus-zenbook-14-oled',
   'Màn hình OLED 3K, nặng chỉ 1.2 kg.',
   '{"cpu":"Intel Core Ultra 7 255H","ram":"16GB","storage":"SSD 512GB","screen":"14 inch 3K OLED 120Hz","gpu":"Intel Arc Graphics","weight":"1.2 kg","os":"Windows 11"}', 0),
  ('laptop', 'hp', 'HP Victus 15', 'hp-victus-15',
   'Laptop gaming hiệu năng tốt trong tầm giá.',
   '{"cpu":"AMD Ryzen 5 8645HS","ram":"16GB","storage":"SSD 512GB","screen":"15.6 inch Full HD 144Hz","gpu":"NVIDIA GeForce RTX 4050 6GB","weight":"2.29 kg","os":"Windows 11"}', 0),

  -- ===== Added later: more tablets =====
  ('tablet', 'apple', 'iPad 11 inch A16 Wi-Fi', 'ipad-11-a16-wifi',
   'iPad phổ thông, chip A16, nhiều màu trẻ trung.',
   '{"screen":"11 inch Liquid Retina","chip":"Apple A16","ram":"6GB","rearCamera":"12MP","frontCamera":"12MP","battery":"Lên đến 10 giờ","os":"iPadOS 26"}', 0),
  ('tablet', 'apple', 'iPad Pro 11 inch M5 Wi-Fi', 'ipad-pro-11-m5-wifi',
   'Màn hình OLED Tandem siêu sáng, chip M5.',
   '{"screen":"11 inch Ultra Retina XDR OLED 120Hz","chip":"Apple M5","ram":"12GB","rearCamera":"12MP","frontCamera":"12MP","battery":"Lên đến 10 giờ","os":"iPadOS 26"}', 0),
  ('tablet', 'xiaomi', 'Xiaomi Pad 7', 'xiaomi-pad-7',
   'Màn hình 3.2K 144Hz cho giải trí và học tập.',
   '{"screen":"11.2 inch LCD 3.2K 144Hz","chip":"Snapdragon 7+ Gen 3","ram":"8GB","rearCamera":"13MP","frontCamera":"8MP","battery":"8850 mAh","os":"Android 15"}', 0),
  ('tablet', 'lenovo', 'Lenovo Idea Tab Pro', 'lenovo-idea-tab-pro',
   'Màn hình 12.7 inch, kèm bút cảm ứng.',
   '{"screen":"12.7 inch LTPS 3K 144Hz","chip":"MediaTek Dimensity 8300","ram":"8GB","rearCamera":"13MP","frontCamera":"8MP","battery":"10200 mAh","os":"Android 14"}', 0),

  -- ===== Added later: more accessories =====
  ('phu-kien', 'apple', 'AirPods Pro 3', 'airpods-pro-3',
   'Chống ồn chủ động mạnh mẽ, đo nhịp tim khi tập luyện.',
   '{"type":"Tai nghe True Wireless chống ồn","connection":"Bluetooth 5.3","battery":"Đến 8 giờ (một lần sạc)","charging":"USB-C, MagSafe"}', 1),
  ('phu-kien', 'samsung', 'Samsung Galaxy Buds3 FE', 'samsung-galaxy-buds3-fe',
   'Chống ồn ANC, thiết kế thanh cầm quen thuộc.',
   '{"type":"Tai nghe True Wireless chống ồn","connection":"Bluetooth 5.4","battery":"Đến 30 giờ (kèm hộp sạc)","charging":"USB-C"}', 0),
  ('phu-kien', 'sony', 'Tai nghe Sony WH-1000XM6', 'sony-wh-1000xm6',
   'Tai nghe chụp tai chống ồn hàng đầu, pin 30 giờ.',
   '{"type":"Tai nghe chụp tai chống ồn","connection":"Bluetooth 5.3, jack 3.5mm","battery":"Đến 30 giờ","charging":"USB-C, sạc nhanh 3 phút dùng 3 giờ"}', 0),
  ('phu-kien', 'logitech', 'Chuột Logitech MX Master 3S', 'logitech-mx-master-3s',
   'Cuộn siêu nhanh, click yên lặng, dùng được 3 máy.',
   '{"type":"Chuột không dây","connection":"Bluetooth, USB Logi Bolt","battery":"Đến 70 ngày","dpi":"8000 DPI"}', 0),
  ('phu-kien', 'anker', 'Cáp USB-C Anker 240W 1.8m', 'cap-usb-c-anker-240w',
   'Bọc dù siêu bền, sạc nhanh cả laptop.',
   '{"type":"Cáp sạc","power":"240W","port":"USB-C to USB-C","length":"1.8 m"}', 0),
  ('phu-kien', 'anker', 'Củ sạc Anker 65W GaN 3 cổng', 'cu-sac-anker-65w-gan',
   'Sạc laptop và điện thoại cùng lúc, nhỏ gọn.',
   '{"type":"Củ sạc","power":"65W","port":"2 USB-C, 1 USB-A","standard":"PD 3.0, PPS"}', 0)
) AS v (categorySlug, brandSlug, name, slug, shortDescription, specs, isFeatured)
JOIN "Categories" c ON c.slug = v.categorySlug
JOIN "Brands" b ON b.slug = v.brandSlug;

-- Thumbnail = the first of the 3 images of each product
UPDATE "Products" SET "thumbnailUrl" = '/images/products/' || slug || '-1.svg';

-- -----------------------------------------------------------------------------
-- 5. Product images: 3 images per product (CROSS JOIN = every product x every number)
--    1 = front, 2 = back, 3 = every color (or front and back together)
-- -----------------------------------------------------------------------------
INSERT INTO "ProductImages" ("productId", url, "sortOrder")
SELECT p.id,
       '/images/products/' || p.slug || '-' || n.num || '.svg',
       n.num
FROM "Products" p
CROSS JOIN (VALUES (1), (2), (3)) AS n (num);

-- Real photos from Wikimedia Commons (free licenses, authors listed in
-- web/public/images/photos/credits.json and on the /nguon-anh page; downloaded by
-- web/scripts/fetch-commons-photos.mjs). Products with a photo show it first;
-- the drawn illustrations stay as extra images. Products without a photo keep the drawings.
-- A temporary table: it disappears by itself at COMMIT
CREATE TEMP TABLE photos (slug VARCHAR(220) PRIMARY KEY) ON COMMIT DROP;
INSERT INTO photos (slug) VALUES
  ('iphone-17-pro-max'), ('iphone-17-pro'), ('iphone-17'),
  ('iphone-air'), ('iphone-16'), ('samsung-galaxy-s25-ultra'),
  ('samsung-galaxy-z-fold7'), ('samsung-galaxy-z-flip7'), ('samsung-galaxy-a56-5g'),
  ('xiaomi-15t-pro'), ('xiaomi-redmi-15c'), ('oppo-a5-pro'),
  ('macbook-air-13-m4'), ('macbook-air-15-m4'), ('macbook-pro-14-m5'),
  ('asus-vivobook-15'), ('hp-pavilion-15'), ('ipad-air-11-m3-wifi'),
  ('ipad-11-a16-wifi'), ('ipad-pro-11-m5-wifi'), ('xiaomi-pad-7'),
  ('airpods-4'), ('airpods-pro-3'), ('logitech-mx-master-3s'),
  ('cu-sac-samsung-25w');

UPDATE "Products" p SET "thumbnailUrl" = '/images/photos/' || p.slug || '.jpg'
FROM photos ph WHERE ph.slug = p.slug;

INSERT INTO "ProductImages" ("productId", url, "sortOrder")
SELECT p.id, '/images/photos/' || p.slug || '.jpg', 0
FROM "Products" p JOIN photos ph ON ph.slug = p.slug;

-- -----------------------------------------------------------------------------
-- 6. Variants (color / storage options with price and stock)
-- salePrice NULL = not on sale; stock 0 = out of stock
-- -----------------------------------------------------------------------------
INSERT INTO "ProductVariants" ("productId", sku, name, color, storage, price, "salePrice", stock)
SELECT p.id, v.sku, v.name, v.color, v.storage, v.price, v.salePrice, v.stock
FROM (VALUES
  -- iPhone 17 Pro Max
  ('iphone-17-pro-max', 'IP17PM-256-ORG', '256GB - Cam vũ trụ',  'Cam vũ trụ',  '256GB', 37990000, 36990000, 25),
  ('iphone-17-pro-max', 'IP17PM-256-BLU', '256GB - Xanh đậm',    'Xanh đậm',    '256GB', 37990000, 36990000, 18),
  ('iphone-17-pro-max', 'IP17PM-512-SLV', '512GB - Bạc',         'Bạc',         '512GB', 44490000, NULL,     10),
  ('iphone-17-pro-max', 'IP17PM-1TB-ORG', '1TB - Cam vũ trụ',    'Cam vũ trụ',  '1TB',   50990000, NULL,      4),
  -- iPhone 17 Pro
  ('iphone-17-pro', 'IP17P-256-ORG', '256GB - Cam vũ trụ', 'Cam vũ trụ', '256GB', 34990000, 33990000, 20),
  ('iphone-17-pro', 'IP17P-256-SLV', '256GB - Bạc',        'Bạc',        '256GB', 34990000, NULL,     15),
  ('iphone-17-pro', 'IP17P-512-BLU', '512GB - Xanh đậm',   'Xanh đậm',   '512GB', 40990000, NULL,      8),
  -- iPhone 17
  ('iphone-17', 'IP17-256-BLK', '256GB - Đen',          'Đen',          '256GB', 24990000, NULL, 30),
  ('iphone-17', 'IP17-256-LAV', '256GB - Tím oải hương', 'Tím oải hương', '256GB', 24990000, NULL, 22),
  ('iphone-17', 'IP17-512-SAG', '512GB - Xanh xô thơm',  'Xanh xô thơm',  '512GB', 30990000, NULL,  0),
  -- iPhone 16
  ('iphone-16', 'IP16-128-BLK', '128GB - Đen',     'Đen',     '128GB', 19990000, 18490000, 40),
  ('iphone-16', 'IP16-128-PNK', '128GB - Hồng',    'Hồng',    '128GB', 19990000, 18490000, 12),
  ('iphone-16', 'IP16-256-TEA', '256GB - Xanh mòng két', 'Xanh mòng két', '256GB', 22990000, 21490000, 9),
  -- Galaxy S25 Ultra
  ('samsung-galaxy-s25-ultra', 'SS-S25U-256-TBK', '12GB/256GB - Titan Đen',  'Titan Đen',  '12GB/256GB', 33990000, 28990000, 20),
  ('samsung-galaxy-s25-ultra', 'SS-S25U-256-TGY', '12GB/256GB - Titan Xám',  'Titan Xám',  '12GB/256GB', 33990000, 28990000, 14),
  ('samsung-galaxy-s25-ultra', 'SS-S25U-512-TBL', '12GB/512GB - Titan Xanh', 'Titan Xanh', '12GB/512GB', 37990000, 32990000,  6),
  -- Galaxy Z Fold7
  ('samsung-galaxy-z-fold7', 'SS-ZF7-256-BLK', '12GB/256GB - Đen tuyền', 'Đen tuyền', '12GB/256GB', 46990000, NULL, 7),
  ('samsung-galaxy-z-fold7', 'SS-ZF7-512-BLU', '12GB/512GB - Xanh navy', 'Xanh navy', '12GB/512GB', 50990000, NULL, 3),
  -- Galaxy A56
  ('samsung-galaxy-a56-5g', 'SS-A56-128-GRY', '8GB/128GB - Xám',  'Xám',  '8GB/128GB', 9990000,  9490000, 50),
  ('samsung-galaxy-a56-5g', 'SS-A56-256-PNK', '8GB/256GB - Hồng', 'Hồng', '8GB/256GB', 10990000, NULL,    35),
  -- Xiaomi 15T Pro
  ('xiaomi-15t-pro', 'XM-15TP-512-BLK', '12GB/512GB - Đen',   'Đen',   '12GB/512GB', 19490000, NULL, 16),
  ('xiaomi-15t-pro', 'XM-15TP-512-GLD', '12GB/512GB - Vàng',  'Vàng',  '12GB/512GB', 19490000, NULL, 11),
  -- Redmi Note 14 Pro 5G
  ('xiaomi-redmi-note-14-pro-5g', 'XM-RN14P-256-BLK', '8GB/256GB - Đen',   'Đen',   '8GB/256GB', 8490000, 7990000, 45),
  ('xiaomi-redmi-note-14-pro-5g', 'XM-RN14P-256-PUR', '8GB/256GB - Tím',   'Tím',   '8GB/256GB', 8490000, 7990000, 28),
  -- OPPO Reno14
  ('oppo-reno14-5g', 'OP-RN14-256-WHT', '12GB/256GB - Trắng ngọc trai', 'Trắng ngọc trai', '12GB/256GB', 15990000, NULL, 19),
  ('oppo-reno14-5g', 'OP-RN14-512-GRN', '12GB/512GB - Xanh lục',        'Xanh lục',        '12GB/512GB', 17990000, NULL,  9),
  -- vivo V50
  ('vivo-v50-5g', 'VV-V50-256-BLU', '12GB/256GB - Xanh dương', 'Xanh dương', '12GB/256GB', 13990000, 12990000, 21),
  ('vivo-v50-5g', 'VV-V50-512-PNK', '12GB/512GB - Hồng',       'Hồng',       '12GB/512GB', 15490000, NULL,      0),

  -- MacBook Air M4
  ('macbook-air-13-m4', 'MBA13-M4-16-256-SKY', '16GB/256GB - Xanh da trời', 'Xanh da trời', '16GB/256GB', 26990000, 24990000, 15),
  ('macbook-air-13-m4', 'MBA13-M4-16-256-MID', '16GB/256GB - Đen bóng đêm', 'Đen bóng đêm', '16GB/256GB', 26990000, 24990000, 12),
  ('macbook-air-13-m4', 'MBA13-M4-16-512-SLV', '16GB/512GB - Bạc',          'Bạc',          '16GB/512GB', 31990000, NULL,      8),
  -- MacBook Pro 14 M5
  ('macbook-pro-14-m5', 'MBP14-M5-16-512-SBK', '16GB/512GB - Đen không gian', 'Đen không gian', '16GB/512GB', 42990000, NULL, 6),
  ('macbook-pro-14-m5', 'MBP14-M5-16-1TB-SLV', '16GB/1TB - Bạc',              'Bạc',            '16GB/1TB',   47990000, NULL, 3),
  -- ASUS Vivobook 15
  ('asus-vivobook-15', 'AS-VB15-16-512-SLV', '16GB/512GB - Bạc', 'Bạc', '16GB/512GB', 15490000, 13990000, 25),
  -- ASUS ROG Strix G16
  ('asus-rog-strix-g16', 'AS-G16-16-1TB-GRY', '16GB/1TB - Xám Eclipse', 'Xám Eclipse', '16GB/1TB', 42990000, 39990000, 5),
  -- Dell Inspiron 15
  ('dell-inspiron-15-3530', 'DL-INS15-16-512-BLK', '16GB/512GB - Đen', 'Đen', '16GB/512GB', 16490000, NULL, 18),
  -- HP Pavilion 15
  ('hp-pavilion-15', 'HP-PAV15-16-512-SLV', '16GB/512GB - Bạc', 'Bạc', '16GB/512GB', 17990000, 16490000, 14),
  -- ThinkPad E14
  ('lenovo-thinkpad-e14-gen-6', 'LN-E14G6-16-512-BLK', '16GB/512GB - Đen', 'Đen', '16GB/512GB', 21990000, NULL, 10),
  -- Legion 5
  ('lenovo-legion-5', 'LN-LGN5-32-1TB-GRY', '32GB/1TB - Xám', 'Xám', '32GB/1TB', 45990000, NULL, 4),
  -- Acer Nitro V 15
  ('acer-nitro-v-15', 'AC-NV15-16-512-BLK', '16GB/512GB - Đen', 'Đen', '16GB/512GB', 22990000, 20990000, 9),

  -- iPad Air M3
  ('ipad-air-11-m3-wifi', 'IPA11-M3-128-BLU', '128GB - Xanh dương', 'Xanh dương', '128GB', 16990000, NULL, 17),
  ('ipad-air-11-m3-wifi', 'IPA11-M3-256-PUR', '256GB - Tím',        'Tím',        '256GB', 19990000, NULL,  9),
  -- Galaxy Tab S10 FE
  ('samsung-galaxy-tab-s10-fe', 'SS-TABS10FE-128-GRY', '8GB/128GB - Xám', 'Xám', '8GB/128GB', 10990000, 9990000, 20),

  -- Accessories
  ('airpods-4',                    'AP-AIRPODS4-WHT',  'Trắng', 'Trắng', NULL, 3490000, 3190000, 60),
  ('cu-sac-samsung-25w',           'SS-TA25W-WHT',     'Trắng', 'Trắng', NULL,  390000,  290000, 120),
  ('pin-du-phong-xiaomi-10000mah', 'XM-PB10K-BLK',     'Đen',   'Đen',   NULL,  490000,  420000, 80),

  -- ===== Variants of the products added later =====
  ('iphone-air', 'IPAIR-256-SKY', '256GB - Xanh da trời', 'Xanh da trời', '256GB', 31990000, 30990000, 14),
  ('iphone-air', 'IPAIR-256-BLK', '256GB - Đen',          'Đen',          '256GB', 31990000, 30990000, 11),
  ('iphone-air', 'IPAIR-512-WHT', '512GB - Trắng',        'Trắng',        '512GB', 37990000, NULL,      6),
  ('samsung-galaxy-z-flip7', 'SS-ZFL7-256-NVY', '12GB/256GB - Xanh navy', 'Xanh navy', '12GB/256GB', 28990000, 26990000, 12),
  ('samsung-galaxy-z-flip7', 'SS-ZFL7-512-BLK', '12GB/512GB - Đen',       'Đen',       '12GB/512GB', 32990000, NULL,      6),
  ('samsung-galaxy-s25-fe', 'SS-S25FE-128-BLU', '8GB/128GB - Xanh dương', 'Xanh dương', '8GB/128GB', 16990000, 14990000, 30),
  ('samsung-galaxy-s25-fe', 'SS-S25FE-256-WHT', '8GB/256GB - Trắng',      'Trắng',      '8GB/256GB', 18490000, 16490000, 20),
  ('xiaomi-redmi-15c', 'XM-R15C-128-GRN', '4GB/128GB - Xanh lục', 'Xanh lục', '4GB/128GB', 3490000, 3190000, 70),
  ('xiaomi-redmi-15c', 'XM-R15C-256-BLK', '8GB/256GB - Đen',      'Đen',      '8GB/256GB', 4290000, NULL,    40),
  ('oppo-a5-pro', 'OP-A5P-256-BRN', '8GB/256GB - Nâu đá',      'Nâu đá',     '8GB/256GB', 7990000, 7490000, 35),
  ('oppo-a5-pro', 'OP-A5P-256-BLU', '8GB/256GB - Xanh dương',  'Xanh dương', '8GB/256GB', 7990000, 7490000, 25),

  ('macbook-air-15-m4', 'MBA15-M4-16-256-SLV', '16GB/256GB - Bạc',          'Bạc',          '16GB/256GB', 32990000, 31490000, 10),
  ('macbook-air-15-m4', 'MBA15-M4-16-512-SKY', '16GB/512GB - Xanh da trời', 'Xanh da trời', '16GB/512GB', 37990000, NULL,      5),
  ('asus-zenbook-14-oled', 'AS-ZB14-16-512-BLU', '16GB/512GB - Xanh đậm', 'Xanh đậm', '16GB/512GB', 25990000, 23990000, 12),
  ('hp-victus-15', 'HP-VIC15-16-512-BLK', '16GB/512GB - Đen', 'Đen', '16GB/512GB', 21990000, 19990000, 15),

  ('ipad-11-a16-wifi', 'IPD11-A16-128-PNK', '128GB - Hồng',       'Hồng',       '128GB', 9990000,  9490000, 25),
  ('ipad-11-a16-wifi', 'IPD11-A16-128-YLW', '128GB - Vàng',       'Vàng',       '128GB', 9990000,  9490000, 18),
  ('ipad-11-a16-wifi', 'IPD11-A16-256-BLU', '256GB - Xanh dương', 'Xanh dương', '256GB', 12490000, NULL,    10),
  ('ipad-pro-11-m5-wifi', 'IPP11-M5-256-SBK', '256GB - Đen không gian', 'Đen không gian', '256GB', 28990000, NULL, 8),
  ('ipad-pro-11-m5-wifi', 'IPP11-M5-512-SLV', '512GB - Bạc',            'Bạc',            '512GB', 34990000, NULL, 4),
  ('xiaomi-pad-7', 'XM-PAD7-128-GRY', '8GB/128GB - Xám',        'Xám',        '8GB/128GB', 8990000, 8490000, 22),
  ('xiaomi-pad-7', 'XM-PAD7-256-BLU', '8GB/256GB - Xanh dương', 'Xanh dương', '8GB/256GB', 9990000, NULL,    12),
  ('lenovo-idea-tab-pro', 'LN-IDTP-256-GRY', '8GB/256GB - Xám', 'Xám', '8GB/256GB', 8490000, 7990000, 16),

  ('airpods-pro-3',            'AP-AIRPODSP3-WHT', 'Trắng', 'Trắng', NULL, 6790000, 6490000, 45),
  ('samsung-galaxy-buds3-fe',  'SS-BUDS3FE-BLK',   'Đen',   'Đen',   NULL, 2490000, 1990000, 50),
  ('samsung-galaxy-buds3-fe',  'SS-BUDS3FE-WHT',   'Trắng', 'Trắng', NULL, 2490000, 1990000, 35),
  ('sony-wh-1000xm6',          'SN-WH1000XM6-BLK', 'Đen',   'Đen',   NULL, 9490000, 8990000, 20),
  ('sony-wh-1000xm6',          'SN-WH1000XM6-SLV', 'Bạc',   'Bạc',   NULL, 9490000, 8990000, 12),
  ('logitech-mx-master-3s',    'LG-MXM3S-GRY',     'Xám',   'Xám',   NULL, 2490000, 2190000, 40),
  ('logitech-mx-master-3s',    'LG-MXM3S-WHT',     'Trắng', 'Trắng', NULL, 2490000, 2190000, 25),
  ('cap-usb-c-anker-240w',     'AK-C240W-BLK',     'Đen',   'Đen',   NULL,  290000,  250000, 150),
  ('cu-sac-anker-65w-gan',     'AK-GAN65W-WHT',    'Trắng', 'Trắng', NULL,  990000,  790000, 90)
) AS v (productSlug, sku, name, color, storage, price, salePrice, stock)
JOIN "Products" p ON p.slug = v.productSlug;

-- -----------------------------------------------------------------------------
-- 7. Descriptions ("Đặc điểm nổi bật" on the product page)
-- Plain text: a blank line starts a new paragraph, "- " lines become bullets.
-- -----------------------------------------------------------------------------
UPDATE "Products" p SET description = d.description
FROM (VALUES
  ('iphone-17-pro-max', 'Phiên bản lớn nhất của dòng iPhone 17 Pro, dành cho người cần màn hình rộng để xem phim, chơi game và chụp ảnh chuyên nghiệp.

- Màn hình 6.9 inch OLED 120Hz, sáng rõ ngoài trời
- Cụm 3 camera 48MP, zoom quang học 5x
- Pin lớn nhất từ trước đến nay trên iPhone'),
  ('iphone-17-pro', 'Sức mạnh của chip A19 Pro gói gọn trong thân máy 6.3 inch vừa tay, khung nhôm nguyên khối tản nhiệt tốt hơn.

- Chip A19 Pro, RAM 12GB, chơi game nặng mượt mà
- 3 camera 48MP, quay video ProRes
- Thiết kế nhôm nguyên khối bền và nhẹ'),
  ('iphone-17', 'Bản tiêu chuẩn năm nay được nâng cấp màn hình 120Hz, cuộn lướt mượt như dòng Pro.

- Màn hình 6.3 inch OLED 120Hz
- Camera kép 48MP chụp đêm tốt hơn
- Nhiều màu sắc trẻ trung'),
  ('iphone-16', 'Lựa chọn iPhone giá tốt với nút Camera Control tiện lợi và chip A18 tiết kiệm pin.

- Nút Camera Control chụp nhanh
- Chip A18 hỗ trợ Apple Intelligence
- Đang giảm giá hấp dẫn'),
  ('samsung-galaxy-s25-ultra', 'Flagship mạnh nhất của Samsung với bút S Pen tích hợp và bộ camera 200MP.

- Bút S Pen ghi chú, ký tên tiện lợi
- Camera chính 200MP, zoom 100x
- Galaxy AI dịch cuộc gọi, tóm tắt văn bản'),
  ('samsung-galaxy-z-fold7', 'Điện thoại gập mỏng nhẹ nhất của Samsung, mở ra là một chiếc máy tính bảng 8 inch.

- Màn hình chính 8 inch, làm việc đa nhiệm 3 ứng dụng
- Thân máy mỏng nhẹ khi gập
- Camera 200MP như dòng Ultra'),
  ('samsung-galaxy-a56-5g', 'Điện thoại tầm trung bền bỉ, được cập nhật hệ điều hành đến 6 năm.

- Màn hình Super AMOLED 120Hz
- Pin 5000 mAh, sạc nhanh 45W
- Chống nước IP67'),
  ('xiaomi-15t-pro', 'Camera hợp tác cùng Leica cho màu ảnh đẹp, sạc nhanh 90W đầy pin trong khoảng 30 phút.

- Camera Leica 50MP, ống kính tele
- Sạc nhanh 90W
- Màn hình AMOLED 144Hz'),
  ('xiaomi-redmi-note-14-pro-5g', 'Camera 200MP và chống nước IP68 trong tầm giá dưới 10 triệu.

- Camera chính 200MP
- Chống nước, chống bụi IP68
- Màn hình AMOLED 120Hz'),
  ('oppo-reno14-5g', 'Chuyên gia chụp chân dung với camera trước 50MP, thiết kế mỏng nhẹ thời trang.

- Camera trước và sau đều 50MP
- Pin 6000 mAh dùng thoải mái cả ngày
- Thân máy mỏng, nhiều màu đẹp'),
  ('vivo-v50-5g', 'Camera ZEISS cho ảnh chân dung sắc nét, pin 6000 mAh bền bỉ.

- Ống kính ZEISS, chụp chân dung xoá phông đẹp
- Pin 6000 mAh, sạc nhanh 90W
- Màn hình cong AMOLED 120Hz'),
  ('macbook-air-13-m4', 'Chiếc MacBook gọn nhẹ nhất, không quạt tản nhiệt nên hoàn toàn yên lặng, pin dùng cả ngày học tập và làm việc.

- Chip Apple M4, RAM 16GB
- Pin đến 18 giờ
- Nặng chỉ 1.24 kg'),
  ('macbook-pro-14-m5', 'Màn hình Liquid Retina XDR và chip M5 dành cho dân dựng phim, thiết kế và lập trình.

- Chip Apple M5, GPU 10 nhân
- Màn hình XDR độ sáng cao, chuẩn màu
- Nhiều cổng kết nối: HDMI, thẻ SD, Thunderbolt'),
  ('asus-vivobook-15', 'Laptop học tập và văn phòng giá tốt, màn hình 15.6 inch rộng rãi.

- Intel Core i5 thế hệ 13, RAM 16GB
- SSD 512GB khởi động nhanh
- Bàn phím có phím số'),
  ('asus-rog-strix-g16', 'Laptop gaming RTX 50 series, màn hình 165Hz cho trải nghiệm chơi game mượt mà.

- NVIDIA GeForce RTX 5060 8GB
- Màn hình QHD+ 165Hz
- Tản nhiệt mạnh, đèn RGB'),
  ('dell-inspiron-15-3530', 'Laptop bền bỉ cho dân văn phòng, bàn phím số tiện nhập liệu.

- Intel Core i5, RAM 16GB, SSD 512GB
- Màn hình Full HD 120Hz
- Thiết kế chắc chắn'),
  ('hp-pavilion-15', 'Thiết kế thanh lịch, loa B&O cho âm thanh hay hơn khi xem phim.

- Intel Core i5, RAM 16GB
- Loa B&O
- Vỏ kim loại sang trọng'),
  ('lenovo-thinkpad-e14-gen-6', 'Dòng ThinkPad doanh nhân nổi tiếng với bàn phím gõ êm và độ bền cao.

- Intel Core Ultra 5, RAM 16GB
- Bàn phím ThinkPad gõ êm, có TrackPoint
- Đạt chuẩn độ bền quân đội'),
  ('lenovo-legion-5', 'Laptop gaming mạnh mẽ với màn hình OLED 2.5K và tản nhiệt hiệu quả.

- AMD Ryzen 7, RAM 32GB, SSD 1TB
- RTX 5060 8GB
- Màn hình OLED 2.5K 165Hz'),
  ('acer-nitro-v-15', 'Laptop gaming nhập môn giá dễ tiếp cận cho học sinh, sinh viên.

- Intel Core i5, RTX 4050 6GB
- Màn hình 144Hz
- Dễ nâng cấp RAM và SSD'),
  ('ipad-air-11-m3-wifi', 'iPad Air với chip M3 mạnh mẽ, hỗ trợ Apple Pencil Pro để ghi chú và vẽ.

- Chip Apple M3
- Hỗ trợ Apple Pencil Pro, Magic Keyboard
- Màn hình Liquid Retina 11 inch'),
  ('samsung-galaxy-tab-s10-fe', 'Máy tính bảng kèm sẵn bút S Pen, phù hợp học tập và ghi chú.

- Tặng kèm bút S Pen
- Màn hình 10.9 inch 90Hz
- Pin 8000 mAh'),
  ('airpods-4', 'Tai nghe không dây của Apple với âm thanh không gian và hộp sạc USB-C.

- Âm thanh không gian cá nhân hoá
- Pin đến 30 giờ kèm hộp sạc
- Kết nối nhanh với iPhone'),
  ('cu-sac-samsung-25w', 'Củ sạc chính hãng Samsung, sạc siêu nhanh cho điện thoại Galaxy.

- Công suất 25W, cổng USB-C
- Chuẩn Super Fast Charging
- Nhỏ gọn, an toàn'),
  ('pin-du-phong-xiaomi-10000mah', 'Pin sạc dự phòng nhỏ gọn, sạc nhanh 2 chiều 22.5W.

- Dung lượng 10000 mAh
- Sạc nhanh 22.5W
- 2 cổng USB-A và USB-C'),
  ('iphone-air', 'iPhone mỏng nhất từ trước đến nay, chỉ 5.6 mm nhưng vẫn mang chip A19 Pro.

- Thân máy mỏng 5.6 mm, khung titan
- Chip A19 Pro, RAM 12GB
- Màn hình 6.5 inch 120Hz'),
  ('samsung-galaxy-z-flip7', 'Điện thoại gập vỏ sò nhỏ gọn, màn hình ngoài 4.1 inch dùng được nhiều ứng dụng.

- Màn hình ngoài 4.1 inch tràn viền
- Gập lại vừa túi áo
- Chụp ảnh rảnh tay với chế độ Flex'),
  ('samsung-galaxy-s25-fe', 'Cấu hình gần như flagship với Galaxy AI, giá dễ chịu hơn.

- Màn hình 6.7 inch 120Hz
- Galaxy AI đầy đủ tính năng
- Camera 50MP chống rung'),
  ('xiaomi-redmi-15c', 'Điện thoại giá rẻ với pin 6000 mAh và màn hình 6.9 inch lớn.

- Pin 6000 mAh dùng 2 ngày
- Màn hình 6.9 inch 120Hz
- Camera 50MP'),
  ('oppo-a5-pro', 'Bền bỉ chuẩn quân đội, chống nước IP69, chịu va đập tốt.

- Chống nước, chống bụi IP69
- Pin 5800 mAh
- Đạt chuẩn độ bền quân đội'),
  ('macbook-air-15-m4', 'MacBook Air màn hình 15 inch rộng rãi cho làm việc đa nhiệm, vẫn mỏng nhẹ.

- Màn hình 15.3 inch Liquid Retina
- Chip Apple M4, RAM 16GB
- 6 loa âm thanh sống động'),
  ('asus-zenbook-14-oled', 'Laptop mỏng nhẹ với màn hình OLED 3K rực rỡ, nặng chỉ 1.2 kg.

- Màn hình 14 inch 3K OLED 120Hz
- Intel Core Ultra 7, có NPU cho AI
- Nặng 1.2 kg'),
  ('hp-victus-15', 'Laptop gaming hiệu năng tốt trong tầm giá, màn hình 144Hz.

- AMD Ryzen 5, RTX 4050 6GB
- Màn hình Full HD 144Hz
- Tản nhiệt 2 quạt'),
  ('ipad-11-a16-wifi', 'iPad phổ thông với chip A16, nhiều màu trẻ trung, phù hợp học tập và giải trí.

- Chip Apple A16
- Màn hình 11 inch Liquid Retina
- 4 màu trẻ trung'),
  ('ipad-pro-11-m5-wifi', 'iPad mạnh nhất với chip M5 và màn hình OLED Tandem siêu sáng.

- Màn hình Ultra Retina XDR OLED
- Chip Apple M5
- Mỏng chỉ 5.3 mm'),
  ('xiaomi-pad-7', 'Máy tính bảng màn hình 3.2K 144Hz cho xem phim, học tập và làm việc.

- Màn hình 11.2 inch 3.2K 144Hz
- Snapdragon 7+ Gen 3
- Pin 8850 mAh'),
  ('lenovo-idea-tab-pro', 'Máy tính bảng màn hình lớn 12.7 inch, kèm bút cảm ứng.

- Màn hình 12.7 inch 3K 144Hz
- Kèm bút Tab Pen Plus
- 4 loa JBL'),
  ('airpods-pro-3', 'Tai nghe chống ồn chủ động mạnh mẽ, đo nhịp tim khi tập luyện.

- Chống ồn chủ động thế hệ mới
- Đo nhịp tim khi tập thể dục
- Chống nước IP57'),
  ('samsung-galaxy-buds3-fe', 'Tai nghe chống ồn ANC giá tốt cho người dùng Galaxy.

- Chống ồn chủ động ANC
- Pin đến 30 giờ kèm hộp sạc
- Thiết kế thanh cầm dễ điều khiển'),
  ('sony-wh-1000xm6', 'Tai nghe chụp tai chống ồn hàng đầu, đeo êm cả ngày.

- Chống ồn hàng đầu
- Pin 30 giờ, sạc 3 phút dùng 3 giờ
- Đệm tai mềm, đeo lâu không đau'),
  ('logitech-mx-master-3s', 'Chuột không dây cao cấp cho dân văn phòng và thiết kế.

- Cuộn siêu nhanh MagSpeed
- Click yên lặng
- Kết nối cùng lúc 3 thiết bị'),
  ('cap-usb-c-anker-240w', 'Cáp sạc bọc dù siêu bền, hỗ trợ sạc nhanh đến 240W cho cả laptop.

- Công suất 240W
- Bọc dù chống gãy
- Dài 1.8 m'),
  ('cu-sac-anker-65w-gan', 'Củ sạc GaN nhỏ gọn, sạc laptop và điện thoại cùng lúc.

- Công suất 65W, công nghệ GaN
- 2 cổng USB-C, 1 cổng USB-A
- Nhỏ hơn củ sạc thường')
) AS d (slug, description)
WHERE d.slug = p.slug;

-- -----------------------------------------------------------------------------
-- Home page banners (artwork drawn by web/scripts/generate-banner-images.mjs).
-- The text is laid over the picture by the web app; *En columns are used in English.
-- Admins change them in Admin > Banner, e.g. for a new promotion.
-- -----------------------------------------------------------------------------
INSERT INTO "Banners" (title, "titleEn", subtitle, "subtitleEn", "buttonText", "buttonTextEn", "imageUrl", "linkUrl", "sortOrder") VALUES
  ('Săn sale cuối năm', 'Year-end sale',
   'Điện thoại, laptop giá tốt – miễn phí giao hàng cho đơn từ 2 triệu',
   'Great prices on phones and laptops – free delivery from 2 million VND',
   'Mua ngay', 'Shop now', '/images/banners/sale-cuoi-nam.svg', '/san-pham?sort=price_asc', 1),
  ('Điện thoại mới nhất', 'The newest phones',
   'iPhone 17, Galaxy S25, Xiaomi 15T… chính hãng, đủ màu',
   'iPhone 17, Galaxy S25, Xiaomi 15T… genuine, every color',
   'Khám phá', 'Explore', '/images/banners/dien-thoai-moi.svg', '/san-pham?category=dien-thoai', 2),
  ('Laptop gaming', 'Gaming laptops',
   'ROG, Legion, Nitro, Victus – cấu hình mạnh cho mọi tựa game',
   'ROG, Legion, Nitro, Victus – power for every game',
   'Xem ngay', 'See more', '/images/banners/laptop-gaming.svg', '/san-pham?category=laptop&sort=price_desc', 3),
  ('Phụ kiện chính hãng', 'Genuine accessories',
   'Tai nghe, sạc nhanh, chuột không dây – đổi trả trong 30 ngày',
   'Headphones, fast chargers, wireless mice – 30-day returns',
   'Mua phụ kiện', 'Shop accessories', '/images/banners/phu-kien.svg', '/san-pham?category=phu-kien', 4);

COMMIT;

-- -----------------------------------------------------------------------------
-- Summary
-- -----------------------------------------------------------------------------
SELECT c.name AS category, COUNT(DISTINCT p.id) AS products, COUNT(pv.id) AS variants
FROM "Categories" c
LEFT JOIN "Products" p ON p."categoryId" = c.id
LEFT JOIN "ProductVariants" pv ON pv."productId" = p.id
GROUP BY c.name, c."sortOrder"
ORDER BY c."sortOrder";
