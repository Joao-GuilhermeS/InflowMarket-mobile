import { test } from 'node:test'
import assert from 'node:assert/strict'
import { podeAcessarRota } from '../src/auth/permissions.ts'
test('vendedor acessa apenas vendas e consulta de cadastros',()=>{
 for(const path of ['/pdv','/vendas','/clientes','/produtos','/vendas/123/romaneio'])assert.equal(podeAcessarRota('VENDEDOR',path),true,path)
 for(const path of ['/','/financeiro','/entradas','/fornecedores','/usuarios','/vendas/../usuarios','/vendas/a/romaneio/extra'])assert.equal(podeAcessarRota('VENDEDOR',path),false,path)
})
test('gerente e desenvolvedor têm acesso administrativo; perfil ausente é negado',()=>{
 for(const path of ['/','/financeiro','/entradas','/usuarios']){
  assert.equal(podeAcessarRota('GERENTE',path),true)
  assert.equal(podeAcessarRota('DESENVOLVEDOR',path),true)
  assert.equal(podeAcessarRota(null,path),false)
  assert.equal(podeAcessarRota('OUTRO',path),false)
 }
})
