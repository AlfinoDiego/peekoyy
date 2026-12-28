begin;
alter table miles_away.orders add column if not exists snapshot jsonb;
create or replace function public.mas_shop(actor uuid, op text, args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 p miles_away.players;
 o miles_away.orders;
 product miles_away.products;
 boss boolean;
 result jsonb;
 ref text:=lower(btrim(args->>'reference'));
begin
 if op='catalog' then
  return coalesce((select jsonb_agg(jsonb_build_object('code',code,'name',name,'price',price) order by price) from miles_away.products where active),'[]');
 end if;
 if actor is null or not exists(select from auth.identities where user_id=actor and provider='google') then raise exception 'login'; end if;
 select exists(select from miles_away.admins where auth_id=actor and role='admin') into boss;
 insert into miles_away.players(auth_id) values(actor) on conflict(auth_id) do nothing;
 select * into strict p from miles_away.players where auth_id=actor;
 if p.is_banned then raise exception 'blocked'; end if;
 if op='profile' then
  return jsonb_build_object('admin',boss,'id',p.player_id,
   'characters',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name)) from miles_away.characters where player_id=p.id),'[]'));
 end if;
 if op in ('mine','queue') then
  if op='queue' and not boss then raise exception 'admin'; end if;
  select jsonb_agg(q) into result from (
   select a.id,a.status,a.amount,a.payment_method,a.created_at,c.name as recipient,a.snapshot->>'name' as title
   from miles_away.orders a join miles_away.characters c on c.id=a.character_id and c.player_id=a.player_id
   where (op='mine' and a.player_id=p.id) or (op='queue' and a.status='review')
   order by a.created_at desc limit 100) q;
  return coalesce(result,'[]');
 end if;
 if op='create' then
  select * into strict product from miles_away.products where active and code=args->>'code';
  if not exists(select from miles_away.characters where player_id=p.id and id=(args->>'character')::uuid) then raise exception 'character'; end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if (select count(*) from miles_away.orders where player_id=p.id and created_at>now()-interval '1 hour')>=10 then raise exception 'limit'; end if;
  insert into miles_away.orders(player_id,character_id,product_id,payment_method,amount,status,snapshot)
   values(p.id,(args->>'character')::uuid,product.id,args->>'method',
   product.price+case when args->>'method'='saweria' then 1500 else 0 end,'pending',to_jsonb(product)) returning * into o;
  return to_jsonb(o.id);
 end if;
 select * into strict o from miles_away.orders where id=(args->>'id')::uuid for update;
 if o.snapshot is null or not exists(select from miles_away.characters where player_id=o.player_id and id=o.character_id) then raise exception 'recipient'; end if;
 if op in ('upload','submit') and o.player_id=p.id and o.status='pending' then
  if op='upload' then return to_jsonb(o.id); end if;
  if not exists(select from storage.objects where bucket_id='miles-away-receipts' and name=o.id::text||'/proof' and metadata->>'mimetype' in ('image/jpeg','image/png','image/webp') and (metadata->>'size')::bigint between 1 and 5242880) then raise exception 'proof'; end if;
  insert into miles_away.payments(order_id,receipt_path) values(o.id,o.id::text||'/proof');
  update miles_away.orders set status='review' where id=o.id;
  return 'true';
 end if;
 if boss and o.status='review' and op in ('proof','approve','reject') then
  if op='proof' then return to_jsonb(o.id); end if;
  if op='approve' then
   if ref is null or length(ref) not between 6 and 128 then raise exception 'reference'; end if;
   update miles_away.payments set verified=true,provider_reference=o.payment_method||':'||ref where order_id=o.id and not verified;
   if not found then raise exception 'payment'; end if;
   insert into miles_away.rewards(player_id,character_id,order_id,reward_data,message)
    values(o.player_id,o.character_id,o.id,o.snapshot->'rewards',o.snapshot->>'name');
   update miles_away.orders set status='approved',approved_at=now() where id=o.id;
  else
   update miles_away.orders set status='rejected' where id=o.id;
  end if;
  insert into miles_away.audit_logs(admin_id,action,details) values(actor,op,jsonb_build_object('order',o.id));
  return 'true';
 end if;
 raise exception 'denied';
end $$;
revoke all on function public.mas_shop(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.mas_shop(uuid,text,jsonb) to service_role;
commit;
