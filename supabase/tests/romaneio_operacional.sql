-- All fixtures and writes are rolled back inside a subtransaction.
do $validation$
declare
  ta uuid:=gen_random_uuid(); tb uuid:=gen_random_uuid(); am uuid:=gen_random_uuid(); av uuid:=gen_random_uuid();
  um uuid:=gen_random_uuid(); uv uuid:=gen_random_uuid(); ca uuid:=gen_random_uuid(); cb uuid:=gen_random_uuid();
  va uuid:=gen_random_uuid(); vb uuid:=gen_random_uuid(); v_produto_id uuid:=gen_random_uuid(); item uuid:=gen_random_uuid();
  chave uuid:=gen_random_uuid(); evento uuid; repetido uuid; rejeitado boolean; transacao timestamptz:=now(); detalhes jsonb;
begin
  begin
    insert into public.tenant(id,nome) values(ta,'__rom_validation_a__'),(tb,'__rom_validation_b__');
    insert into auth.users(id,aud,role,email) values(am,'authenticated','authenticated',am::text||'@rom-validation.invalid'),(av,'authenticated','authenticated',av::text||'@rom-validation.invalid');
    insert into public.usuario(id,auth_user_id,tenant_id,nome,email,perfil) values(um,am,ta,'Validation manager',am::text||'@rom-validation.invalid','GERENTE'),(uv,av,ta,'Validation seller',av::text||'@rom-validation.invalid','VENDEDOR');
    insert into public.cliente(id,tenant_id,nome) values(ca,ta,'Validation client'),(cb,tb,'Validation foreign client');
    insert into public.produto(id,tenant_id,nome,unidade,quantidade_estoque) values(v_produto_id,ta,'Validation product','un',10);
    insert into public.venda(id,tenant_id,cliente_id,vendedor_id,numero,data_venda,tipo_venda,prazo_dias,data_vencimento,valor_total,valor_pago,saldo,status) values
      (va,ta,ca,um,1,now()-interval '2 days','PRAZO',30,current_date+28,100,40,60,'EM_ABERTO'),
      (vb,tb,cb,um,1,now()-interval '2 days','PRAZO',30,current_date+28,10,0,10,'EM_ABERTO');
    insert into public.item_venda(id,venda_id,produto_id,quantidade,preco_unitario,valor_total) values(item,va,v_produto_id,5,20,100);
    insert into public.romaneio(venda_id,numero) values(va,1),(vb,1);
    insert into public.conta_cliente(cliente_id,saldo_devedor) values(ca,60);
    perform set_config('request.jwt.claim.sub',am::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',am,'role','authenticated')::text,true);
    execute 'set local role authenticated';
    perform public.registrar_romaneio_evento(va,'SAIDA',transacao,'{"entregador":"Motorista teste"}',gen_random_uuid());
    detalhes:=jsonb_build_object('itens',jsonb_build_array(jsonb_build_object('item_id',item,'quantidade',2)),'observacao','Entrega parcial');
    evento:=public.registrar_romaneio_evento(va,'ENTREGA',transacao,detalhes,chave);
    repetido:=public.registrar_romaneio_evento(va,'ENTREGA',transacao,detalhes,chave);
    if evento<>repetido or (select count(*) from public.romaneio_evento where venda_id=va)<>2 then raise exception 'FAIL: delivery/idempotency'; end if;
    rejeitado:=false;
    begin
      perform public.registrar_romaneio_evento(va,'ENTREGA',transacao,jsonb_build_object('itens',jsonb_build_array(jsonb_build_object('item_id',item,'quantidade',4))),gen_random_uuid());
    exception when raise_exception then rejeitado:=sqlerrm like 'Quantidade excede%'; end;
    if not rejeitado then raise exception 'FAIL: overdelivery'; end if;
    rejeitado:=false;
    begin
      insert into public.romaneio_evento(tenant_id,venda_id,usuario_id,tipo,data,detalhes,chave) values(ta,va,um,'OBSERVACAO',transacao,'{}',gen_random_uuid());
    exception when insufficient_privilege then rejeitado:=true; end;
    if not rejeitado then raise exception 'FAIL: direct writes bypass RPC'; end if;
    rejeitado:=false;
    begin
      perform public.registrar_romaneio_evento(vb,'SAIDA',transacao,'{"entregador":"Teste"}',gen_random_uuid());
    exception when raise_exception then rejeitado:=sqlerrm like 'Venda não encontrada%'; end;
    if not rejeitado then raise exception 'FAIL: tenant isolation'; end if;

    detalhes:=jsonb_build_object('itens',jsonb_build_array(jsonb_build_object('item_id',item,'quantidade',2)),'observacao','Devolução teste','estorno_confirmado',false);
    perform public.registrar_romaneio_evento(va,'DEVOLUCAO',transacao,detalhes,gen_random_uuid());
    if (select quantidade_estoque from public.produto where id=v_produto_id)<>12 or (select saldo from public.venda where id=va)<>20 or
      (select saldo_devedor from public.conta_cliente where cliente_id=ca)<>20 or
      not exists(select 1 from public.devolucao where venda_id=va and valor_abatido=40 and valor_estornado=0) then raise exception 'FAIL: return stock/debt'; end if;
    rejeitado:=false;
    begin
      perform public.registrar_romaneio_evento(va,'DEVOLUCAO',transacao,detalhes,gen_random_uuid());
    exception when raise_exception then rejeitado:=sqlerrm like 'Confirme o estorno externo%'; end;
    if not rejeitado then raise exception 'FAIL: unconfirmed refund'; end if;
    detalhes:=detalhes||'{"estorno_confirmado":true}';
    perform public.registrar_romaneio_evento(va,'DEVOLUCAO',transacao,detalhes,gen_random_uuid());
    if (select quantidade_estoque from public.produto where id=v_produto_id)<>14 or (select saldo from public.venda where id=va)<>0 or
      (select status from public.venda where id=va)<>'PAGA' or (select saldo_devedor from public.conta_cliente where cliente_id=ca)<>0 or
      not exists(select 1 from public.devolucao where venda_id=va and valor_abatido=20 and valor_estornado=20) or
      (select count(*) from public.movimentacao_estoque where produto_id=v_produto_id and tipo='DEVOLUCAO')<>2 then raise exception 'FAIL: mixed refund, stock or settlement'; end if;
    rejeitado:=false;
    begin
      perform public.registrar_romaneio_evento(va,'DEVOLUCAO',transacao,detalhes,gen_random_uuid());
    exception when raise_exception then rejeitado:=sqlerrm like 'Quantidade excede%'; end;
    if not rejeitado or (select count(*) from public.devolucao where venda_id=va)<>2 then raise exception 'FAIL: overreturn or rollback'; end if;
    perform set_config('request.jwt.claim.sub',av::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',av,'role','authenticated')::text,true);
    rejeitado:=false;
    begin
      perform public.registrar_romaneio_evento(va,'DEVOLUCAO',transacao,detalhes,gen_random_uuid());
    exception when raise_exception then rejeitado:=sqlerrm like 'Apenas gerentes%'; end;
    if not rejeitado then raise exception 'FAIL: seller can return'; end if;
    perform public.registrar_romaneio_evento(va,'OBSERVACAO',transacao,'{"observacao":"Entrega conferida pelo vendedor"}',gen_random_uuid());
    if (select count(*) from public.romaneio_evento where venda_id=va)<>5 then raise exception 'FAIL: operational history'; end if;
    execute 'reset role';
    raise exception using errcode='ZX001',message='Rollback all validation fixtures';
  exception when sqlstate 'ZX001' then null;
  end;
end $validation$;
select 'PASS: dispatch, partial delivery, idempotency, quantity limits, stock reintegration, debt reduction, mixed external refund, role/tenant isolation, direct-write protection; fixtures rolled back' as result;
