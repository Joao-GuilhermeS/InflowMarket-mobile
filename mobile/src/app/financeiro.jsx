import { Notice, Screen, SectionTitle } from '../components/screen';
export default function FinanceiroScreen() {
    return <Screen title="Financeiro" subtitle="Acompanhe contas e pagamentos."><SectionTitle>Contas a receber</SectionTitle><Notice>Os dados financeiros serão apresentados após a criação dos endpoints correspondentes.</Notice></Screen>;
}
