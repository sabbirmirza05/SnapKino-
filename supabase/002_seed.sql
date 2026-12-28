-- SnapKino seed data. Safe to re-run (upserts).
begin;

insert into public.store_settings (id, store_name, tagline, default_theme, support_phone, support_email,
  facebook_url, instagram_url, size_guide, return_policy, privacy_policy, terms,
  inside_dhaka_fee, outside_dhaka_fee, free_delivery_threshold)
values (1, 'SnapKino', 'Garments in motion & light — designed in Dhaka.', 'cyan', '01700000000', 'hello@snapkino.com',
  'https://facebook.com/snapkino', 'https://instagram.com/snapkino',
  '[{"size":"S","chest":"38","length":"27","shoulder":"17"},
    {"size":"M","chest":"40","length":"28","shoulder":"18"},
    {"size":"L","chest":"42","length":"29","shoulder":"19"},
    {"size":"XL","chest":"44","length":"30","shoulder":"20"}]'::jsonb,
  E'Returns & Exchanges\n\nYou may request an exchange or return within 7 days of delivery. Items must be unworn, unwashed, and have original tags.\n\nTo start a return, call or message our support with your Order ID. Refunds are issued to your original bKash/Nagad number within 5 working days after we receive the item. Delivery charges are non-refundable unless the item was faulty.',
  E'Privacy Policy\n\nWe collect your name, phone number and address only to deliver your order. We never sell your data. Payment transaction IDs are used solely to verify your payment.',
  E'Terms & Conditions\n\nPrices are in Bangladeshi Taka (BDT) and include VAT. Orders are confirmed after payment verification (bKash/Nagad) or by phone (Cash on Delivery). SnapKino may cancel orders with incorrect information.',
  70, 130, 3000)
on conflict (id) do nothing;

insert into public.payment_methods (code, label, enabled, account_number, account_type, instructions, requires_trx, sort_order) values
  ('bkash', 'bKash', true, '01700000000', 'Personal', 'Send Money to the number above, then enter your bKash number and the TrxID from the confirmation SMS.', true, 1),
  ('nagad', 'Nagad', true, '01800000000', 'Personal', 'Send Money to the number above, then enter your Nagad number and the TxnID from the confirmation SMS.', true, 2),
  ('cod', 'Cash on Delivery', true, '', '', 'Pay the courier in cash when your parcel arrives. We will call to confirm.', false, 3),
  ('card', 'Card', false, '', '', 'Card payments via our secure gateway (coming soon).', false, 4)
on conflict (code) do nothing;

insert into public.products (slug, name, category, description, fit_notes, price, compare_at_price, front_image, back_image, colors, on_rail, rail_order) values
  ('pool-rail-linen-shirt', 'Pool Rail Linen Shirt', 'Shirts', 'Breathable pure linen camp-collar shirt cut for humid Dhaka afternoons.', 'Relaxed fit. Model is 5''10" wearing M. Size down for a closer fit.', 2450, 2900, '/products/linen-shirt-front.png', '/products/linen-shirt-back.png', '[{"name":"Aqua","hex":"#9fd8d6"},{"name":"Chalk","hex":"#efede6"}]', true, 1),
  ('tide-boxy-tee', 'Tide Boxy Tee', 'T-Shirts', '240 GSM combed cotton tee with a dropped shoulder and tiny chest embroidery.', 'Boxy, cropped fit. True to size.', 990, null, '/products/boxy-tee-front.png', '/products/boxy-tee-back.png', '[{"name":"Off-White","hex":"#f2efe8"},{"name":"Navy","hex":"#1f2a44"}]', true, 2),
  ('lane-overshirt', 'Lane Overshirt', 'Outerwear', 'Mid-weight cotton twill overshirt with flap pockets and horn buttons.', 'Regular fit, layer-friendly. Size up for an oversized look.', 3200, null, '/products/overshirt-front.png', '/products/overshirt-back.png', '[{"name":"Deep Navy","hex":"#1c2541"}]', true, 3),
  ('chlorine-wide-trouser', 'Chlorine Wide Trouser', 'Trousers', 'Pleated wide-leg cotton trousers with an elasticated back waist.', 'High rise, wide leg. S=28-30, M=30-32, L=32-34, XL=34-36 waist.', 2800, null, '/products/trouser-front.png', '/products/trouser-back.png', '[{"name":"Stone","hex":"#d8cbb3"}]', true, 4),
  ('deck-knit-polo', 'Deck Knit Polo', 'Polos', 'Open johnny-collar knitted polo in a soft cotton blend.', 'Slim through the body. True to size.', 1890, 2200, '/products/polo-front.png', '/products/polo-back.png', '[{"name":"Teal","hex":"#2a7f7f"}]', true, 5),
  ('shore-cotton-panjabi', 'Shore Cotton Panjabi', 'Panjabi', 'Fine cotton panjabi with tonal blue placket embroidery — Eid and everyday.', 'Regular fit, knee length. True to size.', 3500, null, '/products/panjabi-front.png', '/products/panjabi-back.png', '[{"name":"White","hex":"#f7f7f4"}]', true, 6)
on conflict (slug) do nothing;

insert into public.product_stock (product_id, size, stock)
select p.id, s.size, s.stock
from public.products p
cross join (values ('S', 8), ('M', 14), ('L', 10), ('XL', 0)) as s(size, stock)
on conflict (product_id, size) do nothing;

insert into public.lookbook_cards (eyebrow, title, body, image_url, link_url, link_label, sort_order)
select * from (values
  ('Chapter 01', 'Caustic Noon', 'Aqua linen catches rippling pool light — breathable layers for the hottest hour.', '/lookbook/pool-light.png', '#catalog', 'Shop linen', 1),
  ('Chapter 02', 'Rooftop Stride', 'Twill overshirts and boxy tees in motion above the city at golden hour.', '/lookbook/motion.png', '#catalog', 'Shop layers', 2),
  ('Chapter 03', 'Blue Dusk', 'A white cotton panjabi beside checkerboard tiles as the evening cools.', '/lookbook/shore.png', '#catalog', 'Shop panjabi', 3)
) v(eyebrow, title, body, image_url, link_url, link_label, sort_order)
where not exists (select 1 from public.lookbook_cards);

insert into public.coupons (code, description, discount_type, value, max_discount, min_subtotal) values
  ('WELCOME10', '10% off your first order (max ৳500)', 'percent', 10, 500, 1000)
on conflict (code) do nothing;

commit;
