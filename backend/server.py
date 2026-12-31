"""Local QTS app: SQLite accounts, explicit family links and cookie sessions."""
import argparse
import getpass
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timezone, timedelta
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from backend.companions import initialize_companions, companion_data, companion_write
from backend.daily import initialize_daily, daily_write

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / 'web'
CONTENT_DIR = ROOT / 'content'
DB = Path(os.environ.get('QTS_DATABASE', str(ROOT / 'data' / 'growth.sqlite3')))
ITERATIONS = 600_000
ACTIVITIES = {a['id']: a for filename in ('activities.json', 'life-planning.json')
              for a in json.loads((CONTENT_DIR / filename).read_text(encoding='utf-8'))['activities']}
PUBLIC = {
    '/': (WEB_DIR / 'index.html', 'text/html'),
    '/index.html': (WEB_DIR / 'index.html', 'text/html'),
    '/styles.css': (WEB_DIR / 'styles' / 'styles.css', 'text/css'),
    '/daily.css': (WEB_DIR / 'styles' / 'daily.css', 'text/css'),
    '/static-demo.css': (WEB_DIR / 'styles' / 'static-demo.css', 'text/css'),
    '/app.js': (WEB_DIR / 'js' / 'app.js', 'text/javascript'),
    '/accounts.js': (WEB_DIR / 'js' / 'accounts.js', 'text/javascript'),
    '/daily.js': (WEB_DIR / 'js' / 'daily.js', 'text/javascript'),
    '/daily-utils.js': (WEB_DIR / 'js' / 'daily-utils.js', 'text/javascript'),
    '/social.js': (WEB_DIR / 'js' / 'social.js', 'text/javascript'),
    '/companions.js': (WEB_DIR / 'js' / 'companions.js', 'text/javascript'),
    '/wellbeing.js': (WEB_DIR / 'js' / 'wellbeing.js', 'text/javascript'),
    '/static-demo.js': (WEB_DIR / 'js' / 'static-demo.js', 'text/javascript'),
    '/family.svg': (WEB_DIR / 'assets' / 'family.svg', 'image/svg+xml'),
    '/wellbeing.svg': (WEB_DIR / 'assets' / 'wellbeing.svg', 'image/svg+xml'),
    '/daily-lessons.json': (CONTENT_DIR / 'daily-lessons.json', 'application/json'),
    '/companions.json': (CONTENT_DIR / 'companions.json', 'application/json'),
    '/life-planning.json': (CONTENT_DIR / 'life-planning.json', 'application/json'),
    '/activities.json': (CONTENT_DIR / 'activities.json', 'application/json'),
}
PUBLIC.update({f'/daily-unit-{i}.json': (CONTENT_DIR / f'daily-unit-{i}.json', 'application/json') for i in range(1, 8)})

@contextmanager
def connection():
    db = sqlite3.connect(DB, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys=ON')
    try:
        with db:
            yield db
    finally:
        db.close()

def password_hash(password, salt):
    return hashlib.pbkdf2_hmac('sha256', password.encode(), salt, ITERATIONS).hex()

def add_account(db, username, password, role, name, classroom=''):
    salt = secrets.token_bytes(24)
    db.execute('INSERT INTO users(username,password_hash,salt,role,name,classroom) VALUES(?,?,?,?,?,?)',
               (username.upper(), password_hash(password, salt), salt.hex(), role, name, classroom))

def initialize():
    DB.parent.mkdir(parents=True, exist_ok=True)
    with connection() as db:
        db.executescript('''
        CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT CHECK(role IN ('student','parent')) NOT NULL,
          name TEXT NOT NULL, classroom TEXT NOT NULL DEFAULT '');
        CREATE TABLE IF NOT EXISTS family_links(parent_id INTEGER REFERENCES users(id), student_id INTEGER REFERENCES users(id),
          PRIMARY KEY(parent_id,student_id));
        CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id), expires REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS lessons(student_id INTEGER REFERENCES users(id), day INTEGER NOT NULL,
          completed_at TEXT NOT NULL, PRIMARY KEY(student_id,day));
        CREATE TABLE IF NOT EXISTS reflections(student_id INTEGER REFERENCES users(id), day INTEGER NOT NULL,
          mood INTEGER, selections TEXT NOT NULL, PRIMARY KEY(student_id,day));
        CREATE TABLE IF NOT EXISTS login_attempts(client TEXT PRIMARY KEY, failures INTEGER NOT NULL, reset_at REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS activity_runs(id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES users(id),
          activity_id TEXT NOT NULL, unit INTEGER NOT NULL, answers TEXT NOT NULL, completed_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS stress_shares(run_id INTEGER PRIMARY KEY REFERENCES activity_runs(id));
        CREATE TABLE IF NOT EXISTS buddy_profiles(student_id INTEGER PRIMARY KEY REFERENCES users(id),
          enabled INTEGER NOT NULL DEFAULT 0, interests TEXT NOT NULL DEFAULT '[]', learning TEXT NOT NULL DEFAULT '');
        CREATE TABLE IF NOT EXISTS buddy_requests(sender INTEGER REFERENCES users(id), recipient INTEGER REFERENCES users(id),
          status TEXT NOT NULL CHECK(status IN ('pending','accepted','declined','blocked')), PRIMARY KEY(sender,recipient));
        ''')
        initialize_companions(db)
        initialize_daily(db)
        if not db.execute('SELECT 1 FROM users LIMIT 1').fetchone():
            for code, student, parent in [('2401', 'Kai Wong', 'Mrs Wong'), ('2402', 'Mia Chan', 'Mr Chan')]:
                add_account(db, 'QTS-' + code, 'growth', 'student', student, '1A')
                add_account(db, 'PARENT-' + code, 'growth', 'parent', parent)
                db.execute('INSERT INTO family_links SELECT p.id,s.id FROM users p,users s WHERE p.username=? AND s.username=?',
                           ('PARENT-' + code, 'QTS-' + code))

def public_user(row):
    return {k: row[k] for k in ('id', 'username', 'role', 'name', 'classroom')}

INTERESTS = {'art', 'music', 'sport', 'reading', 'science', 'games', 'nature', 'making'}
LEARNING = {'together', 'quiet', 'trying', 'planning', 'flexible'}

def community_stats(db, now=None):
    """One fixed question, previous complete UTC month, no class or person filters.

    Deduplicate before checking consent, so an older shared answer never replaces
    a newer private/skipped answer. Thresholds mitigate disclosure; not formal DP.
    """
    end = (now or datetime.now(timezone.utc)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    start = (end - timedelta(days=1)).replace(day=1)
    rows = db.execute('''SELECT r.answers,s.run_id FROM activity_runs r
        LEFT JOIN stress_shares s ON s.run_id=r.id
        WHERE r.id IN (SELECT MAX(id) FROM activity_runs WHERE activity_id='stress'
        AND completed_at>=? AND completed_at<? GROUP BY student_id)''', (start.isoformat(), end.isoformat())).fetchall()
    answers = [json.loads(r['answers'])[0] for r in rows if r['run_id'] is not None]
    answers = [a for a in answers if a >= 0]
    yes = sum(a >= 1 for a in answers)
    result = {'month': start.strftime('%Y-%m'), 'available': False}
    # Hide counts and percentages for both small cohorts and small answer groups.
    if len(answers) >= 20 and yes >= 5 and len(answers)-yes >= 5:
        result.update(available=True, percent=5*round(100*yes/len(answers)/5))
    return result

def community_data(db, user):
    row = db.execute('SELECT * FROM buddy_profiles WHERE student_id=?', (user['id'],)).fetchone()
    profile = {'enabled': bool(row['enabled']) if row else False,
               'interests': json.loads(row['interests']) if row else [], 'learning': row['learning'] if row else ''}
    requests = db.execute('SELECT * FROM buddy_requests WHERE sender=? OR recipient=?', (user['id'], user['id'])).fetchall()
    matches = []
    if profile['enabled'] and user['classroom']:
        # Classroom is assigned by the school, never taken from a posted profile.
        candidates = db.execute('''SELECT u.id,p.interests,p.learning FROM users u JOIN buddy_profiles p ON p.student_id=u.id
            WHERE u.role='student' AND u.classroom=? AND u.id!=? AND p.enabled=1''', (user['classroom'], user['id'])).fetchall()
        for candidate in candidates:
            pair = [r for r in requests if candidate['id'] in (r['sender'],r['recipient'])]
            if any(r['status'] in ('blocked','declined') for r in pair):
                continue
            common = sorted(set(profile['interests']) & set(json.loads(candidate['interests'])))
            same_learning = bool(profile['learning'] and profile['learning'] == candidate['learning'])
            status = 'accepted' if any(r['status']=='accepted' for r in pair) else 'incoming' if any(r['recipient']==user['id'] and r['status']=='pending' for r in pair) else 'outgoing' if pair else 'suggested'
            if common or same_learning or pair:
                matches.append({'id': candidate['id'], 'alias': f"Explorer {candidate['id']:03d}", 'common': common,
                                'learning': candidate['learning'] if same_learning else '', 'status':status})
    matches.sort(key=lambda x: (-len(x['common'])-bool(x['learning']), x['id']))
    blocked = sorted({r['recipient'] if r['sender']==user['id'] else r['sender'] for r in requests if r['status']=='blocked' and r['sender']==user['id']})
    return {'profile': profile, 'matches': matches, 'blocked': blocked, 'stats': community_stats(db),
            'has_shares': bool(db.execute('SELECT 1 FROM stress_shares s JOIN activity_runs r ON r.id=s.run_id WHERE r.student_id=? LIMIT 1',(user['id'],)).fetchone()),
            'alias': f"Explorer {user['id']:03d}"}

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass  # Do not log credentials, cookies or student answers.

    def reply(self, status, body, cookie=None, mime='application/json'):
        raw = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(raw)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'same-origin')
        self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'")
        if cookie:
            self.send_header('Set-Cookie', cookie)
        self.end_headers()
        self.wfile.write(raw)

    def token(self):
        cookie = SimpleCookie()
        try:
            cookie.load(self.headers.get('Cookie', ''))
            value = cookie.get('qts_session')
            return hashlib.sha256(value.value.encode()).hexdigest() if value else ''
        except Exception:
            return ''

    def user(self, db):
        return db.execute('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires>?',
                          (self.token(), time.time())).fetchone()

    def do_GET(self):
        path = self.path.split('?')[0]
        # Reject foreign Host headers to limit local DNS rebinding.
        if self.headers.get('Host') not in {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}:
            return self.reply(403, {'error': 'origin'})
        if path in PUBLIC:
            file_path, mime = PUBLIC[path]
            return self.reply(200, file_path.read_bytes(), mime=mime)
        if path == '/api/companions':
            with connection() as db:
                user = self.user(db)
                if not user:
                    return self.reply(401, {'error':'signin'})
                if user['role'] != 'student':
                    return self.reply(403, {'error':'read_only'})
                return self.reply(200, companion_data(db,user['id'],ACTIVITIES))
        if path == '/api/community':
            with connection() as db:
                user = self.user(db)
                if not user:
                    return self.reply(401, {'error': 'signin'})
                if user['role'] != 'student':
                    return self.reply(403, {'error': 'read_only'})
                return self.reply(200, community_data(db, user))
        if path == '/api/me':
            with connection() as db:
                user = self.user(db)
                if not user:
                    return self.reply(401, {'error': 'signin'})
                if user['role'] == 'student':
                    students = [user]
                else:
                    students = db.execute('SELECT u.* FROM users u JOIN family_links f ON f.student_id=u.id WHERE f.parent_id=? ORDER BY u.name', (user['id'],)).fetchall()
                result = []
                for student in students:
                    item = public_user(student)
                    item['lessons'] = [dict(r) for r in db.execute('SELECT day,completed_at FROM lessons WHERE student_id=? ORDER BY day', (student['id'],))]
                    if user['role'] == 'student':
                        item['daily_notes'] = [dict(r) for r in db.execute('SELECT day,discovery,updated_at FROM daily_notes WHERE student_id=? ORDER BY day', (student['id'],))]
                        item['reflections'] = [dict(r) for r in db.execute('SELECT day,mood,selections FROM reflections WHERE student_id=?', (student['id'],))]
                        item['activity_runs'] = [dict(r) for r in db.execute('SELECT id,activity_id,unit,answers,completed_at FROM activity_runs WHERE student_id=? ORDER BY id DESC LIMIT 100', (student['id'],))]
                    item['activity_progress'] = [dict(r) for r in db.execute('SELECT unit,COUNT(DISTINCT activity_id) AS completed FROM activity_runs WHERE student_id=? GROUP BY unit', (student['id'],))]
                    result.append(item)
                return self.reply(200, {'user': public_user(user), 'students': result})
        return self.reply(404, {'error': 'not_found'})

    def do_POST(self):
        allowed = {f'http://127.0.0.1:{self.server.server_port}', f'http://localhost:{self.server.server_port}'}
        if (self.headers.get('Origin') not in allowed or self.headers.get('X-QTS-Request') != '1'
                or self.headers.get('Host') not in {a.removeprefix('http://') for a in allowed}):
            return self.reply(403, {'error': 'origin'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 8192:
                return self.reply(400, {'error': 'invalid'})
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.reply(400, {'error': 'invalid'})
        with connection() as db:
            if self.path == '/api/login':
                client = self.client_address[0]
                attempt = db.execute('SELECT * FROM login_attempts WHERE client=?', (client,)).fetchone()
                if attempt and attempt['reset_at'] > time.time() and attempt['failures'] >= 10:
                    return self.reply(429, {'error': 'rate_limit'})
                username, password = data.get('username', ''), data.get('password', '')
                if not isinstance(username, str) or not isinstance(password, str) or len(username) > 100 or len(password) > 256:
                    return self.reply(400, {'error': 'invalid'})
                user = db.execute('SELECT * FROM users WHERE username=?', (username.strip().upper(),)).fetchone()
                salt = bytes.fromhex(user['salt']) if user else b'unknown-user-salt'
                digest = password_hash(password, salt)
                if not user or not hmac.compare_digest(digest, user['password_hash']) or user['role'] != data.get('role'):
                    failures = attempt['failures'] + 1 if attempt and attempt['reset_at'] > time.time() else 1
                    reset_at = attempt['reset_at'] if attempt and attempt['reset_at'] > time.time() else time.time() + 300
                    db.execute('INSERT OR REPLACE INTO login_attempts VALUES(?,?,?)', (client, failures, reset_at))
                    return self.reply(401, {'error': 'credentials'})
                db.execute('DELETE FROM login_attempts WHERE client=?', (client,))
                db.execute('DELETE FROM sessions WHERE token_hash=? OR expires<=?', (self.token(), time.time()))
                token = secrets.token_urlsafe(32)
                duration = 604800 if data.get('remember') is True else 28800
                db.execute('INSERT INTO sessions VALUES(?,?,?)', (hashlib.sha256(token.encode()).hexdigest(), user['id'], time.time() + duration))
                cookie = f'qts_session={token}; HttpOnly; SameSite=Strict; Path=/'
                if data.get('remember') is True:
                    cookie += f'; Max-Age={duration}'
                return self.reply(200, {'ok': True}, cookie)
            user = self.user(db)
            if not user:
                return self.reply(401, {'error': 'signin'})
            if self.path == '/api/logout':
                db.execute('DELETE FROM sessions WHERE token_hash=?', (self.token(),))
                return self.reply(200, {'ok': True}, 'qts_session=; Max-Age=0; HttpOnly; SameSite=Strict; Path=/')
            if self.path.startswith('/api/companions/'):
                if user['role'] != 'student':
                    return self.reply(403, {'error':'read_only'})
                status,result=companion_write(db,user['id'],self.path,data,ACTIVITIES)
                return self.reply(status,result)
            if self.path.startswith('/api/daily/'):
                if user['role'] != 'student':
                    return self.reply(403, {'error':'read_only'})
                status,result = daily_write(db,user['id'],self.path,data)
                return self.reply(status,result)
            if self.path.startswith('/api/community/'):
                if user['role'] != 'student':
                    return self.reply(403, {'error': 'read_only'})
                if self.path == '/api/community/profile':
                    enabled, interests, learning = data.get('enabled'), data.get('interests'), data.get('learning')
                    if type(enabled) is not bool or not isinstance(interests,list) or len(interests)>4 or any(not isinstance(i,str) or i not in INTERESTS for i in interests) or not isinstance(learning,str) or learning not in LEARNING|{''}:
                        return self.reply(400, {'error':'invalid'})
                    if enabled and (not user['classroom'] or not interests):
                        return self.reply(400, {'error':'profile_required'})
                    db.execute('INSERT OR REPLACE INTO buddy_profiles VALUES(?,?,?,?)', (user['id'],int(enabled),json.dumps(sorted(set(interests))),learning))
                    if not enabled:
                        db.execute("DELETE FROM buddy_requests WHERE (sender=? OR recipient=?) AND status!='blocked'", (user['id'],user['id']))
                    return self.reply(200, {'ok':True})
                if self.path == '/api/community/withdraw':
                    db.execute('DELETE FROM stress_shares WHERE run_id IN (SELECT id FROM activity_runs WHERE student_id=?)',(user['id'],))
                    return self.reply(200, {'ok':True})
                if self.path == '/api/community/request':
                    target, action = data.get('target'), data.get('action')
                    if type(target) is not int or target == user['id'] or action not in ('invite','accept','decline','remove','block','unblock'):
                        return self.reply(400, {'error':'invalid'})
                    if action == 'unblock':
                        db.execute("DELETE FROM buddy_requests WHERE sender=? AND recipient=? AND status='blocked'",(user['id'],target))
                        return self.reply(200, {'ok':True})
                    matches = community_data(db,user)['matches']
                    match = next((m for m in matches if m['id']==target), None)
                    if not match:
                        return self.reply(403, {'error':'unavailable'})
                    if action=='invite' and match['status']=='suggested':
                        db.execute("INSERT INTO buddy_requests VALUES(?,?,'pending')",(user['id'],target))
                    elif action in ('accept','decline') and match['status']=='incoming':
                        db.execute('UPDATE buddy_requests SET status=? WHERE sender=? AND recipient=?',('accepted' if action=='accept' else 'declined',target,user['id']))
                    elif action in ('remove','block'):
                        db.execute('DELETE FROM buddy_requests WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)',(user['id'],target,target,user['id']))
                        db.execute('INSERT INTO buddy_requests VALUES(?,?,?)',(user['id'],target,'blocked' if action=='block' else 'declined'))
                    else:
                        return self.reply(409, {'error':'unavailable'})
                    return self.reply(200, {'ok':True})
                return self.reply(404, {'error':'not_found'})
            if self.path == '/api/checkins':
                if user['role'] != 'student':
                    return self.reply(403, {'error': 'read_only'})
                activity_id = data.get('activity_id')
                activity = ACTIVITIES.get(activity_id) if isinstance(activity_id, str) else None
                answers = data.get('answers')
                if not activity or not isinstance(answers, list) or len(answers) != len(activity['questions']):
                    return self.reply(400, {'error': 'invalid'})
                for answer, question in zip(answers, activity['questions']):
                    options = len(question.get('options', [])) if activity['kind'] != 'check' else 4
                    if type(answer) is not int or answer < -1 or answer >= options:
                        return self.reply(400, {'error': 'invalid'})
                if all(answer == -1 for answer in answers):
                    return self.reply(400, {'error': 'empty'})
                cursor = db.execute('INSERT INTO activity_runs(student_id,activity_id,unit,answers,completed_at) VALUES(?,?,?,?,?)',
                                    (user['id'], activity['id'], activity['unit'], json.dumps(answers), datetime.now(timezone.utc).isoformat()))
                if activity_id == 'stress' and data.get('share_aggregate') is True and answers[0] >= 0:
                    db.execute('INSERT INTO stress_shares VALUES(?)', (cursor.lastrowid,))
                return self.reply(200, {'ok': True, 'id': cursor.lastrowid})
            if self.path == '/api/complete':
                if user['role'] != 'student':
                    return self.reply(403, {'error': 'read_only'})
                # Only Day 1 is currently authored; the server accepts no invented lesson completions.
                if type(data.get('day')) is not int or data['day'] != 1:
                    return self.reply(400, {'error': 'invalid_day'})
                mood, selections = data.get('mood'), data.get('selections')
                if type(mood) is not int or not 0 <= mood <= 4 or not isinstance(selections, list) or not 1 <= len(selections) <= 2 or any(type(x) is not int or x not in range(6) for x in selections):
                    return self.reply(400, {'error': 'invalid'})
                db.execute('INSERT OR IGNORE INTO lessons VALUES(?,?,?)', (user['id'], 1, datetime.now(timezone.utc).isoformat()))
                db.execute('INSERT OR REPLACE INTO reflections VALUES(?,?,?,?)', (user['id'], 1, mood, json.dumps(selections)))
                return self.reply(200, {'ok': True})
            return self.reply(404, {'error': 'not_found'})

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8799)
    parser.add_argument('--create', metavar='USERNAME')
    parser.add_argument('--role', choices=['student', 'parent'])
    parser.add_argument('--name')
    parser.add_argument('--classroom', default='')
    parser.add_argument('--link', nargs=2, metavar=('PARENT', 'STUDENT'))
    args = parser.parse_args()
    initialize()
    if args.create:
        if not args.role or not args.name:
            parser.error('--create requires --role and --name')
        password = getpass.getpass('New account password: ')
        if len(password) < 12:
            parser.error('Use at least 12 characters for new accounts.')
        with connection() as db:
            add_account(db, args.create, password, args.role, args.name, args.classroom)
        print('Account created.')
    elif args.link:
        with connection() as db:
            parent = db.execute("SELECT id FROM users WHERE username=? AND role='parent'", (args.link[0].upper(),)).fetchone()
            student = db.execute("SELECT id FROM users WHERE username=? AND role='student'", (args.link[1].upper(),)).fetchone()
            if not parent or not student:
                parser.error('Choose an existing parent and an existing student.')
            db.execute('INSERT OR IGNORE INTO family_links VALUES(?,?)', (parent['id'], student['id']))
        print('Family linked.')
    else:
        print(f'QTS running at http://127.0.0.1:{args.port}', flush=True)
        ThreadingHTTPServer(('127.0.0.1', args.port), Handler).serve_forever()


if __name__ == '__main__':
    main()
