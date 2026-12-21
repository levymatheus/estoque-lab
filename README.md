# Estoque Lab

Protótipo independente para pesquisa. Preserva os fluxos centrais do sistema de estoque de referência: categorias editáveis, cadastro de produtos, saldo, entradas, saídas, ajustes e histórico. Não é uma cópia de produção: não inclui autenticação, fotos, publicação nem integração com a loja.

## Rodar no VS Code

1. Abra um terminal nesta pasta, com Node.js 22.13 ou posterior.
2. Execute `npm.cmd start` (no PowerShell; `npm start` nos demais ambientes).
3. Abra <http://127.0.0.1:4178>. Para parar, pressione Ctrl+C no terminal.

Não precisa de npm install, Docker, Firebase ou Supabase. O backend HTTP só ouve no loopback e usa o SQLite integrado ao Node.js. O arquivo de dados é criado em `data/estoque-lab.sqlite`. Na primeira inicialização são criadas três categorias e três produtos fictícios. Para obter uma base limpa sem perder suas alterações, pare o servidor e renomeie a pasta `data` para um nome de backup único antes de iniciar novamente.

## Testes de referência

Execute `npm.cmd test` (ou `npm test`). Cada teste ganha um banco em memória ou um arquivo temporário descartável, independente do banco da interface. A suíte cobre persistência da edição de categorias após reinicialização, integridade do vínculo produto/categoria, saldo e histórico, recusa de saída sem saldo, reprodutibilidade dos dados e integração HTTP.

Esses testes são uma linha de base, não um experimento já realizado. A suíte ainda não prioriza testes, não mede tempo até a primeira falha e não compara estratégias.
