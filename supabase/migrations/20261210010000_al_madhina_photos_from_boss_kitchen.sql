-- Data only — Al Madhina Fast Food's dishes use Boss Kitchen's uploaded photos
-- (the same Storage files; Boss Kitchen is removed). Changing one of these
-- photos in the admin deletes the shared file, so Boss Kitchen would lose it.

update public.dishes d
set photo_path = b.photo_path
from (values
  ('Veg Fried Rice', 'Veg Fried Rice'),
  ('Veg Fried Noodles', 'Veg Noodles'),
  ('Veg Manchurian', 'Veg Manchurian'),
  ('Egg Fried Rice', 'Egg Fried Rice'),
  ('Egg Fried Noodles', 'Egg Noodles'),
  ('Egg Manchurian', 'Egg Manchurian'),
  ('Double Egg Fried Rice', 'Egg Fried Rice'),
  ('Double Egg Fried Noodles', 'Egg Noodles'),
  ('Chicken Fried Rice', 'Chicken Fried Rice'),
  ('Chicken Fried Noodles', 'Chicken Noodles'),
  ('Chicken Manchurian', 'Chicken Manchurian'),
  ('Double Egg Chicken Rice', 'Chicken Fried Rice'),
  ('Double Egg Chicken Noodles', 'Chicken Noodles'),
  ('Double Egg Chicken Manchurian', 'Chicken Manchurian'),
  ('Chilli Chicken', 'Chilli Chicken (Pepper & Garlic)')
) as m (dish, boss_dish)
join public.dishes b on b.name = m.boss_dish
join public.restaurants br on br.id = b.restaurant_id and br.name = 'Boss Kitchen'
where d.name = m.dish
  and d.restaurant_id = (select id from public.restaurants where name = 'Al Madhina Fast Food');
