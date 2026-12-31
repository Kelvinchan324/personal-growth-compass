import http.cookiejar
import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
import sys
from pathlib import Path
from http.server import ThreadingHTTPServer
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backend import server

class AccountsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        server.DB = Path(cls.temp.name) / 'test.sqlite3'
        server.initialize()
        cls.httpd = ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        cls.base = f'http://127.0.0.1:{cls.httpd.server_port}'
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.temp.cleanup()

    def client(self):
        return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def request(self, client, path, data=None, origin=None):
        headers = {'Origin': origin or self.base, 'X-QTS-Request': '1', 'Content-Type': 'application/json'}
        req = urllib.request.Request(self.base + path, headers=headers, data=json.dumps(data).encode() if data is not None else None)
        try:
            with client.open(req) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

    def login(self, client, username, role, password='growth'):
        return self.request(client, '/api/login', {'username': username, 'password': password, 'role': role})

    def test_linked_accounts_and_privacy(self):
        student, parent, other_parent = self.client(), self.client(), self.client()
        self.assertEqual(self.request(student, '/api/me')[0], 401)
        self.assertEqual(self.login(student, 'QTS-2401', 'student', 'wrong')[0], 401)
        self.assertEqual(self.login(student, 'QTS-2401', 'parent')[0], 401)
        self.assertEqual(self.login(student, 'QTS-2401', 'student')[0], 200)
        completion = {'day': 1, 'mood': 3, 'selections': [0,1]}
        self.assertEqual(self.request(student, '/api/complete', completion)[0], 200)
        self.assertEqual(self.request(student, '/api/complete', completion)[0], 200)
        own = self.request(student, '/api/me')[1]
        self.assertEqual(len(own['students'][0]['lessons']), 1)
        self.assertEqual(own['students'][0]['reflections'][0]['mood'], 3)
        self.assertNotIn('password', json.dumps(own))
        self.assertEqual(self.login(parent, 'PARENT-2401', 'parent')[0], 200)
        child = self.request(parent, '/api/me')[1]['students'][0]
        self.assertEqual(child['username'], 'QTS-2401')
        self.assertEqual(len(child['lessons']), 1)
        self.assertNotIn('reflections', child)
        self.assertEqual(self.request(parent, '/api/complete', completion)[0], 403)
        self.assertEqual(self.login(other_parent, 'PARENT-2402', 'parent')[0], 200)
        other = self.request(other_parent, '/api/me')[1]['students']
        self.assertEqual([x['username'] for x in other], ['QTS-2402'])
        self.assertEqual(other[0]['lessons'], [])
        self.request(student, '/api/complete', {**completion, 'student_id': other[0]['id']})
        self.assertEqual(self.request(other_parent, '/api/me')[1]['students'][0]['lessons'], [])
        self.assertEqual(self.request(student, '/api/logout', {})[0], 200)
        self.assertEqual(self.request(student, '/api/me')[0], 401)
        self.assertEqual(self.login(student, 'QTS-2401', 'student')[0], 200)
        self.assertEqual(len(self.request(student, '/api/me')[1]['students'][0]['lessons']), 1)

    def test_daily_all_authored_games_roundtrip(self):
        from backend.daily import LESSONS
        student=self.client();self.login(student,'QTS-2402','student')
        own=self.request(student,'/api/me')[1]['students'][0]
        sid=own['id'];previous={r['day'] for r in own['lessons']}
        try:
            for day,lesson in LESSONS.items():
                # Participation accepts every valid choice, not only an implied correct answer.
                answers=[]
                for game in lesson['games']:
                    if game['type']=='choice':answers.append(len(game['options'])-1)
                    elif game['type']=='pick':answers.append(list(reversed(range(len(game['options']))))[:game['choose']])
                    else:answers.append(list(reversed(range(len(game['items'])))))
                status,result=self.request(student,'/api/daily/complete',{'day':day,'games':answers,'discovery':None,'save_private':False})
                self.assertEqual(status,200,day);self.assertFalse(result['private_saved'])
            saved=self.request(student,'/api/me')[1]['students'][0]
            self.assertTrue(set(LESSONS).issubset({r['day'] for r in saved['lessons']}))
            self.assertEqual(saved['daily_notes'],own['daily_notes'])
        finally:
            with server.connection() as db:
                db.executemany('DELETE FROM lessons WHERE student_id=? AND day=?',[(sid,day) for day in LESSONS if day not in previous])

    def test_daily_lesson_catalog_and_private_discoveries(self):
        from backend.daily import LESSONS
        self.assertEqual(set(LESSONS),set(range(1,281)))
        for unit in range(7):
            self.assertTrue(set(range(unit*40+1,unit*40+41)).issubset(LESSONS))
        self.assertEqual({l['unit'] for l in LESSONS.values()},set(range(1,8)))
        for day,lesson in LESSONS.items():
            self.assertEqual(lesson['unit'],(day-1)//40+1)
            self.assertGreaterEqual(len(lesson['games']),2)
            pairs=[lesson[k] for k in ('title','story','concept','home')]+lesson['action']+[lesson['reflection']['question']]+lesson['reflection']['options']
            for game in lesson['games']:
                pairs.append(game['question'])
                if game['type'] in ('choice','pick'):
                    self.assertEqual(len(game['options']),len(game['feedback']))
                    pairs+=game['options']+game['feedback']
                    if game['type']=='pick':
                        self.assertIs(type(game['choose']),int)
                        self.assertGreaterEqual(game['choose'],1)
                        self.assertLess(game['choose'],len(game['options']))
                        pairs.append(game['explanation'])
                elif game['type']=='order':
                    pairs+=game['items']+[game['explanation']]
                elif game['type']=='match':
                    pairs+=[item[side] for item in game['items'] for side in ('left','right')]+[game['explanation']]
                else:self.fail('Unsupported game type')
            for pair in pairs:
                self.assertTrue(pair['zh'].strip());self.assertTrue(pair['en'].strip())
            self.assertGreater(len(lesson['story']['en']),180)
        student,parent,other=self.client(),self.client(),self.client()
        self.login(student,'QTS-2402','student');self.login(parent,'PARENT-2402','parent');self.login(other,'QTS-2401','student')
        sid=self.request(student,'/api/me')[1]['user']['id']
        payload={'day':2,'games':[1,[2,0,1]],'discovery':1,'save_private':True}
        try:
            self.assertEqual(self.request(self.client(),'/api/daily/complete',payload)[0],401)
            self.assertEqual(self.request(parent,'/api/daily/complete',payload)[0],403)
            for bad in [{**payload,'day':True},{**payload,'day':281},{**payload,'games':[]},{**payload,'games':[0,[1,1,2]]},{**payload,'games':[True,[0,1,2]]},{**payload,'discovery':3},{**payload,'save_private':'yes'}]:
                self.assertEqual(self.request(student,'/api/daily/complete',bad)[0],400)
            self.assertEqual(self.request(student,'/api/daily/complete',payload)[0],200)
            self.assertEqual(self.request(student,'/api/daily/complete',{**payload,'save_private':False,'discovery':None})[0],200)
            own=self.request(student,'/api/me')[1]['students'][0]
            self.assertEqual(len([r for r in own['lessons'] if r['day']==2]),1)
            self.assertEqual(next(r for r in own['daily_notes'] if r['day']==2)['discovery'],1)
            self.assertNotIn('daily_notes',self.request(parent,'/api/me')[1]['students'][0])
            self.assertFalse(any(r['day']==2 for r in self.request(other,'/api/me')[1]['students'][0]['daily_notes']))
            self.assertEqual(self.request(parent,'/api/daily/forget',{'day':2})[0],403)
            self.assertEqual(self.request(other,'/api/daily/forget',{'day':2,'student_id':sid})[0],200)
            self.assertTrue(self.request(student,'/api/me')[1]['students'][0]['daily_notes'])
            self.assertEqual(self.request(student,'/api/daily/forget',{'day':2})[0],200)
            self.assertFalse(self.request(student,'/api/me')[1]['students'][0]['daily_notes'])
            self.assertEqual(self.request(student,'/api/daily/complete',{**payload,'day':41,'discovery':None,'save_private':False})[0],200)
            pets=self.request(student,'/api/companions')[1]
            self.assertIn(2,pets['practised_units'])
            self.assertEqual(self.request(student,'/api/daily/complete',{**payload,'day':3,'games':[0,[0,1,2]],'save_private':False})[0],200)
            self.assertEqual(self.request(student,'/api/daily/complete',{**payload,'day':3,'games':[0,[0,0,2]]})[0],400)
        finally:
            with server.connection() as db:
                db.execute('DELETE FROM daily_notes WHERE student_id=? AND day IN (2,3,41)',(sid,))
                db.execute('DELETE FROM lessons WHERE student_id=? AND day IN (2,3,41)',(sid,))

    def test_daily_pick_cards_validation_and_all_pairs(self):
        from itertools import combinations
        from backend.daily import LESSONS
        student,parent=self.client(),self.client()
        self.login(student,'QTS-2402','student');self.login(parent,'PARENT-2402','parent')
        before=self.request(student,'/api/me')[1]['students'][0]
        sid=before['id'];day=169;game=LESSONS[day]['games'][1]
        payload={'day':day,'games':[0,[0,1]],'discovery':None,'save_private':False}
        try:
            self.assertEqual(self.request(self.client(),'/api/daily/complete',payload)[0],401)
            self.assertEqual(self.request(parent,'/api/daily/complete',payload)[0],403)
            for selection in [None,0,[],[0],[0,1,2],[0,0],[-1,0],[0,4],[True,1],[0,1.0],[0,'1'],[{},1]]:
                self.assertEqual(self.request(student,'/api/daily/complete',{**payload,'games':[0,selection]})[0],400,selection)
            self.assertEqual(self.request(student,'/api/me')[1]['students'][0]['lessons'],before['lessons'])
            for pair in combinations(range(len(game['options'])),game['choose']):
                # Every distinct combination is accepted; reversed order is equally valid.
                for selection in [list(pair),list(reversed(pair))]:
                    status,result=self.request(student,'/api/daily/complete',{**payload,'games':[0,selection]})
                    self.assertEqual(status,200);self.assertFalse(result['private_saved'])
            own=self.request(student,'/api/me')[1]['students'][0]
            self.assertEqual(len([row for row in own['lessons'] if row['day']==day]),1)
            self.assertEqual(own['daily_notes'],before['daily_notes'])
            self.assertNotIn('daily_notes',self.request(parent,'/api/me')[1]['students'][0])
        finally:
            if day not in {row['day'] for row in before['lessons']}:
                with server.connection() as db:db.execute('DELETE FROM lessons WHERE student_id=? AND day=?',(sid,day))

    def test_life_planning_catalog_and_private_progress(self):
        planning=[a for a in server.ACTIVITIES.values() if a['kind']=='planning']
        self.assertEqual(len(server.ACTIVITIES),21)
        self.assertEqual(sum(len(a['questions']) for a in server.ACTIVITIES.values()),76)
        self.assertEqual(sorted(a['unit'] for a in planning),list(range(1,8)))
        for a in planning:
            self.assertEqual(a['theme'],'life-planning')
            self.assertEqual(len(a['questions']),3)
            for value in [a['title'],a['intro'],a['reading'],a['action']]:
                self.assertTrue(value['zh']);self.assertTrue(value['en'])
            for q in a['questions']:
                self.assertEqual(len(q['options']),3);self.assertEqual(len(q['feedback']),3)
                for value in [q['text']]+q['options']+q['feedback']:
                    self.assertTrue(value['zh']);self.assertTrue(value['en'])
        student,parent=self.client(),self.client()
        self.login(student,'QTS-2401','student');self.login(parent,'PARENT-2401','parent')
        ids=[]
        try:
            for a in planning:
                status,result=self.request(student,'/api/checkins',{'activity_id':a['id'],'answers':[0,-1,2],'share_aggregate':True})
                self.assertEqual(status,200);ids.append(result['id'])
            own=self.request(student,'/api/me')[1]['students'][0]
            stored=[r for r in own['activity_runs'] if r['id'] in ids]
            self.assertEqual(len(stored),7)
            self.assertTrue(all(json.loads(r['answers'])==[0,-1,2] for r in stored))
            self.assertFalse(self.request(student,'/api/community')[1]['has_shares'])
            child=self.request(parent,'/api/me')[1]['students'][0]
            self.assertNotIn('activity_runs',child)
            self.assertEqual(len(child['activity_progress']),7)
            self.assertEqual(self.request(parent,'/api/checkins',{'activity_id':'life-values','answers':[0,1,2]})[0],403)
            self.assertEqual(self.request(student,'/api/checkins',{'activity_id':'life-values','answers':[0,1,3]})[0],400)
            self.assertEqual(self.request(student,'/api/checkins',{'activity_id':'life-values','answers':[-1]*3})[0],400)
        finally:
            with server.connection() as db:
                for rid in ids:db.execute('DELETE FROM activity_runs WHERE id=?',(rid,))

    def test_database_and_origin_protection(self):
        client = self.client()
        for path in ['/server.py', '/data/growth.sqlite3', '/README.md', '/../server.py']:
            self.assertEqual(self.request(client, path)[0], 404)
        self.assertEqual(self.request(client, '/api/login', {}, 'https://unrelated.example')[0], 403)
        with server.connection() as db:
            rows = db.execute('SELECT password_hash,salt FROM users').fetchall()
        self.assertEqual(len({row['salt'] for row in rows}), 4)
        self.assertTrue(all(row['password_hash'] != 'growth' for row in rows))

    def test_companions_story_gates_endings_and_privacy(self):
        a,b,parent,guest=self.client(),self.client(),self.client(),self.client()
        self.login(a,'QTS-2401','student');self.login(b,'QTS-2402','student');self.login(parent,'PARENT-2401','parent')
        uid=self.request(a,'/api/me')[1]['user']['id']
        baseline=self.request(a,'/api/me')[1]['students'][0]['activity_progress']
        self.assertEqual(self.request(guest,'/api/companions')[0],401)
        self.assertEqual(self.request(parent,'/api/companions')[0],403)
        self.assertEqual(self.request(parent,'/api/companions/practice',{'activity_id':'feelings'})[0],403)
        self.assertEqual(self.request(a,'/api/companions/choice',{'chapter':1,'route':'care'})[0],403)
        self.assertEqual(self.request(a,'/api/companions/practice',{'activity_id':'invented'})[0],400)
        inserted=None
        try:
            # Participation without any recorded answer can unlock all chapters.
            for n,activity in enumerate(['feelings','stress','strengths','friendship','team','goals','balance'],1):
                self.assertEqual(self.request(a,'/api/companions/practice',{'activity_id':activity,'student_id':999})[0],200)
            self.assertEqual(self.request(a,'/api/companions/choice',{'chapter':7,'route':'care'})[0],403)
            for n in range(1,8):
                result=self.request(a,'/api/companions/choice',{'chapter':n,'route':'care'})[1]['companions']
                self.assertEqual(result['completed'],n)
                self.assertEqual(result['growth'],3 if n==7 else 2 if n>=4 else 1 if n>=2 else 0)
            self.assertEqual(result['ending'],'care')
            for route in ['explore','create']:
                for n in range(1,8):
                    result=self.request(a,'/api/companions/choice',{'chapter':n,'route':route})[1]['companions']
                self.assertEqual(result['ending'],route);self.assertEqual(result['completed'],7)
            # Tie rule uses the most recently selected chapter's route.
            for n,route in enumerate(['care','explore','care','explore','create','care','explore'],1):
                self.request(a,'/api/companions/choice',{'chapter':n,'route':route})
            self.assertEqual(self.request(a,'/api/companions')[1]['ending'],'explore')
            self.assertEqual(self.request(a,'/api/companions/choice',{'chapter':True,'route':'care'})[0],400)
            self.assertEqual(self.request(a,'/api/companions/choice',{'chapter':8,'route':'care'})[0],400)
            settings={'companion':'cat','motion':False,'dock':False}
            self.assertEqual(self.request(a,'/api/companions/settings',settings)[0],200)
            self.assertEqual(self.request(a,'/api/companions')[1]['settings'],settings)
            self.assertEqual(self.request(a,'/api/companions/settings',{**settings,'motion':'false'})[0],400)
            self.assertEqual(self.request(b,'/api/companions')[1]['completed'],0)
            self.assertEqual(self.request(b,'/api/companions')[1]['practised_units'],[])
            self.assertEqual(self.request(a,'/api/me')[1]['students'][0]['activity_progress'],baseline)
            before=self.request(a,'/api/companions')[1]
            with server.connection() as db:
                inserted=db.execute("INSERT INTO activity_runs(student_id,activity_id,unit,answers,completed_at) VALUES(?,'stress',2,'[0,0,0,0]','2026-09-23T00:00:00+00:00')",(uid,)).lastrowid
            self.assertEqual(self.request(a,'/api/companions')[1],before)
            with server.connection() as db:db.execute("UPDATE activity_runs SET answers='[3,3,3,3]' WHERE id=?",(inserted,))
            self.assertEqual(self.request(a,'/api/companions')[1],before)
        finally:
            with server.connection() as db:
                for table in ['companion_choices','companion_practice','companion_settings']:
                    db.execute(f'DELETE FROM {table} WHERE student_id=?',(uid,))
                if inserted:db.execute('DELETE FROM activity_runs WHERE id=?',(inserted,))
        story=json.loads((server.CONTENT_DIR/'companions.json').read_text(encoding='utf-8'))
        self.assertEqual([c['id'] for c in story['chapters']],list(range(1,8)))
        self.assertEqual({e['route'] for e in story['endings']},{'care','explore','create'})
        for chapter in story['chapters']:
            self.assertEqual({o['route'] for o in chapter['options']},{'care','explore','create'})
            for item in [chapter['title'],chapter['body']]+[o[k] for o in chapter['options'] for k in ['text','response']]:
                self.assertTrue(item['zh']);self.assertTrue(item['en'])

    def test_private_checkins_and_validation(self):
        student, parent, other = self.client(), self.client(), self.client()
        self.login(student, 'QTS-2401', 'student')
        self.login(parent, 'PARENT-2401', 'parent')
        self.login(other, 'PARENT-2402', 'parent')
        payload = {'activity_id': 'stress', 'answers': [0, 1, -1, 3]}
        self.assertEqual(self.request(student, '/api/checkins', payload)[0], 200)
        self.assertEqual(self.request(student, '/api/checkins', {'activity_id': 'stress', 'answers': [-1]*4})[0], 400)
        self.assertEqual(self.request(student, '/api/checkins', {'activity_id': 'stress', 'answers': [9]*4})[0], 400)
        self.assertEqual(self.request(parent, '/api/checkins', payload)[0], 403)
        own = self.request(student, '/api/me')[1]['students'][0]
        self.assertEqual(json.loads(own['activity_runs'][0]['answers']), payload['answers'])
        linked = self.request(parent, '/api/me')[1]['students'][0]
        self.assertNotIn('activity_runs', linked)
        self.assertEqual(linked['activity_progress'], [{'unit': 2, 'completed': 1}])
        self.assertEqual(self.request(other, '/api/me')[1]['students'][0]['activity_progress'], [])
        self.request(student, '/api/checkins', payload)
        self.assertEqual(self.request(parent, '/api/me')[1]['students'][0]['activity_progress'][0]['completed'], 1)
        self.assertEqual(self.request(student, '/api/checkins', {'activity_id': 'preferences', 'answers': [2]*8})[0], 200)

    def test_social_opt_in_mutual_choice_and_privacy(self):
        a,b,parent,guest=self.client(),self.client(),self.client(),self.client()
        self.login(a,'QTS-2401','student');self.login(b,'QTS-2402','student');self.login(parent,'PARENT-2401','parent')
        self.assertEqual(self.request(guest,'/api/community')[0],401)
        self.assertEqual(self.request(parent,'/api/community')[0],403)
        self.assertEqual(self.request(parent,'/api/community/profile',{})[0],403)
        first=self.request(a,'/api/community')[1]
        self.assertFalse(first['profile']['enabled']);self.assertEqual(first['matches'],[])
        profile={'enabled':True,'interests':['art','science'],'learning':'trying'}
        self.assertEqual(self.request(a,'/api/community/profile',{**profile,'interests':['stress']})[0],400)
        self.assertEqual(self.request(a,'/api/community/profile',profile)[0],200)
        self.assertEqual(self.request(a,'/api/community')[1]['matches'],[])
        self.request(b,'/api/community/profile',profile)
        match=self.request(a,'/api/community')[1]['matches'][0]
        self.assertEqual(set(match),{'id','alias','common','learning','status'})
        self.assertNotIn('answers',json.dumps(match));self.assertNotIn('Mia',json.dumps(match))
        aid=self.request(a,'/api/me')[1]['user']['id'];bid=match['id']
        self.assertEqual(self.request(a,'/api/community/request',{'target':bid,'action':'invite'})[0],200)
        self.assertEqual(self.request(a,'/api/community/request',{'target':bid,'action':'accept'})[0],409)
        self.assertEqual(self.request(b,'/api/community')[1]['matches'][0]['status'],'incoming')
        self.assertEqual(self.request(b,'/api/community/request',{'target':aid,'action':'accept'})[0],200)
        self.assertEqual(self.request(a,'/api/community')[1]['matches'][0]['status'],'accepted')
        self.request(b,'/api/community/request',{'target':aid,'action':'block'})
        self.assertEqual(self.request(a,'/api/community')[1]['matches'],[])
        self.assertEqual(self.request(a,'/api/community/request',{'target':bid,'action':'invite'})[0],403)
        self.request(b,'/api/community/request',{'target':aid,'action':'unblock'})
        self.request(a,'/api/community/profile',{**profile,'enabled':False})
        self.assertEqual(self.request(b,'/api/community')[1]['matches'],[])
        # Same preferences in a different classroom must not enable discovery.
        self.request(a,'/api/community/profile',profile)
        with server.connection() as db:db.execute("UPDATE users SET classroom='2B' WHERE id=?",(bid,))
        self.assertEqual(self.request(a,'/api/community')[1]['matches'],[])
        with server.connection() as db:
            db.execute("UPDATE users SET classroom='1A' WHERE id=?",(bid,))
            db.execute('DELETE FROM buddy_requests');db.execute('DELETE FROM buddy_profiles')

    def test_stress_sharing_is_explicit_and_withdrawable(self):
        student=self.client();self.login(student,'QTS-2401','student')
        payload={'activity_id':'stress','answers':[1,0,0,0]}
        self.request(student,'/api/checkins',payload)
        self.assertFalse(self.request(student,'/api/community')[1]['has_shares'])
        self.request(student,'/api/checkins',{**payload,'share_aggregate':True})
        self.assertTrue(self.request(student,'/api/community')[1]['has_shares'])
        stats=self.request(student,'/api/community')[1]['stats']
        self.assertFalse(stats['available']);self.assertNotIn('percent',stats)
        before=len(self.request(student,'/api/me')[1]['students'][0]['activity_runs'])
        self.request(student,'/api/community/withdraw',{})
        self.assertFalse(self.request(student,'/api/community')[1]['has_shares'])
        self.assertEqual(len(self.request(student,'/api/me')[1]['students'][0]['activity_runs']),before)

    def test_z_aggregate_threshold_deduplication_and_closed_month(self):
        from datetime import datetime,timezone
        now=datetime(2026,9,23,tzinfo=timezone.utc)
        with server.connection() as db:
            # Synthetic respondents exist only in this isolated test database.
            ids=[]
            for i in range(20):
                uid=db.execute("INSERT INTO users(username,password_hash,salt,role,name,classroom) VALUES(?, 'test-only','00','student','Test','TEST')",(f'TEST-{i}',)).lastrowid
                ids.append(uid)
                rid=db.execute("INSERT INTO activity_runs(student_id,activity_id,unit,answers,completed_at) VALUES(?,'stress',2,?,'2026-08-10T00:00:00+00:00')",(uid,json.dumps([1 if i<12 else 0,0,0,0]))).lastrowid
                db.execute('INSERT INTO stress_shares VALUES(?)',(rid,))
                if i==18:self.assertFalse(server.community_stats(db,now)['available'])
            self.assertEqual(server.community_stats(db,now),{'month':'2026-08','available':True,'percent':60})
            # A repeat counts once, and the current month does not affect August.
            rid=db.execute("INSERT INTO activity_runs(student_id,activity_id,unit,answers,completed_at) VALUES(?,'stress',2,'[1,0,0,0]','2026-09-01T00:00:00+00:00')",(ids[-1],)).lastrowid
            db.execute('INSERT INTO stress_shares VALUES(?)',(rid,))
            self.assertEqual(server.community_stats(db,now)['percent'],60)
            # Newer private answer means older shared answer is no longer counted.
            db.execute("INSERT INTO activity_runs(student_id,activity_id,unit,answers,completed_at) VALUES(?,'stress',2,'[1,0,0,0]','2026-08-20T00:00:00+00:00')",(ids[0],))
            self.assertFalse(server.community_stats(db,now)['available'])
            db.execute("DELETE FROM activity_runs WHERE student_id=? AND completed_at='2026-08-20T00:00:00+00:00'",(ids[0],))
            # One response group below 5 suppresses even a cohort of 20.
            db.execute("UPDATE activity_runs SET answers='[1,0,0,0]' WHERE student_id IN (?,?,?,?)",tuple(ids[12:16]))
            self.assertFalse(server.community_stats(db,now)['available'])
            db.execute("DELETE FROM stress_shares WHERE run_id IN (SELECT id FROM activity_runs WHERE student_id IN (SELECT id FROM users WHERE classroom='TEST'))")
            db.execute("DELETE FROM activity_runs WHERE student_id IN (SELECT id FROM users WHERE classroom='TEST')")
            db.execute("DELETE FROM users WHERE classroom='TEST'")

if __name__ == '__main__':
    unittest.main()
