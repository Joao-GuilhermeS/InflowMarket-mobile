import { test } from 'node:test'
import assert from 'node:assert/strict'
import { somar, prazo, noPeriodo, extrato } from '../src/features/financeiro/model.ts'
const venda = { id:'v1', cliente_id:'c1', numero:1, data_venda:'2026-10-01T12:00:00-03:00', data_vencimento:'2026-10-15', valor_total:100, valor_pago:100, saldo:0, status:'PAGA', tipo_venda:'PRAZO', forma_pagamento:null, itens:[] }
const pagamento = (id, valor, data) => ({ id, cliente_id:'c1', valor, data, forma_pagamento:'PIX', status:'REGISTRADO', observacao:null })
test('soma financeira em centavos', () => assert.equal(somar([0.1,0.2,19.99]),20.29))
test('prazos usam dias de calendário e o saldo atual', () => {
  assert.deepEqual(prazo([{...venda,saldo:50}], '2026-10-17'),{tipo:'atraso',texto:'Em atraso • 2 dias'})
  assert.equal(prazo([{...venda,saldo:50}], '2026-10-15').tipo,'hoje')
  assert.equal(prazo([{...venda,saldo:50}], '2026-10-12').tipo,'breve')
  assert.equal(prazo([venda], '2026-10-17').tipo,'quitado')
  assert.equal(prazo([{...venda,saldo:50,status:'CANCELADA'}], '2026-10-17').tipo,'quitado')
})
test('período inclui o dia final no fuso de São Paulo', () => {
  assert.ok(noPeriodo('2026-11-01T02:59:59Z','2026-10-01','2026-10-31'))
  assert.ok(!noPeriodo('2026-11-01T03:00:00Z','2026-10-01','2026-10-31'))
})
test('extrato conserva saldo anterior ao período e distingue parcial da quitação', () => {
  const dados = { clientes:[],vendas:[venda],pagamentos:[pagamento('p1',40,'2026-10-02T12:00:00Z'),pagamento('p2',60,'2026-10-03T12:00:00Z')],aplicacoes:[{id:'a1',pagamento_id:'p1',venda_id:'v1',valor_aplicado:40},{id:'a2',pagamento_id:'p2',venda_id:'v1',valor_aplicado:60}],devolucoes:[] }
  const eventos = extrato(dados,'c1')
  assert.deepEqual(eventos.map(e=>e.saldo),[100,60,0])
  assert.equal(eventos[1].descricao,'Pagamento parcial')
  assert.equal(eventos[2].descricao,'Quitação de pedido')
  assert.equal(eventos.filter(e=>noPeriodo(e.data,'2026-10-03','2026-10-03'))[0].saldo,0)
  assert.equal(extrato(dados,'outro-cliente').length,0)
})
