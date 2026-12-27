# Estoque Lab

Protótipo independente de controle de estoque para pesquisa em Engenharia de Software. Preserva os fluxos centrais de um sistema de estoque: categorias editáveis, cadastro de produtos, saldo, entradas, saídas, ajustes e histórico. Utiliza uma base fictícia e isolada de operações comerciais reais.

## Acesso

- [Código-fonte no GitHub](https://github.com/levymatheus/estoque-lab)
- [Aplicação local](http://127.0.0.1:4178), depois de iniciar o servidor conforme as instruções abaixo.
- O servidor foi projetado exclusivamente para uso local; não há demonstração pública em produção.

## Tecnologias e arquitetura

- **Frontend:** HTML, CSS e JavaScript em `public/`.
- **Backend:** Node.js, módulo node:http, em `server.mjs`.
- **Banco de dados:** SQLite integrado ao Node.js, com operações e regras de estoque em `db.mjs`.
- **Testes:** executor nativo node --test, com bancos isolados e integração HTTP.

```text
Interface web (public/)
        | HTTP / JSON
        v
Servidor local (server.mjs)
        | Operações de estoque
        v
Camada de dados (db.mjs) -> SQLite
```

## Funcionalidades

- Cadastro e edição de categorias, cadastro de produtos vinculados a categorias.
- Consulta de saldo, registro de entradas, saídas e ajustes e histórico de movimentações.
- Validação de saída quando o saldo é insuficiente.
- Inicialização de dados fictícios para cenários reproduzíveis.

## Executar localmente

Pré-requisitos: Git e Node.js 22.13 ou superior. Não requer npm install, Docker, Firebase ou Supabase.

```bash
git clone https://github.com/levymatheus/estoque-lab.git
cd estoque-lab
npm start
```

No PowerShell, utilize `npm.cmd start` se necessário. Abra [http://127.0.0.1:4178](http://127.0.0.1:4178) e pressione Ctrl+C para parar o servidor. Ele aceita somente conexões locais.

## Endpoints HTTP

| Método | Rota | Finalidade |
| --- | --- | --- |
| GET | /api/inventory | Consultar estado do estoque e histórico. |
| POST | /api/categories | Cadastrar categoria. |
| PATCH | /api/categories/:id | Editar categoria existente. |
| POST | /api/products | Cadastrar produto. |
| POST | /api/movements | Registrar entrada, saída ou ajuste. |

Operações de escrita recebem JSON (Content-Type: application/json). O servidor valida origem, formato e tamanho do corpo.

## Dados e isolamento

O arquivo de dados é criado em `data/estoque-lab.sqlite`. Na primeira inicialização são criadas três categorias e três produtos fictícios. Para obter uma base limpa sem perder suas alterações, pare o servidor e renomeie a pasta data para um nome de backup único antes de iniciar novamente.

## Testes de referência

```bash
npm test
```

No PowerShell, utilize `npm.cmd test` se necessário. Cada teste ganha um banco em memória ou um arquivo temporário descartável, independente do banco da interface. A suíte cobre persistência da edição de categorias após reinicialização, integridade do vínculo produto/categoria, saldo e histórico, recusa de saída sem saldo, reprodutibilidade dos dados e integração HTTP.

## Limites e estado da pesquisa

Este é um protótipo, não uma cópia de produção: não inclui autenticação, fotos, publicação ou integração com a loja. Os testes são uma linha de base, não um experimento já realizado. A suíte ainda não prioriza testes, não mede tempo até a primeira falha e não compara estratégias.
