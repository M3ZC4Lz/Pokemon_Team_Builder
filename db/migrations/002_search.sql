-- Search indexes. pg_trgm ไม่มีในทุก environment (เช่น PGlite) → ข้ามแบบไม่ให้ migration fail
do $$
begin
  begin
    create extension if not exists pg_trgm;
  exception when others then
    raise notice 'pg_trgm unavailable — skipping trigram indexes';
    return;
  end;

  execute 'create index if not exists pokemon_form_name_trgm on pokemon_form using gin (name_en gin_trgm_ops)';
  execute 'create index if not exists move_name_trgm on move using gin (name_en gin_trgm_ops)';
end
$$;
