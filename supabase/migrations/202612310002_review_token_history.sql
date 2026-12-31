alter table public.report_orders
  add column if not exists review_token_hashes text[] not null default '{}';

update public.report_orders
set review_token_hashes = array[review_token_hash]
where review_token_hash is not null
  and cardinality(review_token_hashes) = 0;
