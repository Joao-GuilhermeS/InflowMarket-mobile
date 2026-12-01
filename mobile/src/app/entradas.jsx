import { Notice, Screen, SectionTitle } from '../components/screen';
export default function EntradasScreen() {
    return <Screen title="Entradas" subtitle="Registre compras e reposição de estoque."><SectionTitle>Entradas de mercadoria</SectionTitle><Notice>O módulo usará as rotas REST existentes para fornecedores, produtos e entradas.</Notice></Screen>;
}
