-- Administrative logical export only. Run in Supabase SQL Editor.
begin;
create or replace function public.guild_backup_export_v299()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t text;
  rows_json jsonb;
  result jsonb := '{}'::jsonb;
  missing jsonb := '[]'::jsonb;
begin
  if auth.uid() is null or not coalesce(public.is_site_admin(), false) then
    raise exception 'Только администрация' using errcode = '42501';
  end if;
  foreach t in array array['profiles','treasury_transactions','treasury_requests','storage_items','storage_transactions','storage_requests','storage_craft_batches','storage_manual_batch_tokens_2763','guild_property','guild_cart_loans','guild_shop','guild_shop_history','market_ads','market_ad_items','market_deals_v2823','market_reactions_v2822','work_tasks','work_reports','guild_events','guild_event_attendees','guild_documents','guild_chronicle','guild_decrees','guild_decree_officers','guild_rank_descriptions','guild_award_types','guild_award_grants','guild_map_markers','guild_map_routes','guild_gallery','guild_admin_audit'] loop
    if pg_catalog.to_regclass('public.' || t) is null then
      missing := missing || pg_catalog.jsonb_build_array(t);
      continue;
    end if;
    if t = 'profiles' then
      select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) into rows_json from (select id,discord_username,character_first_name,character_last_name,character_age,profession,crafts,jobs,masteries,about,character_photo_url,membership_status,game_rank,created_at from public.profiles) p;
    else
      execute pg_catalog.format('select coalesce(jsonb_agg(to_jsonb(r)), ''[]''::jsonb) from public.%I r',t) into rows_json;
    end if;
    result := result || pg_catalog.jsonb_build_object(t,rows_json);
  end loop;
  return pg_catalog.jsonb_build_object('schema_version',2,'created_at',pg_catalog.statement_timestamp(),'tables',result,'missing_tables',missing);
end;
$$;
revoke all on function public.guild_backup_export_v299() from public, anon, authenticated;
grant execute on function public.guild_backup_export_v299() to authenticated;
commit;
