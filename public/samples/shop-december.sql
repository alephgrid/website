-- December for the made-up shop of shop.sql: 1,900 more orders, and one corrected order.
--
--   psql -d shop -f shop-december.sql
INSERT INTO sales.orders (id, day, region, product, quantity, amount)
SELECT i,
       date '2026-12-01' + (i::bigint * 7919 % 27)::integer,
       (array['North', 'North', 'North', 'North', 'South', 'South', 'South', 'East', 'East', 'West'])[1 + (i::bigint * 104729 % 1009 % 10)],
       p.name,
       1 + i * 31 % 6,
       p.price * (1 + i * 31 % 6)
FROM generate_series(20001, 21900) AS i
JOIN (VALUES (0, 'Mug', 8.50), (1, 'Lamp', 38.50), (2, 'Chair', 89.00), (3, 'Clock', 24.75), (4, 'Basket', 15.20))
     AS p (n, name, price) ON p.n = i::bigint * 15485863 % 997 % 5
ORDER BY i;

UPDATE sales.orders SET quantity = quantity + 1, amount = amount / quantity * (quantity + 1), updated_at = now() WHERE id = 1;
