import { Notice, Screen, SectionTitle } from '@/components/screen';

export default function ProdutosScreen() {
  return <Screen title="Produtos" subtitle="Catálogo e controle de estoque."><SectionTitle>Produtos cadastrados</SectionTitle><Notice>A listagem e as operações de cadastro serão ligadas aos endpoints REST de produtos já iniciados.</Notice></Screen>;
}
