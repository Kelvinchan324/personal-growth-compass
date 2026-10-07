"""Non-clinical story progression. Never inspect moods or quiz answer values."""
import json

def initialize_companions(db):
    db.executescript('''
      CREATE TABLE IF NOT EXISTS companion_settings(student_id INTEGER PRIMARY KEY REFERENCES users(id),
        companion TEXT NOT NULL DEFAULT 'both', motion INTEGER NOT NULL DEFAULT 1, dock INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS companion_practice(student_id INTEGER REFERENCES users(id), activity_id TEXT NOT NULL,
        PRIMARY KEY(student_id,activity_id));
      CREATE TABLE IF NOT EXISTS companion_choices(student_id INTEGER REFERENCES users(id), chapter INTEGER NOT NULL,
        route TEXT NOT NULL CHECK(route IN ('care','explore','create')), PRIMARY KEY(student_id,chapter));
    ''')

def companion_data(db, student_id, activities):
    settings = db.execute('SELECT companion,motion,dock FROM companion_settings WHERE student_id=?',(student_id,)).fetchone()
    choices = [dict(r) for r in db.execute('SELECT chapter,route FROM companion_choices WHERE student_id=? ORDER BY chapter',(student_id,))]
    activity_ids = {r[0] for r in db.execute('SELECT activity_id FROM activity_runs WHERE student_id=? UNION SELECT activity_id FROM companion_practice WHERE student_id=?',(student_id,student_id))}
    daily_units = {(r[0]-1)//40+1 for r in db.execute('SELECT day FROM lessons WHERE student_id=?',(student_id,)) if 1 <= r[0] <= 280}
    units = sorted({activities[i]['unit'] for i in activity_ids if i in activities} | daily_units)
    chapters = {r['chapter'] for r in choices}
    available = [i for i in range(1,8) if i in units and all(j in chapters for j in range(1,i))]
    count = len(choices)
    ending = None
    if count == 7:
        # Most-selected story route; a tie uses its most recent selection.
        routes = [r['route'] for r in choices]
        ending = max(set(routes), key=lambda route:(routes.count(route), max(i for i,r in enumerate(routes) if r==route)))
    return {'settings': {'companion': settings['companion'], 'motion': bool(settings['motion']), 'dock': bool(settings['dock'])} if settings else {'companion':'both','motion':True,'dock':True},
            'choices':choices,'practised_units':units,'available':available,'completed':count,
            'growth':3 if count==7 else 2 if count>=4 else 1 if count>=2 else 0,'ending':ending}

def companion_write(db, student_id, path, data, activities):
    if path == '/api/companions/settings':
        animal,motion,dock=data.get('companion'),data.get('motion'),data.get('dock')
        if animal not in ('cat','dog','both') or type(motion) is not bool or type(dock) is not bool:
            return 400, {'error':'invalid'}
        db.execute('INSERT OR REPLACE INTO companion_settings VALUES(?,?,?,?)',(student_id,animal,int(motion),int(dock)))
    elif path == '/api/companions/practice':
        activity_id=data.get('activity_id')
        if not isinstance(activity_id,str) or activity_id not in activities:
            return 400, {'error':'invalid'}
        # Explicitly self-reported practice, not a verified lesson/quiz completion.
        db.execute('INSERT OR IGNORE INTO companion_practice VALUES(?,?)',(student_id,activity_id))
    elif path == '/api/companions/choice':
        chapter,route=data.get('chapter'),data.get('route')
        if type(chapter) is not int or chapter not in range(1,8) or route not in ('care','explore','create'):
            return 400, {'error':'invalid'}
        if chapter not in companion_data(db,student_id,activities)['available']:
            return 403, {'error':'chapter_locked'}
        db.execute('INSERT OR REPLACE INTO companion_choices VALUES(?,?,?)',(student_id,chapter,route))
    else:
        return 404, {'error':'not_found'}
    return 200, {'ok':True,'companions':companion_data(db,student_id,activities)}
