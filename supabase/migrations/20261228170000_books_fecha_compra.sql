-- Fecha de compra (opcional): el gasto de un libro cuenta en esta fecha si está puesta,
-- por ejemplo cuando lo leíste en digital y lo compraste en físico más tarde.
alter table public.books add column if not exists purchase_date date;
