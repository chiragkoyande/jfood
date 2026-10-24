-- Starting catalogue from the Jagruti Foods flyer. All prices are per kg
-- and remain editable from Products after setup.
insert into public.products (name, price_per_kg, description, image_url, active)
values
  (
    'Chakli',
    550.00,
    'Crisp, golden spirals seasoned the traditional way. A Diwali favourite made fresh in pure cooking oil.',
    '/products/chakli.webp',
    true
  ),
  (
    'Besan Laddu',
    700.00,
    'Soft, melt-in-the-mouth laddus made with fine besan and pure ghee. Perfect for gifting and celebrations.',
    '/products/besan-laddu.webp',
    true
  ),
  (
    'Shankarpali',
    500.00,
    'Light, crunchy diamond-shaped bites with a gently sweet finish. Ideal with chai and festive visitors.',
    '/products/shankarpali.webp',
    true
  ),
  (
    'Anarse',
    650.00,
    'Traditional hand-shaped rice-flour sweets, delicately crisp and finished with a touch of sweetness.',
    '/products/anarse.webp',
    true
  ),
  (
    'Karanji',
    600.00,
    'Golden pastry crescents filled with a fragrant coconut and dry-fruit mixture. A festive classic.',
    '/products/karanji.webp',
    true
  ),
  (
    'Poha Chivda',
    450.00,
    'Feather-light poha tossed with peanuts, curry leaves and warm spices for a moreish crunchy snack.',
    '/products/poha-chivda.webp',
    true
  )
on conflict do nothing;
