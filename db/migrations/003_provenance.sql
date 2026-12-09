-- Provenance ระดับ field: แยกค่าที่มาจาก Serebii กับค่าที่เราเติมเอง

create table field_provenance (
  entity_kind text not null,            -- 'item' | 'move' | 'move_version_data' | ...
  entity_id   text not null,
  field       text not null,
  source_id   text not null references source(id),
  status      verification_status not null,
  notes       text,
  primary key (entity_kind, entity_id, field)
);

create index field_provenance_entity_idx on field_provenance (entity_kind, entity_id);

create view v_row_provenance as
select entity_kind,
       entity_id,
       count(*)                                          as fields,
       count(*) filter (where status = 'VERIFIED')         as verified_fields,
       count(*) filter (where status <> 'VERIFIED')        as unverified_fields,
       bool_or(status <> 'VERIFIED')                      as has_unverified
from field_provenance
group by entity_kind, entity_id;
