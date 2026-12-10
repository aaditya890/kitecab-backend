-- 013: names of the other people travelling on a booking (admin only).
-- One name per line. Printed under the customer's name on the invoice PDF.
alter table public.bookings add column if not exists co_passengers text;

comment on column public.bookings.co_passengers is
  'Other passengers travelling with the customer, one name per line (entered by the office).';
