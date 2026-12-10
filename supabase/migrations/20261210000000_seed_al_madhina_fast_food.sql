-- Data only — Al Madhina Fast Food: 4 sections, 28 dishes, from its printed
-- menu (spellings like "Liteweight" kept as printed). Created switched off;
-- the admin turns it on in Kitchen.

with r as (
  insert into public.restaurants (name, phone, description, cuisine_tags, is_active)
  values ('Al Madhina Fast Food', '+918247075652', 'Starters, fried rice & noodles',
          array['Starters', 'Chicken', 'Fried Rice', 'Noodles', 'Chinese'], false)
  returning id
),
c as (
  insert into public.dish_categories (restaurant_id, name, sort_order)
  select r.id, v.name, v.sort_order
  from r, (values ('Starters', 0), ('Veg Items', 1), ('Egg Items', 2), ('Chicken Items', 3))
    as v (name, sort_order)
  returning id, name
)
insert into public.dishes (restaurant_id, category_id, name, price, is_veg, note, sort_order)
select r.id, c.id, v.name, v.price, v.is_veg, null, v.sort_order
from (values
    ('Starters', 'Chicken 65', 180, false, 0),
    ('Starters', 'Chicken Wings Dry (8 Pcs)', 150, false, 1),
    ('Starters', 'Chicken Wings Fry (8 Pcs)', 150, false, 2),
    ('Starters', 'Chicken Wings Liteweight (8 Pcs)', 170, false, 3),
    ('Starters', 'Chilli Chicken', 180, false, 4),
    ('Starters', 'Lollipop Fry (4 Pcs)', 130, false, 5),
    ('Starters', 'Lollipop Liteweight (4 Pcs)', 170, false, 6),
    ('Starters', 'Lollipop Dry (4 Pcs)', 170, false, 7),
    ('Starters', 'Joint Fry (2 Pcs)', 150, false, 8),
    ('Starters', 'Joint Dry (2 Pcs)', 130, false, 9),
    ('Starters', 'Joint Liteweight (2 Pcs)', 170, false, 10),
    ('Starters', 'Al-Madhina Special Chicken', 180, false, 11),
    ('Starters', 'Kottimera Chicken', 180, false, 12),
    ('Starters', 'Chicken Roast Fry (8 Pcs)', 130, false, 13),
    ('Veg Items', 'Veg Fried Rice', 100, true, 0),
    ('Veg Items', 'Veg Fried Noodles', 100, true, 1),
    ('Veg Items', 'Veg Manchurian', 100, true, 2),
    ('Egg Items', 'Egg Fried Rice', 110, false, 0),
    ('Egg Items', 'Egg Fried Noodles', 110, false, 1),
    ('Egg Items', 'Egg Manchurian', 110, false, 2),
    ('Egg Items', 'Double Egg Fried Rice', 120, false, 3),
    ('Egg Items', 'Double Egg Fried Noodles', 120, false, 4),
    ('Chicken Items', 'Chicken Fried Rice', 130, false, 0),
    ('Chicken Items', 'Chicken Fried Noodles', 130, false, 1),
    ('Chicken Items', 'Chicken Manchurian', 130, false, 2),
    ('Chicken Items', 'Double Egg Chicken Rice', 140, false, 3),
    ('Chicken Items', 'Double Egg Chicken Noodles', 140, false, 4),
    ('Chicken Items', 'Double Egg Chicken Manchurian', 200, false, 5)
) as v (category, name, price, is_veg, sort_order)
join c on c.name = v.category
cross join r;
