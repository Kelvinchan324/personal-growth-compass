"""Daily lesson completion records. Private discoveries are optional, never scores."""
import json
from datetime import datetime, timezone
from pathlib import Path

CONTENT_DIR = Path(__file__).resolve().parent.parent / 'content'
CATALOG = json.loads((CONTENT_DIR / 'daily-lessons.json').read_text(encoding='utf-8'))
ALLOWED_FILES = {f'daily-unit-{i}.json' for i in range(1,8)}
if len(CATALOG['files']) != 7 or set(CATALOG['files']) != ALLOWED_FILES:
    raise ValueError('Daily catalogue must list the seven known unit files')
LESSONS = {}
for filename in CATALOG['files']:
    unit = json.loads((CONTENT_DIR / filename).read_text(encoding='utf-8'))
    expected_unit = int(filename.removeprefix('daily-unit-').removesuffix('.json'))
    if unit['unit'] != expected_unit:
        raise ValueError('Daily unit does not match its filename')
    for lesson in unit['lessons']:
        day = lesson['day']
        if type(day) is not int or day not in range(1,281) or lesson['unit'] != expected_unit or (day-1)//40+1 != expected_unit or day in LESSONS:
            raise ValueError('Duplicate or misplaced daily lesson')
        LESSONS[day] = lesson

def initialize_daily(db):
    db.execute('''CREATE TABLE IF NOT EXISTS daily_notes(student_id INTEGER REFERENCES users(id),
        day INTEGER NOT NULL, discovery INTEGER NOT NULL, updated_at TEXT NOT NULL,
        PRIMARY KEY(student_id,day))''')

def daily_write(db, student_id, path, data):
    day = data.get('day')
    lesson = LESSONS.get(day) if type(day) is int else None
    if not lesson:
        return 400, {'error':'invalid_day'}
    if path == '/api/daily/forget':
        db.execute('DELETE FROM daily_notes WHERE student_id=? AND day=?',(student_id,day))
        return 200, {'ok':True}
    if path != '/api/daily/complete':
        return 404, {'error':'not_found'}
    answers, discovery, save = data.get('games'), data.get('discovery'), data.get('save_private')
    if type(save) is not bool or (discovery is not None and (type(discovery) is not int or discovery not in range(len(lesson['reflection']['options'])))):
        return 400, {'error':'invalid'}
    if not isinstance(answers,list) or len(answers) != len(lesson['games']):
        return 400, {'error':'invalid'}
    for answer, game in zip(answers,lesson['games']):
        if game['type'] == 'choice':
            if type(answer) is not int or answer not in range(len(game['options'])):
                return 400, {'error':'invalid'}
        elif game['type'] == 'pick':
            if not isinstance(answer,list) or len(answer) != game['choose'] or any(type(i) is not int or i not in range(len(game['options'])) for i in answer) or len(set(answer)) != len(answer):
                return 400, {'error':'invalid'}
        elif game['type'] in ('order','match'):
            if not isinstance(answer,list) or any(type(i) is not int for i in answer) or sorted(answer) != list(range(len(game['items']))):
                return 400, {'error':'invalid'}
        else:
            return 400, {'error':'invalid'}
    now = datetime.now(timezone.utc).isoformat()
    # Participation, not accuracy or a clinical score. Reviews do not inflate progress.
    db.execute('INSERT OR IGNORE INTO lessons VALUES(?,?,?)',(student_id,day,now))
    if save and discovery is not None:
        db.execute('INSERT OR REPLACE INTO daily_notes VALUES(?,?,?,?)',(student_id,day,discovery,now))
    return 200, {'ok':True, 'private_saved':save and discovery is not None}
