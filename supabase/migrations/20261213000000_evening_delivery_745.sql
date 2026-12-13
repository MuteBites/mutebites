-- Evening delivery 7:45–8:00 PM, ordering closes 6:30 PM (13 Dec 2026,
-- university rule: registrar / VC / chief warden). Lunch is unchanged
-- (before 12:45 PM → 1:45–2 PM).
--
-- Data only: no function or default encodes the normal-mode times — the app
-- writes them (NORMAL_TIMES in src/lib/admin/delivery-actions.ts and
-- setRestaurantActive() in src/lib/admin/actions.ts). This moves today's and
-- later normal-mode evening batches (cut-off 6:50 PM IST) to the new times,
-- and their open orders' promise with them. Lunch rows (cut-off 12:45 PM)
-- are untouched.

with moved as (
  update public.delivery_batches b
     set order_until  = (b.day + time '18:30') at time zone 'Asia/Kolkata',
         deliver_from = (b.day + time '19:45') at time zone 'Asia/Kolkata',
         deliver_at   = (b.day + time '20:00') at time zone 'Asia/Kolkata',
         updated_at   = now()
   where b.day >= date '2026-12-13'
     and (b.order_until at time zone 'Asia/Kolkata')::time = time '18:50'
  returning b.id, b.deliver_at
)
update public.orders o
   set promised_at = m.deliver_at
  from moved m
 where o.batch_id = m.id
   and o.status not in ('delivered', 'cancelled');
