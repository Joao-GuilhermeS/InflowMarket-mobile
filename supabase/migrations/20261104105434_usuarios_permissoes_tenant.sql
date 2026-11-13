-- Team writes only via the authenticated server endpoint (Auth Admin API).
alter table public.usuario add column excluido_em timestamptz;
alter table public.usuario add column versao bigint not null default 1;
revoke insert, update, delete on public.usuario from authenticated, anon;

create or replace function public.gerenciar_equipe_tenant(
  p_actor uuid, p_tenant uuid, p_acao text, p_id uuid default null, p_dados jsonb default '{}'::jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  actor public.usuario%rowtype;
  alvo public.usuario%rowtype;
  papel public.perfil_usuario;
  habilitado boolean;
  nome_novo text;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'Operação exclusiva do servidor.'; end if;
  -- Serialize team mutations, including last-manager checks.
  perform id from public.tenant where id=p_tenant for update;
  if not found then raise exception 'Loja não encontrada.'; end if;
  select * into actor from public.usuario where auth_user_id=p_actor and ativo and excluido_em is null;
  if actor.id is null or actor.perfil not in ('GERENTE','DESENVOLVEDOR') or
     (actor.perfil <> 'DESENVOLVEDOR' and actor.tenant_id is distinct from p_tenant) then
    raise exception 'Apenas gerentes ativos desta loja podem gerenciar a equipe.';
  end if;
  if p_acao not in ('validar','criar','editar','status','excluir','senha') then raise exception 'Ação inválida.'; end if;
  if p_acao <> 'criar' then
    select * into alvo from public.usuario where id=p_id and tenant_id=p_tenant and excluido_em is null for update;
    if alvo.id is null or alvo.perfil='DESENVOLVEDOR' then raise exception 'Usuário não encontrado nesta loja.'; end if;
    if p_acao='validar' then return to_jsonb(alvo); end if;
    if (p_dados->>'versao')::bigint is distinct from alvo.versao then raise exception 'Conta alterada por outro operador. Atualize a lista.'; end if;
  end if;
  if p_acao in ('criar','editar') then
    if coalesce(p_dados->>'perfil','') not in ('GERENTE','VENDEDOR') then raise exception 'Selecione Gerente ou Vendedor.'; end if;
    papel := (p_dados->>'perfil')::public.perfil_usuario;
    nome_novo := trim(p_dados->>'nome');
    if nome_novo is null or length(nome_novo)<2 or length(nome_novo)>150 then raise exception 'Informe o nome completo (2 a 150 caracteres).'; end if;
  end if;
  if p_acao='criar' then
    if coalesce(p_dados->>'email','') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or length(p_dados->>'email')>150 then raise exception 'E-mail inválido.'; end if;
    insert into public.usuario(auth_user_id,tenant_id,nome,email,perfil)
    values((p_dados->>'auth_user_id')::uuid,p_tenant,nome_novo,lower(trim(p_dados->>'email')),papel) returning * into alvo;
  else
    habilitado := case when p_acao='status' then (p_dados->>'ativo')::boolean when p_acao='excluir' then false else alvo.ativo end;
    if habilitado is null then raise exception 'Status inválido.'; end if;
    if actor.id=alvo.id and (p_acao in ('excluir','status') or (p_acao='editar' and papel<>alvo.perfil)) then
      raise exception 'Você não pode desativar, excluir ou alterar o próprio perfil.';
    end if;
    if alvo.ativo and alvo.perfil='GERENTE' and (not habilitado or (p_acao='editar' and papel<>'GERENTE')) and
       not exists(select 1 from public.usuario where tenant_id=p_tenant and id<>alvo.id and ativo and excluido_em is null and perfil='GERENTE') then
      raise exception 'Mantenha pelo menos um gerente ativo nesta loja.';
    end if;
    if p_acao='senha' and not alvo.ativo then raise exception 'Ative a conta antes de redefinir a senha.'; end if;
    update public.usuario set nome=case when p_acao='editar' then nome_novo else nome end,
      perfil=case when p_acao='editar' then papel else perfil end,
      ativo=habilitado, excluido_em=case when p_acao='excluir' then now() else excluido_em end,
      versao=versao+1 where id=alvo.id returning * into alvo;
  end if;
  insert into public.historico(tenant_id,usuario_id,entidade,entidade_id,tipo_operacao,descricao,valor_novo)
    values(p_tenant,actor.id,'usuario',alvo.id,upper(p_acao),'Gestão da equipe do tenant',
      jsonb_build_object('nome',alvo.nome,'perfil',alvo.perfil,'ativo',alvo.ativo,'excluido_em',alvo.excluido_em));
  return to_jsonb(alvo);
end $$;
revoke all on function public.gerenciar_equipe_tenant(uuid,uuid,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.gerenciar_equipe_tenant(uuid,uuid,text,uuid,jsonb) to service_role;

-- Sellers consult clients and products; only administrators mutate registrations.
drop policy cliente_insert on public.cliente;
create policy cliente_insert on public.cliente for insert to authenticated with check(public.tem_acesso_tenant(tenant_id) and public.is_gerente_ou_desenvolvedor());
drop policy cliente_update on public.cliente;
create policy cliente_update on public.cliente for update to authenticated using(public.tem_acesso_tenant(tenant_id) and public.is_gerente_ou_desenvolvedor()) with check(public.tem_acesso_tenant(tenant_id) and public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.fornecedor as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.entrada_mercadoria as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.item_entrada as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.pagamento as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.pagamento_aplicacao as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.conta_cliente as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.devolucao as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.item_devolucao as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.cobranca as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.cobranca_venda as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.movimentacao_estoque as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());
create policy equipe_admin_only on public.historico as restrictive for all to authenticated using(public.is_gerente_ou_desenvolvedor()) with check(public.is_gerente_ou_desenvolvedor());

create or replace function public.finalizar_entrada_mercadoria(
    p_entrada_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
    v_usuario_id uuid;
    v_tenant_id uuid;
    v_entrada public.entrada_mercadoria%rowtype;
    v_item public.item_entrada%rowtype;
    v_produto public.produto%rowtype;
    v_valor_item numeric(15,2);
    v_valor_total numeric(15,2) := 0;
begin
    if not public.is_gerente_ou_desenvolvedor() then raise exception 'Apenas gerentes podem registrar entradas.'; end if;
    if auth.uid() is null then
        raise exception 'Usuário não autenticado';
    end if;

    select
        u.id,
        u.tenant_id
    into
        v_usuario_id,
        v_tenant_id
    from public.usuario u
    where u.auth_user_id = auth.uid();

    if v_usuario_id is null then
        raise exception 'Usuário não cadastrado no sistema';
    end if;

    select *
    into v_entrada
    from public.entrada_mercadoria
    where id = p_entrada_id
    for update;

    if v_entrada.id is null then
        raise exception 'Entrada de mercadoria não encontrada';
    end if;

    if v_tenant_id is not null
       and v_entrada.tenant_id <> v_tenant_id then
        raise exception 'Entrada pertence a outro tenant';
    end if;

    if v_entrada.status <> 'ABERTA' then
        raise exception 'Somente entradas abertas podem ser finalizadas';
    end if;

    if not exists (
        select 1
        from public.item_entrada ie
        where ie.entrada_id = p_entrada_id
    ) then
        raise exception 'A entrada deve possuir pelo menos um item';
    end if;

    if not exists (
        select 1
        from public.fornecedor f
        where f.id = v_entrada.fornecedor_id
          and f.tenant_id = v_entrada.tenant_id
    ) then
        raise exception 'Fornecedor inválido para esta entrada';
    end if;

    for v_item in
        select *
        from public.item_entrada
        where entrada_id = p_entrada_id
        order by id
    loop
        if v_item.quantidade <= 0 then
            raise exception 'A quantidade do item deve ser maior que zero';
        end if;

        if v_item.custo_unitario < 0 then
            raise exception 'O custo unitário não pode ser negativo';
        end if;

        select *
        into v_produto
        from public.produto
        where id = v_item.produto_id
          and tenant_id = v_entrada.tenant_id
        for update;

        if v_produto.id is null then
            raise exception 'Produto inválido para esta entrada';
        end if;

        v_valor_item :=
            round(
                v_item.quantidade * v_item.custo_unitario,
                2
            );

        update public.item_entrada
        set valor_total = v_valor_item
        where id = v_item.id;

        v_valor_total :=
            v_valor_total + v_valor_item;

        update public.produto
        set quantidade_estoque =
            quantidade_estoque + v_item.quantidade
        where id = v_produto.id;

        insert into public.movimentacao_estoque (
            tenant_id,
            produto_id,
            usuario_id,
            item_entrada_id,
            tipo,
            quantidade,
            saldo_anterior,
            saldo_posterior
        )
        values (
            v_entrada.tenant_id,
            v_produto.id,
            v_usuario_id,
            v_item.id,
            'ENTRADA',
            v_item.quantidade,
            v_produto.quantidade_estoque,
            v_produto.quantidade_estoque + v_item.quantidade
        );
    end loop;

    update public.entrada_mercadoria
    set
        valor_total = v_valor_total,
        status = 'FINALIZADA'
    where id = p_entrada_id;

    return p_entrada_id;
end;
$$;

revoke all
on function public.finalizar_entrada_mercadoria(uuid)
from public;

grant execute
on function public.finalizar_entrada_mercadoria(uuid)
to authenticated;
revoke all on function public.finalizar_entrada_mercadoria(uuid) from public,anon;
grant execute on function public.finalizar_entrada_mercadoria(uuid) to authenticated;
