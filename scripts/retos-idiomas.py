#!/usr/bin/env python3
"""Biblioteca de retos en inglés y francés para la app, a partir del Excel multilingüe.

La biblioteca española (src/data/biblioteca-retos.json) la trae la web (scripts/sync-web.mjs). Este guion
toma esa misma estructura, con los mismos ids, y sustituye cada texto por su columna (EN) / (FR) del Excel
«biblioteca-retos_ES-EN-FR.xlsx» (versión 2.0.0). La «Fuente» se queda en español, como en el Excel.

Uso:  python3 scripts/retos-idiomas.py <ruta-al-xlsx>
Escribe scripts/sync-web/overrides/app-i18n/biblioteca-retos.{en,fr}.json (sync-web.mjs las copia a la app).

Es determinista y NO escribe nada si algo no cuadra: un id del JSON que no esté en el Excel, una traducción
vacía o un término sin equivalencia.
"""
import copy
import json
import pathlib
import sys

import openpyxl

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ES = RAIZ / 'apps/mobile/src/web/data/biblioteca-retos.json'
SALIDA = RAIZ / 'scripts/sync-web/overrides/app-i18n'

# Nombres de los ámbitos tal como los enseña la app (el JSON español no usa la palabra del Excel).
AMBITOS = {
    'profesional': {'en': 'Work or studies', 'fr': 'Travail ou études'},
    'familiar': {'en': 'Family', 'fr': 'Famille'},
    'social': {'en': 'Friends and community', 'fr': 'Amis et entourage'},
    'personal': {'en': 'For me', 'fr': 'Pour moi'},
}
DESCRIPCION = {
    'en': 'Virtus challenge library. Fully replaces the previous library (40 challenges per temperament).',
    'fr': 'Bibliothèque de défis de Virtus. Remplace entièrement la bibliothèque précédente (40 défis par tempérament).',
}


def hoja(wb, nombre):
    filas = list(wb[nombre].iter_rows(values_only=True))
    cab = [str(c).strip() if c is not None else '' for c in filas[0]]
    return [dict(zip(cab, f)) for f in filas[1:] if f and f[0]]


def main(xlsx):
    wb = openpyxl.load_workbook(xlsx, read_only=True)
    es = json.loads(ES.read_text(encoding='utf-8'))
    errores = []

    vocab = {}
    for f in hoja(wb, 'Vocabulario'):
        vocab[str(f['Español']).strip()] = {'en': str(f['English']).strip(), 'fr': str(f['Français']).strip()}
    casillas = {f['Casilla']: f for f in hoja(wb, 'Casillas')}
    bases = {f['ID']: f for f in hoja(wb, 'Retos base')}
    variantes = {f['ID']: f for f in hoja(wb, 'Variantes')}

    def termino(texto, idioma, donde):
        if texto is None:
            return None
        t = vocab.get(str(texto).strip())
        if not t:
            errores.append(f'{donde}: «{texto}» no está en Vocabulario')
            return texto
        return t[idioma]

    def celda(fila, col, donde):
        v = fila.get(col)
        if v is None or not str(v).strip():
            errores.append(f'{donde}: falta «{col}»')
            return ''
        return str(v).strip()

    diferencias_es = []
    salida = {}
    for idioma, sufijo in (('en', 'EN'), ('fr', 'FR')):
        d = copy.deepcopy(es)
        d['idioma'] = idioma
        d['descripcion'] = DESCRIPCION[idioma]
        for v in d['virtudes']:
            v['nombre'] = termino(v['nombre'], idioma, f"virtud {v['id']}")
        for t in d['temperamentos']:
            t['nombre'] = termino(t['nombre'], idioma, f"temperamento {t['id']}")
        for a in d['ambitos']:
            a['nombre'] = AMBITOS[a['id']][idioma]
        for a in d['aspectos']:
            a['nombre'] = termino(a['nombre'], idioma, f"aspecto {a['id']}")
        for t in d['tipos']:
            t['virtud_desafio'] = termino(t['virtud_desafio'], idioma, f"tipo {t['dominante']}-{t['secundario']}")
        for c in d['casillas']:
            fc = casillas.get(c['id'])
            if not fc:
                errores.append(f"casilla {c['id']} no está en el Excel")
                continue
            if idioma == 'en' and str(fc['Línea de trabajo']).strip() != c['linea_de_trabajo']:
                diferencias_es.append(c['id'])
            c['linea_de_trabajo'] = celda(fc, f'Línea de trabajo ({sufijo})', c['id'])
            for r in c['retos']:
                fr = bases.get(r['id'])
                if not fr:
                    errores.append(f"reto {r['id']} no está en el Excel")
                    continue
                if idioma == 'en' and str(fr['Reto base']).strip() != r['texto_base']:
                    diferencias_es.append(r['id'])
                r['texto_base'] = celda(fr, f'Reto base ({sufijo})', r['id'])
                for v in r['variantes']:
                    fv = variantes.get(v['id'])
                    if not fv:
                        errores.append(f"variante {v['id']} no está en el Excel")
                        continue
                    if idioma == 'en' and str(fv['Texto']).strip() != v['texto']:
                        diferencias_es.append(v['id'])
                    v['texto'] = celda(fv, f'Texto ({sufijo})', v['id'])
        salida[idioma] = d

    if errores:
        print('No se escribe nada:\n  ' + '\n  '.join(errores[:40]), file=sys.stderr)
        sys.exit(1)
    SALIDA.mkdir(parents=True, exist_ok=True)
    for idioma, d in salida.items():
        destino = SALIDA / f'biblioteca-retos.{idioma}.json'
        destino.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print(f'{destino.relative_to(RAIZ)}: {d["totales"]}')
    if diferencias_es:
        print(f'Aviso: {len(diferencias_es)} textos en español del Excel no coinciden con los de la web '
              f'(la app usa los de la web): {", ".join(diferencias_es[:12])}…')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
