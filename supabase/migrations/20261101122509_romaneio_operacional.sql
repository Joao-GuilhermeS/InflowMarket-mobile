create schema if not exists inflow_private;
revoke all on schema inflow_private from public, anon;
grant usage on schema inflow_private to authenticated;

alter table public.devolucao add column if not exists valor_abatido numeric(15,2);
alter table public.devolucao add column if not exists valor_estornado numeric(15,2);
alter table public.devolucao add constraint devolucao_rateio_check check (
  (valor_abatido is null and valor_estornado is null) or
  (valor_abatido is not null and valor_estornado is not null and valor_abatido >= 0 and valor_estornado >= 0 and valor_abatido + valor_estornado = valor_total)
);

create table public.romaneio_evento (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenant(id),
  venda_id uuid not null references public.venda(id),
  usuario_id uuid not null references public.usuario(id),
  tipo text not null check (tipo in ('SAIDA','ENTREGA','DEVOLUCAO','OBSERVACAO')),
  data timestamptz not null,
  detalhes jsonb not null check (jsonb_typeof(detalhes) = 'object'),
  chave uuid not null unique,
  devolucao_id uuid references public.devolucao(id),
  criado_em timestamptz not null default now()
);
create index romaneio_evento_venda_data on public.romaneio_evento(venda_id,data,id);
alter table public.romaneio_evento enable row level security;
create policy romaneio_evento_select on public.romaneio_evento for select to authenticated
  using (public.tem_acesso_tenant(tenant_id));
revoke all on public.romaneio_evento from anon, authenticated;
grant select on public.romaneio_evento to authenticated;

-- Private write boundary: validates the authenticated actor and tenant before
-- doing privileged, atomic inventory/financial operations. Not exposed by REST.
create function inflow_private.registrar_romaneio_evento(
  p_venda_id uuid, p_tipo text, p_data timestamptz, p_detalhes jsonb, p_chave uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_usuario public.usuario%rowtype;
  v_venda public.venda%rowtype;
  v_anterior public.romaneio_evento%rowtype;
  v_item public.item_venda%rowtype;
  v_produto public.produto%rowtype;
  v_linha record;
  v_id uuid;
  v_devolucao uuid;
  v_item_devolucao uuid;
  v_qtd numeric;
  v_acumulado numeric;
  v_total numeric(15,2) := 0;
  v_credito numeric(15,2);
  v_estorno numeric(15,2);
begin
  select * into v_usuario from public.usuario where auth_user_id = auth.uid() and ativo;
  if auth.uid() is null or v_usuario.id is null then raise exception 'Sessão inválida ou usuário inativo.'; end if;
  if p_tipo is null or p_tipo not in ('SAIDA','ENTREGA','DEVOLUCAO','OBSERVACAO') then raise exception 'Operação inválida.'; end if;
  if p_tipo = 'DEVOLUCAO' and v_usuario.perfil not in ('GERENTE','DESENVOLVEDOR') then raise exception 'Apenas gerentes podem registrar devoluções.'; end if;
  if p_chave is null then raise exception 'Identificador de tentativa obrigatório.'; end if;
  perform c.id from public.cliente c join public.venda v on v.cliente_id=c.id where v.id=p_venda_id for update of c;
  select * into v_venda from public.venda where id=p_venda_id for update;
  if v_venda.id is null or not public.tem_acesso_tenant(v_venda.tenant_id) then raise exception 'Venda não encontrada ou sem acesso a esta loja.'; end if;
  if v_venda.status = 'CANCELADA' then raise exception 'Não é possível movimentar uma venda cancelada.'; end if;
  perform id from public.romaneio where venda_id=p_venda_id for update;
  if not found then raise exception 'Romaneio não encontrado.'; end if;
  select * into v_anterior from public.romaneio_evento where chave=p_chave;
  if found then
    if v_anterior.venda_id is distinct from p_venda_id or v_anterior.tipo is distinct from p_tipo or v_anterior.data is distinct from p_data or v_anterior.detalhes is distinct from p_detalhes then
      raise exception 'Tentativa já registrada com outros dados. Recarregue o romaneio.';
    end if;
    return v_anterior.id;
  end if;
  if p_data is null or not isfinite(p_data) or p_data > now()+interval '1 minute' or p_data < v_venda.data_venda then raise exception 'Data inválida, futura ou anterior à venda.'; end if;
  if p_data < (select max(data) from public.romaneio_evento where venda_id=p_venda_id) then raise exception 'A data deve ser posterior ao último registro operacional.'; end if;
  if p_detalhes is null or jsonb_typeof(p_detalhes) <> 'object' or octet_length(p_detalhes::text)>100000 then raise exception 'Dados operacionais inválidos.'; end if;
  if length(coalesce(p_detalhes->>'observacao','')) > 2000 then raise exception 'A observação deve ter até 2000 caracteres.'; end if;
  if p_tipo='SAIDA' and (length(trim(coalesce(p_detalhes->>'entregador',''))) not between 1 and 150) then raise exception 'Informe o entregador.'; end if;
  if p_tipo='OBSERVACAO' and trim(coalesce(p_detalhes->>'observacao',''))='' then raise exception 'Informe a observação.'; end if;
  if p_tipo in ('ENTREGA','DEVOLUCAO') then
    if jsonb_typeof(p_detalhes->'itens') is distinct from 'array' or jsonb_array_length(p_detalhes->'itens')=0 then raise exception 'Informe pelo menos um item.'; end if;
    if exists(select 1 from jsonb_array_elements(p_detalhes->'itens') x group by x->>'item_id' having count(*)>1) then raise exception 'Item repetido na mesma operação.'; end if;
    for v_linha in select x->>'item_id' as item_id, x->>'quantidade' as quantidade from jsonb_array_elements(p_detalhes->'itens') x loop
      select * into v_item from public.item_venda where id=v_linha.item_id::uuid and venda_id=p_venda_id;
      if v_item.id is null then raise exception 'Item não pertence à venda.'; end if;
      v_qtd := v_linha.quantidade::numeric;
      if v_qtd is null or v_qtd::text in ('NaN','Infinity','-Infinity') or v_qtd<=0 or v_qtd<>round(v_qtd,3) then raise exception 'Quantidade inválida. Utilize até três casas decimais.'; end if;
      if p_tipo='ENTREGA' then
        select coalesce(sum((x->>'quantidade')::numeric),0) into v_acumulado from public.romaneio_evento e cross join lateral jsonb_array_elements(e.detalhes->'itens') x where e.venda_id=p_venda_id and e.tipo='ENTREGA' and x->>'item_id'=v_item.id::text;
      else
        select coalesce(sum(i.quantidade),0) into v_acumulado from public.item_devolucao i join public.devolucao d on d.id=i.devolucao_id where i.item_venda_id=v_item.id and d.status='REGISTRADA';
      end if;
      if v_qtd+v_acumulado>v_item.quantidade then raise exception 'Quantidade excede o saldo disponível do item.'; end if;
      v_total := v_total+round(v_qtd*v_item.preco_unitario,2);
    end loop;
  end if;
  if p_tipo='DEVOLUCAO' then
    v_credito := least(v_total,v_venda.saldo);
    v_estorno := v_total-v_credito;
    if trim(coalesce(p_detalhes->>'observacao',''))='' then raise exception 'Informe o motivo da devolução.'; end if;
    if v_estorno>0 and coalesce((p_detalhes->>'estorno_confirmado')::boolean,false)=false then raise exception 'Confirme o estorno externo dos valores já recebidos.'; end if;
    insert into public.devolucao(tenant_id,venda_id,usuario_id,valor_total,motivo,estorno_externo,data,valor_abatido,valor_estornado)
      values(v_venda.tenant_id,p_venda_id,v_usuario.id,v_total,p_detalhes->>'observacao',v_estorno>0,p_data,v_credito,v_estorno) returning id into v_devolucao;
    for v_linha in select i.id,x->>'quantidade' as quantidade from jsonb_array_elements(p_detalhes->'itens') x join public.item_venda i on i.id=(x->>'item_id')::uuid order by i.produto_id,i.id loop
      select * into v_item from public.item_venda where id=v_linha.id;
      select * into v_produto from public.produto where id=v_item.produto_id and tenant_id=v_venda.tenant_id for update;
      if v_produto.id is null then raise exception 'Produto inválido para esta loja.'; end if;
      v_qtd := v_linha.quantidade::numeric;
      insert into public.item_devolucao(devolucao_id,item_venda_id,produto_id,quantidade,valor_unitario,valor_total)
        values(v_devolucao,v_item.id,v_item.produto_id,v_qtd,v_item.preco_unitario,round(v_qtd*v_item.preco_unitario,2)) returning id into v_item_devolucao;
      update public.produto set quantidade_estoque=quantidade_estoque+v_qtd where id=v_produto.id;
      insert into public.movimentacao_estoque(tenant_id,produto_id,usuario_id,item_devolucao_id,tipo,quantidade,saldo_anterior,saldo_posterior,data)
        values(v_venda.tenant_id,v_produto.id,v_usuario.id,v_item_devolucao,'DEVOLUCAO',v_qtd,v_produto.quantidade_estoque,v_produto.quantidade_estoque+v_qtd,p_data);
    end loop;
    update public.venda set saldo=saldo-v_credito,status=case when saldo-v_credito=0 then 'PAGA'::public.status_venda when data_vencimento<(now() at time zone 'America/Sao_Paulo')::date then 'VENCIDA'::public.status_venda else 'EM_ABERTO'::public.status_venda end,data_atualizacao=now() where id=p_venda_id;
    update public.conta_cliente set saldo_devedor=(select coalesce(sum(saldo),0) from public.venda where cliente_id=v_venda.cliente_id and status<>'CANCELADA'),data_atualizacao=now() where cliente_id=v_venda.cliente_id;
  end if;
  insert into public.romaneio_evento(tenant_id,venda_id,usuario_id,tipo,data,detalhes,chave,devolucao_id)
    values(v_venda.tenant_id,p_venda_id,v_usuario.id,p_tipo,p_data,p_detalhes,p_chave,v_devolucao) returning id into v_id;
  insert into public.historico(tenant_id,usuario_id,entidade,entidade_id,tipo_operacao,descricao,valor_novo)
    values(v_venda.tenant_id,v_usuario.id,'romaneio',p_venda_id,p_tipo,'Registro operacional de romaneio',jsonb_build_object('evento_id',v_id,'devolucao_id',v_devolucao,'detalhes',p_detalhes));
  return v_id;
end $$;
revoke all on function inflow_private.registrar_romaneio_evento(uuid,text,timestamptz,jsonb,uuid) from public,anon;
grant execute on function inflow_private.registrar_romaneio_evento(uuid,text,timestamptz,jsonb,uuid) to authenticated;
create function public.registrar_romaneio_evento(p_venda_id uuid,p_tipo text,p_data timestamptz,p_detalhes jsonb,p_chave uuid)
returns uuid language sql security invoker set search_path='' as $$ select inflow_private.registrar_romaneio_evento(p_venda_id,p_tipo,p_data,p_detalhes,p_chave) $$;
revoke all on function public.registrar_romaneio_evento(uuid,text,timestamptz,jsonb,uuid) from public,anon;
grant execute on function public.registrar_romaneio_evento(uuid,text,timestamptz,jsonb,uuid) to authenticated;
