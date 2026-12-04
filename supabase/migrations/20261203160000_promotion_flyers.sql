alter table public.promotions
  add column if not exists image_urls text[] not null default '{}';

update public.promotions
set image_urls = array[image_url]
where image_url is not null
  and cardinality(image_urls) = 0;

notify pgrst, 'reload schema';
