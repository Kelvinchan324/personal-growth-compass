/* Pure helpers shared by the browser and local tests. Search never reads private notes. */
(function(root){
  const normalise=value=>String(value??'').normalize('NFKC').toLocaleLowerCase().trim();
  function matches(lesson,query,status,completed){
    const done=completed instanceof Set?completed:new Set(completed||[]);
    if(status==='todo'&&done.has(lesson.day))return false;
    if(status==='done'&&!done.has(lesson.day))return false;
    const q=normalise(query);
    if(!q)return true;
    if(/^\d+$/.test(q))return lesson.day===Number(q);
    const text=normalise([lesson.title?.zh,lesson.title?.en,lesson.story?.zh,lesson.story?.en,lesson.concept?.zh,lesson.concept?.en].join(' '));
    return q.split(/\s+/).every(word=>text.includes(word));
  }
  function nextInUnit(catalog,day,completed){
    const current=catalog.find(l=>l.day===day);
    if(!current)return null;
    const done=new Set(completed||[]);
    const available=catalog.filter(l=>l.unit===current.unit&&l.day!==day&&!done.has(l.day)).sort((a,b)=>a.day-b.day);
    return available.find(l=>l.day>day)||available[0]||null;
  }
  // Count real, correctly assigned days, not raw rows or the highest day number.
  function coverage(catalog,unit=0){
    if(!Number.isInteger(unit)||unit<0||unit>7)throw new RangeError('Invalid stage');
    const start=unit?(unit-1)*40+1:1,end=unit?unit*40:280;
    const days=new Set(catalog.filter(l=>Number.isInteger(l.day)&&l.day>=start&&l.day<=end&&l.unit===Math.floor((l.day-1)/40)+1).map(l=>l.day));
    const total=end-start+1;
    return {available:days.size,total,complete:days.size===total};
  }
  // Session memory only. Changing owners clears every draft; nothing is persisted here.
  function createDraftBook(){
    let owner=null;
    const records=new Map();
    function retainOwner(id){if(owner!==id){records.clear();owner=id;}}
    return {
      retainOwner,
      clear(){records.clear();owner=null;},
      select(id,day,create){
        retainOwner(id);
        let draft=records.get(day);
        if(!draft||draft.saved){draft=create();records.set(day,draft);}
        records.delete(day);records.set(day,draft);
        return draft;
      },
      pending(id){
        retainOwner(id);
        return [...records.values()].reverse().filter(d=>!d.saved&&(d.step>0||d.games.some(g=>g!==null)||d.discovery!==null));
      }
    };
  }
  const helpers={normalise,matches,nextInUnit,coverage,createDraftBook};
  if(typeof module!=='undefined'&&module.exports)module.exports=helpers;
  else root.DailyTools=helpers;
})(typeof window==='undefined'?this:window);
