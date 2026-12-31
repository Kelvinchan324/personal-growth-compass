"""Disposable, loopback-only browser QA; never opens the real student database.

Run with the same Python as server.py. QTS-2401 starts at 39/280 (days1–39),
QTS-2402 at279/280 (days1–279); their linked parents remain preview-only.
Sample password: growth. Ctrl+C shuts down and removes this synthetic database.
"""
import sys
import tempfile
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backend import server


def main():
    with tempfile.TemporaryDirectory(prefix='qts-completion-qa-') as folder:
        server.DB = Path(folder) / 'synthetic.sqlite3'
        server.initialize()
        now = datetime.now(timezone.utc).isoformat()
        with server.connection() as db:
            for code, count in [('2401', 39), ('2402', 279)]:
                sid = db.execute('SELECT id FROM users WHERE username=?',
                                 ('QTS-' + code,)).fetchone()['id']
                db.execute('UPDATE users SET name=? WHERE id=?',
                           (f'TEST ONLY · {count} lessons', sid))
                db.executemany('INSERT INTO lessons VALUES(?,?,?)',
                               [(sid, day, now) for day in range(1, count + 1)])
                db.execute('UPDATE users SET name=? WHERE username=?',
                           ('TEST ONLY · linked parent', 'PARENT-' + code))
        with ThreadingHTTPServer(('127.0.0.1', 0), server.Handler) as httpd:
            print(f'SYNTHETIC QA ONLY: http://127.0.0.1:{httpd.server_port}/', flush=True)
            try:
                httpd.serve_forever()
            except KeyboardInterrupt:
                pass
        print('Synthetic QA database removed; real database was never opened.', flush=True)


if __name__ == '__main__':
    main()
