-- Administrative connection; every fixture and mutation rolls back.
do $test$
declare
 ta uuid:=gen_random_uuid(); tb uuid:=gen_random_uuid();
 am uuid:=gen_random_uuid(); av uuid:=gen_random_uuid(); ao uuid:=gen_random_uuid(); ad uuid:=gen_random_uuid(); an uuid:=gen_random_uuid();
 um uuid:=gen_random_uuid(); uv uuid:=gen_random_uuid(); uo uuid:=gen_random_uuid(); ud uuid:=gen_random_uuid();
 created jsonb; r jsonb; rejected boolean; created_id uuid;
begin
 begin
  insert into public.tenant(id,nome) values(ta,'__team_test_a__'),(tb,'__team_test_b__');
  insert into auth.users(id,aud,role,email) select x,'authenticated','authenticated',x::text||'@test.invalid' from unnest(array[am,av,ao,ad,an])x;
  insert into public.usuario(id,auth_user_id,tenant_id,nome,email,perfil) values
   (um,am,ta,'Gerente Teste',am::text||'@test.invalid','GERENTE'),
   (uv,av,ta,'Vendedor Teste',av::text||'@test.invalid','VENDEDOR'),
   (uo,ao,tb,'Gerente Outra Loja',ao::text||'@test.invalid','GERENTE'),
   (ud,ad,null,'Desenvolvedor Teste',ad::text||'@test.invalid','DESENVOLVEDOR');
  perform set_config('request.jwt.claim.role','service_role',true);
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  execute 'set local role service_role';
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(am,tb,'validar',uo); exception when raise_exception then rejected:=sqlerrm like 'Apenas gerentes%'; end;
  if not rejected then raise exception 'FAIL: cross tenant'; end if;
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(av,ta,'validar',um); exception when raise_exception then rejected:=sqlerrm like 'Apenas gerentes%'; end;
  if not rejected then raise exception 'FAIL: seller authorization'; end if;
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(am,ta,'editar',um,'{"nome":"Gerente Teste","perfil":"VENDEDOR","versao":1}'); exception when raise_exception then rejected:=sqlerrm like 'Você não pode%'; end;
  if not rejected then raise exception 'FAIL: self demotion'; end if;
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(ad,ta,'status',um,'{"ativo":false,"versao":1}'); exception when raise_exception then rejected:=sqlerrm like 'Mantenha pelo menos%'; end;
  if not rejected then raise exception 'FAIL: last manager'; end if;
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(am,ta,'criar',null,jsonb_build_object('nome','Invalido','perfil','DESENVOLVEDOR','email',an::text||'@test.invalid','auth_user_id',an)); exception when raise_exception then rejected:=sqlerrm like 'Selecione Gerente%'; end;
  if not rejected then raise exception 'FAIL: developer escalation'; end if;
  created:=public.gerenciar_equipe_tenant(am,ta,'criar',null,jsonb_build_object('nome','Novo Usuario','perfil','VENDEDOR','email',an::text||'@test.invalid','auth_user_id',an));
  created_id:=(created->>'id')::uuid;
  r:=public.gerenciar_equipe_tenant(am,ta,'editar',created_id,'{"nome":"Novo Gerente","perfil":"GERENTE","versao":1}');
  if r->>'perfil'<>'GERENTE' or (r->>'versao')::int<>2 then raise exception 'FAIL: editing'; end if;
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(am,ta,'status',created_id,'{"ativo":false,"versao":1}'); exception when raise_exception then rejected:=sqlerrm like 'Conta alterada%'; end;
  if not rejected then raise exception 'FAIL: stale version'; end if;
  r:=public.gerenciar_equipe_tenant(am,ta,'status',created_id,'{"ativo":false,"versao":2}');
  if (r->>'ativo')::boolean then raise exception 'FAIL: disable'; end if;
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(an,ta,'validar',um); exception when raise_exception then rejected:=sqlerrm like 'Apenas gerentes%'; end;
  if not rejected then raise exception 'FAIL: disabled actor'; end if;
  r:=public.gerenciar_equipe_tenant(am,ta,'status',created_id,'{"ativo":true,"versao":3}');
  r:=public.gerenciar_equipe_tenant(am,ta,'senha',created_id,'{"versao":4}');
  r:=public.gerenciar_equipe_tenant(am,ta,'excluir',created_id,'{"versao":5}');
  if r->>'excluido_em' is null or (r->>'ativo')::boolean then raise exception 'FAIL: logical deletion'; end if;
  if (select count(*) from public.historico where entidade_id=created_id)<>6 then raise exception 'FAIL: audit'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claim.role','authenticated',true);
  perform set_config('request.jwt.claim.sub',av::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',av)::text,true);
  execute 'set local role authenticated';
  rejected:=false;
  begin update public.usuario set perfil='GERENTE' where id=uv; exception when insufficient_privilege then rejected:=true; end;
  if not rejected then raise exception 'FAIL: direct privilege escalation'; end if;
  rejected:=false;
  begin perform public.gerenciar_equipe_tenant(am,ta,'validar',um); exception when insufficient_privilege then rejected:=true; end;
  if not rejected then raise exception 'FAIL: service RPC exposed'; end if;
  rejected:=false;
  begin insert into public.cliente(tenant_id,nome) values(ta,'Denied'); exception when insufficient_privilege then rejected:=true; end;
  if not rejected then raise exception 'FAIL: seller changes clients'; end if;
  rejected:=false;
  begin perform public.finalizar_entrada_mercadoria(gen_random_uuid()); exception when raise_exception then rejected:=sqlerrm like 'Apenas gerentes%'; end;
  if not rejected then raise exception 'FAIL: legacy entry RPC bypass'; end if;
  if exists(select 1 from public.fornecedor) or exists(select 1 from public.pagamento) or exists(select 1 from public.historico) then raise exception 'FAIL: admin data visible to seller'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub',an::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',an)::text,true);
  execute 'set local role authenticated';
  if public.tem_acesso_tenant(ta) then raise exception 'FAIL: archived JWT still has access'; end if;
  execute 'reset role';
  raise exception using errcode='ZX001',message='Team tests passed';
 exception when sqlstate 'ZX001' then null;
 end;
end $test$;
select 'PASS: tenant isolation, manager RBAC, self/last-manager guards, create/edit/status/delete, stale versions, audit, seller read-only, legacy entry guard and disabled-session RLS; rolled back' as result;
