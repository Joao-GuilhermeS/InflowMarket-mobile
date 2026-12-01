import { Notice, Screen, SectionTitle } from '../../components/screen';
export default function VendasScreen() {
    return <Screen title="Vendas" subtitle="Consulte as operações registradas."><SectionTitle>Histórico de vendas</SectionTitle><Notice>A lista será carregada da API Express. Os estados de carregamento, lista vazia e erro serão adicionados junto com a integração.</Notice></Screen>;
}
