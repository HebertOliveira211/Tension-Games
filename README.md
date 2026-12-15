# TENSION GAMES — versão estilizada com cadastro, checkout e biblioteca

## Arquivos do projeto
- `telaprincipal.html`: página inicial da loja (banner de destaques, garantias, vitrine, checkout e biblioteca).
- `pesquisa.html`: tela dedicada de pesquisa e filtros (busca por termo, gênero, favoritos e ordenação).
- `projeto.html`: tela de login integrada ao `localStorage`.
- `cadastro.html`: tela de criação de conta com medidor de força de senha e validação.
- `storage.js`: módulo compartilhado para contas, sessão, carrinho persistente, favoritos e biblioteca.
- `style.css`: identidade visual em cinza-grafite, gradientes em ciano elétrico, cores vivas e tags exclusivas.
- `script.js`: lógica da loja, filtros, favoritos, carrinho, checkout simulado e geração de chaves digitais.

## Como executar
1. Mantenha todos os arquivos e imagens na mesma pasta.
2. Abra `telaprincipal.html` no navegador.
3. Crie uma conta em `cadastro.html` (ou clique em **Criar conta** no topo) e explore a loja.

## Funcionalidades incluídas
- **Identidade visual própria**: paleta cinza e ciano elétrico com gradientes, selos de segurança e tags diagonais exclusivas (`Pulso Clássico`, `Zona Crítica`, `Alta Tensão`, `Choque Direto`, `Carga Máxima`, `Modo Noturno`).
- **Preços em Reais (`R$`)** para os 6 jogos do catálogo.
- **Cadastro e Login no navegador (`localStorage`)**: validação de campos, medidor de senha e exibição do jogador logado no cabeçalho.
- **Lista de desejos (Favoritos)**: botão de favoritar nos cards e filtro rápido de favoritos.
- **Checkout protegido (simulado)**: escolha entre Pix Instantâneo ou Cartão de Crédito fictício, com geração automática de chaves digitais (`TG-XXXX-XXXX-XXXX`) salvas na **Biblioteca**.

## Observações
- Projeto demonstrativo para estudo e portfólio: nenhum pagamento real é processado e os dados ficam armazenados apenas no navegador do usuário.
