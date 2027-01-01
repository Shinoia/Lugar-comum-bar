#!/usr/bin/env python3
"""Passa os cursos da aba LUNA ESCRITOS (JSON da planilha) para ferramentas/aulas/.
Uso: python3 ferramentas/importa.py arquivo.json "Curso A" "Curso B" ...   (só os cursos já aprovados)"""
import json, re, sys, os, unicodedata, collections
CATS = {'Informática e Tecnologia': 'informatica', 'Administração e Negócios': 'administracao', 'Finanças': 'financas', 'Direito e Cidadania': 'direito', 'Saúde': 'saude', 'Educação': 'educacao', 'Idiomas': 'idiomas', 'Português e Matemática': 'portugues', 'Indústria e Construção': 'industria', 'Alimentação e Beleza': 'alimentacao', 'Agro e Meio Ambiente': 'agro', 'Comunicação e Artes': 'comunicacao'}
slug = lambda t: re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).strip('-')
linhas = json.load(open(sys.argv[1], encoding='utf8'))['values'][1:]; quer = sys.argv[2:]
cur = collections.OrderedDict()
for n, r in enumerate(linhas, 2): cur.setdefault(r[0].strip(), []).append((n, [c.strip() for c in r]))
erros = []
for nome, ls in cur.items():
    if quer and nome not in quer: continue
    if [l[1][3] for l in ls] != [str(i) for i in range(1, 6)]: erros.append(f'{nome}: aulas {[l[1][3] for l in ls]}')
    r0 = ls[0][1]; out = [f'# {nome}|{CATS[r0[1]]}|{r0[2].rstrip(".")}.']
    for n, r in ls:
        pal = len(r[5].split())
        if not 110 <= pal <= 240: erros.append(f'linha {n}: {pal} palavras')
        if '—' in r[5] or 'http' in r[5]: erros.append(f'linha {n}: travessão ou link no texto')
        if not r[9].startswith('http'): erros.append(f'linha {n}: sem fonte')
        out.append('== ' + r[4])
        for l in r[5].split('\n'):
            l = l.strip()
            if l.startswith('|'): l = '|' + '|'.join(c.strip() for c in l.strip('|').split('|'))
            if l: out.append(l)
        for q in r[6:9]:
            p = [c.strip() for c in q.split('|')]
            if len(p) != 6 or len({x.lower() for x in p[1:5]}) != 4: erros.append(f'linha {n}: pergunta com formato errado: {q[:60]}'); continue
            out.append('? ' + '|'.join(p))
    if not any(nome in e for e in erros): open(f'ferramentas/aulas/{slug(nome)}.txt', 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('\n'.join(erros) or 'sem erro de formato')
