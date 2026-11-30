#!/usr/bin/env python3
"""Genera una versión de un solo archivo (dist/simulador.html) para abrirla sin servidor."""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + (root / m[1]).read_text(encoding='utf-8') + '</style>', html)
html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + (root / m[1]).read_text(encoding='utf-8') + '</script>', html)
(root / 'dist').mkdir(exist_ok=True)
(root / 'dist' / 'simulador.html').write_text(html, encoding='utf-8')
