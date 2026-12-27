# Writes 2,000,000 made-up orders, with mistakes in them, as CSV:
#
#   awk -f make-big-orders.awk > big_orders.csv
#
# The file is the same on every computer, 79 MB. The mistakes:
# spaces and small letters in the region, regions with a typing error, regions left empty,
# amounts that are not a number, amounts 1,000 times too high, and orders written twice.
function draw(n) { seed = (seed * 69621) % 2147483647; return int(seed / 2147483647 * n) }
BEGIN {
  seed = 20270104
  split("North South East West", region, " ")
  split("Mug Lamp Chair Clock Basket Blanket Notebook Backpack Umbrella", product, " ")
  split("850 3850 8900 2475 1520 4200 425 6400 1790", cents, " ")
  split("31 28 31 30 31 30 31 31 30 31 30 31", days, " ")
  print "order_id,day,region,product,quantity,amount"
  for (i = 1; i <= 2000000; i++) {
    m = 1 + draw(12)
    r = region[1 + draw(4)]
    p = 1 + draw(9)
    q = 1 + draw(6)
    c = cents[p] * q
    amount = sprintf("%d.%02d", int(c / 100), c % 100)
    if (i % 100 == 7) r = tolower(r) " "
    else if (i % 5000 == 11) r = "Nroth"
    else if (i % 1000 == 13) r = ""
    if (i % 70000 == 69000) amount = "n/a"
    else if (i % 250000 == 17) amount = c * 10 ".00"
    line = sprintf("%d,2026-%02d-%02d,%s,%s,%d,%s", i, m, 1 + draw(days[m]), r, product[p], q, amount)
    print line
    if (i % 4000 == 0) print line
  }
}
