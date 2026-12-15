-- =============================================================================
-- Sample orders for the reports and the admin dashboard (Part 13).
-- ~150 orders spread over the last 60 days, owned by a demo customer.
-- Run:  npm run db:seed-orders   (safe to run again: it replaces its own orders)
--
-- These orders are HISTORY: they do not take stock from ProductVariants.
-- Prices are copied from the current variants, like a real order would.
-- =============================================================================

-- A DO block runs procedural code (PL/pgSQL: variables, loops) once, in one transaction:
-- any error rolls the whole script back
DO $$
DECLARE
  v_user_id    UUID;
  v_order_id   UUID;
  v_days_ago   INT;
  v_created_at TIMESTAMPTZ;
  v_roll       INT;
  v_status     VARCHAR(20);
  v_code       VARCHAR(20);
BEGIN
  -- The demo customer. The hash is not a real argon2 hash: nobody can log in with it.
  INSERT INTO "Users" (email, "passwordHash", "fullName", phone)
  VALUES ('khachmau@techstore.vn', 'not-a-real-hash', 'Khách mẫu', '0900000000')
  ON CONFLICT (email) DO NOTHING;

  SELECT id INTO v_user_id FROM "Users" WHERE email = 'khachmau@techstore.vn';

  -- Start over: remove the demo orders of a previous run (OrderItems: ON DELETE CASCADE)
  DELETE FROM "Orders" WHERE "userId" = v_user_id;

  FOR i IN 1..150 LOOP
    -- random() is a number in [0, 1): floor(random() * n) gives 0..n-1
    v_days_ago := floor(random() * 60);
    v_created_at := now() - make_interval(days => v_days_ago, mins => floor(random() * 1440)::int);
    v_roll := floor(random() * 100);

    -- Recent orders are still in progress, older ones are finished
    v_status := CASE
      WHEN v_days_ago < 2 AND v_roll < 60 THEN 'pending'
      WHEN v_days_ago < 4 AND v_roll < 60 THEN 'confirmed'
      WHEN v_days_ago < 6 AND v_roll < 60 THEN 'shipping'
      WHEN v_roll < 12 THEN 'cancelled'
      ELSE 'completed'
    END;

    v_order_id := gen_random_uuid();
    -- Same format as the API: TS + yyMMdd (Vietnam time) + 6 random characters
    v_code := 'TS' || to_char(v_created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYMMDD')
      || upper(left(replace(gen_random_uuid()::text, '-', ''), 6));

    -- Totals are 0 for now: CK_Orders_total (total = subtotal + shippingFee) still holds
    INSERT INTO "Orders" (id, code, "userId", status, "paymentMethod", subtotal, "shippingFee", total,
                          "shippingName", "shippingPhone", "shippingAddress", "createdAt", "updatedAt")
    VALUES (v_order_id, v_code, v_user_id, v_status,
            CASE WHEN v_roll % 3 = 0 THEN 'bank_transfer' ELSE 'cod' END,
            0, 0, 0, 'Khách mẫu', '0900000000', '1 Lê Lợi, Quận 1, TP.HCM',
            v_created_at, v_created_at);

    -- 1 or 2 random variants of active products, 1-2 units each (accessories up to 3)
    INSERT INTO "OrderItems" ("orderId", "variantId", "productName", "variantName", "unitPrice", quantity)
    SELECT v_order_id, v.id, p.name, v.name, COALESCE(v."salePrice", v.price),
      CASE WHEN COALESCE(v."salePrice", v.price) < 1000000 THEN 1 + floor(random() * 3)
           ELSE 1 + floor(random() * 2) END
    FROM "ProductVariants" v
    JOIN "Products" p ON p.id = v."productId"
    WHERE v."isActive" AND p."isActive"
    ORDER BY random() -- random order = random pick
    LIMIT 1 + v_roll % 2;

    -- Now the real totals, with the shop's shipping rule (free from 2,000,000)
    UPDATE "Orders" o SET
      subtotal = t.subtotal,
      "shippingFee" = CASE WHEN t.subtotal >= 2000000 THEN 0 ELSE 30000 END,
      total = t.subtotal + CASE WHEN t.subtotal >= 2000000 THEN 0 ELSE 30000 END
    FROM (SELECT SUM("unitPrice" * quantity) AS subtotal
          FROM "OrderItems" WHERE "orderId" = v_order_id) t
    WHERE o.id = v_order_id;
  END LOOP;
END $$;

-- What we just created
SELECT o.status, COUNT(*) AS orders, SUM(o.total) AS total
FROM "Orders" o
JOIN "Users" u ON u.id = o."userId"
WHERE u.email = 'khachmau@techstore.vn'
GROUP BY o.status ORDER BY orders DESC;
