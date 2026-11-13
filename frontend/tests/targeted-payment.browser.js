export default async (page) => {
  await page.unrouteAll({behavior:"wait"});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const data = {
    cliente: [{id:'c1',nome:'Ana Oliveira',cpf_cnpj:'123.456.789-00',telefone:'(85) 99999-0101'},{id:'c2',nome:'Bruno Santos',cpf_cnpj:null,telefone:null}],
    venda: [{id:'v1',cliente_id:'c1',numero:101,data_venda:'2026-10-01T12:00:00-03:00',data_vencimento:'2026-10-15',valor_total:100,valor_pago:40,saldo:60,status:'EM_ABERTO',tipo_venda:'PRAZO',forma_pagamento:null},{id:'v2',cliente_id:'c2',numero:102,data_venda:'2026-10-02T12:00:00-03:00',data_vencimento:null,valor_total:80,valor_pago:80,saldo:0,status:'PAGA',tipo_venda:'AVISTA',forma_pagamento:'PIX'}],
    pagamento:[{id:'p1',cliente_id:'c1',valor:40,data:'2026-10-03T12:00:00-03:00',forma_pagamento:'PIX',status:'REGISTRADO',observacao:null},{id:'p2',cliente_id:'c2',valor:80,data:'2026-10-02T12:00:00-03:00',forma_pagamento:'PIX',status:'REGISTRADO',observacao:'Pagamento referente à venda 102'}],
    pagamento_aplicacao:[{id:'a1',pagamento_id:'p1',venda_id:'v1',valor_aplicado:40}],
    devolucao:[],item_venda:[{id:'i1',venda_id:'v1',produto_id:'prod1',quantidade:2}],produto:[{id:'prod1',nome:'Camisa linho'}],tenant:{nome:'Loja de demonstração'}
  };
  const calls=[];
  data.venda=[1,10,20].map((day,i)=>({id:'v'+(i+1),cliente_id:'c1',numero:101+i,data_venda:`2026-10-${String(day).padStart(2,'0')}T12:00:00-03:00`,data_vencimento:'2026-11-30',valor_total:1000,valor_pago:0,saldo:1000,status:'EM_ABERTO',tipo_venda:'PRAZO',forma_pagamento:null}));
  data.pagamento=[];data.pagamento_aplicacao=[];
  await page.route('**/src/context/AuthContext.tsx*', route => route.fulfill({contentType:'application/javascript',body:`export const useAuth=()=>({user:{id:'u1'},usuario:{id:'u1',tenant_id:'t1',nome:'Gerente de teste',perfil:'GERENTE'},carregando:false,sair:async()=>{}});export const AuthProvider=({children})=>children;`}));
  await page.route('**/rest/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.split('/').at(-1);
    if(path === 'registrar_pagamento_financeiro') {
      const input = route.request().postDataJSON();
      calls.push(input);
      const targets=data.venda.filter(v=>v.cliente_id===input.p_cliente_id && v.saldo>0 && (!input.p_venda_id || v.id===input.p_venda_id));
      let remaining=input.p_valor;
      const id='p'+calls.length;
      for(const v of targets) {
        const amount=Math.min(remaining,v.saldo); if(!amount) continue;
        v.saldo-=amount;v.valor_pago+=amount;v.status=v.saldo===0?'PAGA':'EM_ABERTO';remaining-=amount;
        data.pagamento_aplicacao.push({id:'a'+id+v.id,pagamento_id:id,venda_id:v.id,valor_aplicado:amount});
      }
      if(remaining) throw Error('Unallocated payment');
      data.pagamento.push({id,cliente_id:'c1',valor:input.p_valor,data:input.p_data,forma_pagamento:input.p_forma,status:'REGISTRADO',observacao:input.p_observacao});
      return route.fulfill({contentType:'application/json',body:JSON.stringify(id)});
    }
    return route.fulfill({contentType:'application/json',body:JSON.stringify(data[path] ?? [])});
  });
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('http://127.0.0.1:3183/financeiro?cliente=c1');
  await page.getByRole('button',{name:'Registrar pagamento',exact:true}).click();
  await page.getByLabel('Filtrar por data da compra').fill('2026-10-20');
  await page.getByLabel('Destino do pagamento').selectOption('v3');
  await page.getByLabel('Valor pago (R$)',{exact:true}).fill('500');
  if(!(await page.getByRole('dialog').innerText()).includes('500,00')) throw Error('Missing remaining balance');
  await page.getByRole('button',{name:'Confirmar recebimento'}).click();
  await page.getByRole('button',{name:'Registrar pagamento',exact:true}).waitFor();
  if(calls[0].p_venda_id!=='v3'||calls[0].p_valor!==500) throw Error('Wrong target payload');
  if(data.venda.map(v=>v.saldo).join(',')!=='1000,1000,500') throw Error('Unrelated orders changed');
  await page.getByRole('button',{name:'Extrato completo',exact:true}).click();
  if(await page.locator('.statement-row').count()!==4) throw Error('Partial not in statement');
  await page.getByRole('button',{name:'Contas em aberto',exact:true}).click();
  await page.locator('tbody tr').last().getByRole('button',{name:'Receber pagamento',exact:true}).click();
  if(await page.getByLabel('Destino do pagamento').inputValue()!=='v3') throw Error('Row did not preselect order');
  await page.setViewportSize({width:375,height:812});
  await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);
  await page.screenshot({path:'output/playwright/baixa-direcionada-mobile.png',fullPage:true});
  await page.getByRole('button',{name:/Quitar saldo total do cliente/}).click();
  if(await page.getByLabel('Valor pago (R$)',{exact:true}).inputValue()!=='2500.00') throw Error('Wrong full balance');
  await page.getByRole('button',{name:'Confirmar recebimento'}).click();
  await page.getByRole('button',{name:'Pedidos quitados',exact:true}).click();
  await page.waitForFunction(()=>document.querySelectorAll('tbody tr').length===3);
  if(calls[1].p_venda_id!==null || calls[1].p_valor!==2500) throw Error('Wrong general settlement payload');
  if(errors.length) throw Error(errors.join('\n'));
  return {resultado:'PASS: filtro por data, parcial direcionada, saldo, extrato, seleção na linha, mobile e quitação geral',calls};
}
