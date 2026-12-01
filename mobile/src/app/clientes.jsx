import { Notice, Screen, SectionTitle } from '../components/screen';
export default function ClientesScreen() {
    return <Screen title="Clientes" subtitle="Cadastro e relacionamento com clientes."><SectionTitle>Clientes cadastrados</SectionTitle><Notice>A listagem e o cadastro serão conectados à API REST nesta etapa do módulo.</Notice></Screen>;
}
