-- A made-up shop with 20,000 orders, for the guide "From a database to a report".
-- Run it once, as a user who may create databases:
--
--   psql -d postgres -f shop.sql
--
-- It makes the database "shop" and a user who can only read. The rows are the same on every computer.
-- To remove both again: DROP DATABASE shop; DROP ROLE alephgrid_read;
CREATE DATABASE shop;
\connect shop

CREATE SCHEMA sales;
CREATE TABLE sales.orders (
  id         integer PRIMARY KEY,
  day        date NOT NULL,
  region     text NOT NULL,
  product    text NOT NULL,
  quantity   integer NOT NULL,
  amount     numeric(12,2) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO sales.orders (id, day, region, product, quantity, amount)
SELECT i,
       date '2026-01-01' + (i::bigint * 7919 % 334)::integer,
       (array['North', 'North', 'North', 'North', 'South', 'South', 'South', 'East', 'East', 'West'])[1 + (i::bigint * 104729 % 1009 % 10)],
       p.name,
       1 + i * 31 % 6,
       p.price * (1 + i * 31 % 6)
FROM generate_series(1, 20000) AS i
JOIN (VALUES (0, 'Mug', 8.50), (1, 'Lamp', 38.50), (2, 'Chair', 89.00), (3, 'Clock', 24.75), (4, 'Basket', 15.20))
     AS p (n, name, price) ON p.n = i::bigint * 15485863 % 997 % 5
ORDER BY i;

-- The user for Alephgrid. It can read this one table and change nothing.
CREATE ROLE alephgrid_read LOGIN PASSWORD 'read-only-example';
GRANT USAGE ON SCHEMA sales TO alephgrid_read;
GRANT SELECT ON sales.orders TO alephgrid_read;
