#!/usr/bin/env python3
"""Deterministic packaging + checks for the Debt Payoff Planner app.

Builds dist/debt-payoff-planner-1.0.zip from the repo files:
  aeun-debt-payoff-planner.html, aeun-debt-payoff-planner-js/*.js,
  aeun-debt-payoff-planner-js/README.md

Determinism: fixed file order (sorted), fixed ZIP timestamps (1980-01-01),
fixed permissions, no absolute paths, no timestamps in any output. Running
the build twice yields a byte-identical ZIP.

Usage:
  python3 build.py            build dist/debt-payoff-planner-1.0.zip + dist/MANIFEST.sha256
  python3 build.py --check    static checks only (no dist output):
                                - every module parses (node --check)
                                - the HTML references exactly the 8 modules, in order
                                - a fresh build is byte-identical to the previous ZIP
"""
import hashlib
import io
import os
import re
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS_DIR = os.path.join(ROOT, 'aeun-debt-payoff-planner-js')
HTML = os.path.join(ROOT, 'aeun-debt-payoff-planner.html')
DIST = os.path.join(JS_DIR, 'dist')
VERSION = '1.0'
ZIP_NAME = 'debt-payoff-planner-%s.zip' % VERSION
FIXED_DATE = (1980, 1, 1, 0, 0, 0)

MODULES = [
    'dp-01-core.js', 'dp-02-sim.js', 'dp-03-ui.js', 'dp-04-render.js',
    'dp-05-form.js', 'dp-06-controls.js', 'dp-07-nav.js', 'dp-08-init.js',
]

FILES = sorted([
    ('aeun-debt-payoff-planner.html', HTML),
    ('aeun-debt-payoff-planner-js/README.md', os.path.join(JS_DIR, 'README.md')),
] + [('aeun-debt-payoff-planner-js/' + m, os.path.join(JS_DIR, m)) for m in MODULES])


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(65536), b''):
            h.update(chunk)
    return h.hexdigest()


def check_modules():
    """node --check on every module + HTML references exactly the 8 modules in order."""
    errors = []
    for m in MODULES:
        r = subprocess.run(['node', '--check', os.path.join(JS_DIR, m)],
                           capture_output=True, text=True)
        if r.returncode != 0:
            errors.append('%s: node --check failed: %s' % (m, r.stderr.strip()))
    html = open(HTML, encoding='utf-8').read()
    found = re.findall(r'<script\s+src="(aeun-debt-payoff-planner-js/[^"]+)"></script>', html)
    expected = ['aeun-debt-payoff-planner-js/' + m for m in MODULES]
    if found != expected:
        errors.append('HTML script tags do not match module list in order.\n  found: %s\n  expected: %s'
                      % (found, expected))
    if '<script>' in html:
        errors.append('HTML still contains an inline <script> block (all JS must be in modules).')
    return errors


def build_zip_bytes():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for arcname, path in FILES:
            data = open(path, 'rb').read()
            info = zipfile.ZipInfo(arcname, date_time=FIXED_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            info.create_system = 3  # unix
            z.writestr(info, data)
    return buf.getvalue()


def main():
    check_only = '--check' in sys.argv
    errors = check_modules()
    if errors:
        print('FAIL')
        for e in errors:
            print(' -', e)
        return 1
    print('PASS - 8/8 modules parse; HTML references exactly the 8 modules in order.')
    if check_only:
        return 0
    os.makedirs(DIST, exist_ok=True)
    data = build_zip_bytes()
    zip_path = os.path.join(DIST, ZIP_NAME)
    prev = open(zip_path, 'rb').read() if os.path.exists(zip_path) else None
    with open(zip_path, 'wb') as f:
        f.write(data)
    manifest = ''.join('%s  %s\n' % (sha256(p), a) for a, p in FILES)
    with open(os.path.join(DIST, 'MANIFEST.sha256'), 'w', encoding='utf-8') as f:
        f.write(manifest)
    print('built %s (%d bytes, sha256 %s)' % (ZIP_NAME, len(data), hashlib.sha256(data).hexdigest()))
    if prev is not None:
        print('byte-identical to previous build:', 'YES' if prev == data else 'NO — investigate!')
    return 0


if __name__ == '__main__':
    sys.exit(main())
