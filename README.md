# Área de testes: Cursos (nome provisório)

Projetos novos são testados aqui antes de ganhar repositório próprio. Teste atual: site que junta cursos grátis por categoria, com exercícios e gabarito, baseado no Bateu Gabarito, mas com visual próprio (verde fechado e a letra Esticada Luna Web, feita pela Luna a partir da Noto Sans, licença em `fontes/OFL.txt`). Logo só depois do nome.

| Parte | Onde fica |
|---|---|
| Lista de cursos | `ferramentas/cursos.txt` |
| Exercícios (a primeira alternativa é a certa) | `ferramentas/exercicios.txt` |
| Gerar o site | `python3 ferramentas/gera.py` (e `imagens.py` para ícones e cartão) |
| Nome, endereço e modo teste | começo do `ferramentas/gera.py` |
| Login, placar e contato | planilha Google, `apps-script/Codigo.gs`; o endereço /exec vai em `API_URL`, no `app.js` |

Regras: só link oficial da escola; aula, apostila e prova de outras escolas não são copiadas, a não ser que a licença permita. Os exercícios são próprios.

Versão: site 0003 · planilha 0001

O antigo "Tenho Direito?" virou https://qualdireito.com.br. A última versão dele está no histórico, no commit 8c62cdd.
