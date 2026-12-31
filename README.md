# Área de testes: BoraCurso

Projetos novos são testados aqui antes de ganhar repositório próprio. Teste atual: site de cursos grátis com aula, exercício e gabarito dentro do próprio site, baseado no Bateu Gabarito, mas com visual próprio (verde fechado e a letra Krona One, licenças na pasta `fontes`). Logo só depois do nome.

| Parte | Onde fica |
|---|---|
| Cursos (um arquivo por curso) | `ferramentas/aulas/` |
| Exercícios (a primeira alternativa é a certa) | `ferramentas/exercicios.txt` |
| Gerar o site | `python3 ferramentas/gera.py` (e `imagens.py` para ícones e cartão) |
| Nome, endereço e modo teste | começo do `ferramentas/gera.py` |
| Login, placar e contato | planilha Google, `apps-script/Codigo.gs`; o endereço /exec vai em `API_URL`, no `app.js` |

Regras: nada leva o aluno para outro site. Aula, apostila e prova de outras escolas não são copiadas, a não ser que a licença permita. As aulas e os exercícios atuais são próprios.

Versão: site 0007 · planilha 0001

O antigo "Tenho Direito?" virou https://qualdireito.com.br. A última versão dele está no histórico, no commit 8c62cdd.
