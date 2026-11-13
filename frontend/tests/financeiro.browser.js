export default async (page) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const data = {
    cliente: [{id:'c1',nome:'Ana Oliveira',cpf_cnpj:'123.456.789-00',telefone:'(85) 99999-0101'},{id:'c2',nome:'Bruno Santos',cpf_cnpj:null,telefone:null}],
    venda: [{id:'v1',cliente_id:'c1',numero:101,data_venda:'2026-10-01T12:00:00-03:00',data_vencimento:'2026-10-15',valor_total:100,valor_pago:40,saldo:60,status:'EM_ABERTO',tipo_venda:'PRAZO',forma_pagamento:null},{id:'v2',cliente_id:'c2',numero:102,data_venda:'2026-10-02T12:00:00-03:00',data_vencimento:null,valor_total:80,valor_pago:80,saldo:0,status:'PAGA',tipo_venda:'AVISTA',forma_pagamento:'PIX'}],
    pagamento:[{id:'p1',cliente_id:'c1',valor:40,data:'2026-10-03T12:00:00-03:00',forma_pagamento:'PIX',status:'REGISTRADO',observacao:null},{id:'p2',cliente_id:'c2',valor:80,data:'2026-10-02T12:00:00-03:00',forma_pagamento:'PIX',status:'REGISTRADO',observacao:'Pagamento referente à venda 102'}],
    pagamento_aplicacao:[{id:'a1',pagamento_id:'p1',venda_id:'v1',valor_aplicado:40}],
    devolucao:[],item_venda:[{id:'i1',venda_id:'v1',produto_id:'prod1',quantidade:2}],produto:[{id:'prod1',nome:'Camisa linho'}],tenant:{nome:'Loja de demonstração'}
  };
  await page.route('**/src/context/AuthContext.tsx*', route => route.fulfill({contentType:'application/javascript',body:`export const useAuth=()=>({user:{id:'u1'},usuario:{id:'u1',tenant_id:'t1',nome:'Gerente de teste',perfil:'GERENTE'},carregando:false,sair:async()=>{}});export const AuthProvider=({children})=>children;`}));
  await page.route('**/rest/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.split('/').at(-1);
    if(path === 'registrar_pagamento_financeiro') {
      const input = route.request().postDataJSON();
      if(input.p_valor !== 60 || input.p_cliente_id !== 'c1') throw Error('Payload de baixa incorreto');
      data.venda[0].saldo=0;data.venda[0].valor_pago=100;data.venda[0].status='PAGA';
      data.pagamento.push({id:'p3',cliente_id:'c1',valor:60,data:input.p_data,forma_pagamento:input.p_forma,status:'REGISTRADO',observacao:input.p_observacao});
      data.pagamento_aplicacao.push({id:'a3',pagamento_id:'p3',venda_id:'v1',valor_aplicado:60});
      return route.fulfill({contentType:'application/json',body:JSON.stringify('p3')});
    }
    return route.fulfill({contentType:'application/json',body:JSON.stringify(data[path] ?? [])});
  });
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('http://127.0.0.1:3181/financeiro');
  await page.getByRole('heading',{name:'Carteira de clientes'}).waitFor();
  if(await page.locator('tbody tr').count()!==1) throw Error('Filtro padrão incorreto');
  await page.getByLabel('Visualização',{exact:true}).selectOption('todos');
  if(await page.locator('tbody tr').count()!==2) throw Error('Todos os clientes incorreto');
  await page.getByRole('searchbox').fill('12345678900');
  if(await page.locator('tbody tr').count()!==1) throw Error('Busca por CPF incorreta');
  await page.getByRole('searchbox').fill('');
  await page.screenshot({path:'output/playwright/financeiro-desktop.png',fullPage:true});
  await page.getByRole('link',{name:'Ver extrato de Ana Oliveira'}).click();
  await page.getByRole('heading',{name:'Ana Oliveira',exact:true}).waitFor();
  await page.getByRole('button',{name:'Extrato completo',exact:true}).click();
  if(await page.locator('.statement-row').count()!==2) throw Error('Timeline incorreta');
  await page.getByRole('button',{name:'Registrar pagamento',exact:true}).click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('button',{name:'Confirmar recebimento'}).click();
  await page.getByRole('button',{name:'Pedidos quitados',exact:true}).waitFor();
  await page.getByRole('button',{name:'Pedidos quitados',exact:true}).click();
  if(await page.locator('tbody tr').count()!==1) throw Error('Pedido não foi movido para quitados');
  await page.getByRole('button',{name:'Extrato completo',exact:true}).click();
  if(await page.locator('.statement-row').count()!==3) throw Error('Nova baixa não entrou no extrato');
  await page.screenshot({path:'output/playwright/financeiro-extrato.png',fullPage:true});
  await page.setViewportSize({width:375,height:812});
  await page.getByRole('button',{name:'Pedidos quitados',exact:true}).click();
  await page.locator('.fin-mobile-cards summary').click();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw Error('Overflow horizontal mobile');
  await page.screenshot({path:'output/playwright/financeiro-mobile.png',fullPage:true});
  if(errors.length) throw Error(errors.join('\n'));
  return {resultado:'Busca, filtros, extrato, baixa, histórico quitado e mobile aprovados',erros:errors};
}
