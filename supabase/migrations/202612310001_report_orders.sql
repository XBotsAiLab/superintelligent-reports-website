create table if not exists public.report_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_order_id uuid not null unique,
  order_kind text not null default 'catalog' check (order_kind in ('catalog','request')),
  public_order_number text not null unique check (public_order_number ~ '^[0-9]{6}$'),
  report_id text not null,
  product_title text not null,
  product_summary text not null,
  product_price text not null,
  customer_name text not null,
  customer_email text not null,
  invoice_details text not null,
  customer_prompt text not null default '',
  status text not null default 'queued' check (status in ('queued','generating','awaiting_review','revision_requested','approved','failed')),
  revision_count integer not null default 0 check (revision_count >= 0),
  callback_token_hash text,
  review_token_hash text,
  presentation_path text,
  presentation_pptx_path text,
  claude_session_id text,
  claude_session_url text,
  review_notes text,
  failure_reason text,
  review_email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.report_orders enable row level security;
alter table public.report_orders add column if not exists presentation_pptx_path text;
revoke all on public.report_orders from anon, authenticated;
grant all on public.report_orders to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('presentations', 'presentations', false, 8388608, array['text/html', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public = false, file_size_limit = 8388608, allowed_mime_types = array['text/html', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
