/* SurvEye theme kit: shared, presentation-only helpers for themes that add
   information to a dashboard. Every estimate comes from the engine's own
   public functions (window.SurvEyeDashboard), so weights, missing codes,
   special responses, filters and currency behave exactly as on the cards.
   A theme is a coat of paint: if this file cannot run in a browser, the reason
   is kept for the theme, which then leaves the page as the engine made it. */
(function(kit){try{kit();}catch(problem){window.SurvEyeKit=null;window.SurvEyeProblem=problem;}})(function(){
  "use strict";
  var D=window.SurvEyeDashboard;
  if(!D||typeof META==="undefined"||typeof CONFIG==="undefined")return;
  var MIN_N=10,GAP_N=30,MAX_GROUPS=6;
  var rtl=CONFIG.direction==="rtl";
  var listeners=[],pending=null,started=false;

  function owns(o,k){return !!o&&Object.prototype.hasOwnProperty.call(o,k);}
  /* An empty table for keys that come from the data. A plain {} already "has"
     words such as "constructor", which is also Spanish for builder. */
  function table(){return Object.create(null);}
  function all(sel,root){return Array.prototype.slice.call((root||document).querySelectorAll(sel));}
  function cssVar(name,fallback){return getComputedStyle(document.body).getPropertyValue(name).trim()||fallback||"";}
  function isDark(){return document.body.getAttribute("data-theme")==="dark";}

  /* el("div",{class:"x",title:"y",onclick:fn},"text",childNode,...). Text is
     always inserted as text, never as HTML. */
  function el(tag,attrs){
    var node=document.createElement(tag),i,key;
    for(key in attrs||{})if(owns(attrs,key)){
      var value=attrs[key];
      if(value===null||value===undefined||value===false)continue;
      if(typeof value==="function")node.addEventListener(key.replace(/^on/,""),value);
      else if(key==="style"&&typeof value==="object")Object.keys(value).forEach(function(name){
        if(name.indexOf("--")===0)node.style.setProperty(name,value[name]);else node.style[name]=value[name];});
      else node.setAttribute(key==="className"?"class":key,value===true?"":value);
    }
    for(i=2;i<arguments.length;i++)add(node,arguments[i]);
    return node;
  }
  function add(node,child){
    if(child===null||child===undefined||child===false)return;
    if(Array.isArray(child)){child.forEach(function(item){add(node,item);});return;}
    node.appendChild(typeof child==="object"?child:document.createTextNode(""+child));
  }
  function svg(tag,attrs){
    var node=document.createElementNS("http://www.w3.org/2000/svg",tag),i,key;
    for(key in attrs||{})if(owns(attrs,key)&&attrs[key]!==null&&attrs[key]!==undefined)node.setAttribute(key,attrs[key]);
    for(i=2;i<arguments.length;i++)add(node,arguments[i]);
    return node;
  }

  /* say("gap","{a} vs {b}",{a:1,b:2}) returns the text in the dashboard's
     language when words({arabic:{gap:"..."},urdu:{...}}) supplied one, English otherwise. */
  var dictionary={};
  function words(map){for(var lang in map)if(owns(map,lang)){dictionary[lang]=dictionary[lang]||{};for(var k in map[lang])if(owns(map[lang],k))dictionary[lang][k]=map[lang][k];}}
  function say(key,english,values){
    var own=dictionary[CONFIG.uiLanguage||"english"]||{},text=owns(own,key)?own[key]:english;
    for(var name in values||{})if(owns(values,name))text=text.split("{"+name+"}").join(""+values[name]);
    return text;
  }

  /* ---- structure ---- */
  var sectionList=null;
  function sections(){
    if(sectionList)return sectionList;
    sectionList=all("details.story").map(function(node,index){
      var record={id:node.id,el:node,number:index+1,
        title:(node.querySelector(".sec-title")||node).textContent.trim(),panels:[]};
      record.panels=all(".panel",node).map(function(panel){
        var canvas=panel.querySelector("canvas.chart"),title=panel.querySelector(".panel-title");
        return{el:panel,canvas:canvas,id:D.panelKey(canvas),variable:canvas.getAttribute("data-variable"),
          kind:canvas.getAttribute("data-kind"),label:title?(title.getAttribute("title")||title.textContent).trim():"",
          title:title?title.textContent.trim():"",section:record};
      });
      return record;
    });
    return sectionList;
  }
  function panels(kind){
    var out=[];sections().forEach(function(s){s.panels.forEach(function(p){if(!kind||p.kind===kind)out.push(p);});});return out;
  }
  /* Every indicator once: the cards, plus the questions that appear only inside
     a grouped or multi-question card ("grouped":true, opening that card). Use
     this, not panels(), for counts, and rankings. */
  var indicatorList=null;
  function indicators(){
    if(indicatorList)return indicatorList;
    var own=table();indicatorList=[];panels().forEach(function(p){if(p.kind!=="family"&&p.kind!=="comparison")own[p.variable]=1;});
    panels().forEach(function(p){
      if(p.kind!=="family"&&p.kind!=="comparison"){indicatorList.push(p);return;}
      var record=(CONFIG.families||{})[p.id]||(CONFIG.comparisons||{})[p.id]||{},names=record.labels||{};
      (p.canvas.getAttribute("data-members")||"").split(/\s+/).forEach(function(v){
        if(!v||own[v]||!owns(META,v))return;own[v]=1;
        var label=owns(names,v)?names[v]:labelOf(v);if(p.kind==="family"&&p.title)label=p.title+" \u00b7 "+label;
        indicatorList.push({id:"item-"+v,variable:v,kind:META[v].kind,label:label,title:label,panel:p,section:p.section,el:p.el,canvas:p.canvas,grouped:true});});
    });
    return indicatorList;
  }
  /* Yes/no questions shown only as a highlight number have no section. */
  function looseHighlights(){
    var known=table();indicators().forEach(function(i){known[i.variable]=1;});
    return all(".highlight[data-variable]").map(function(node){var v=node.getAttribute("data-variable");
      return owns(known,v)||!owns(META,v)||META[v].kind!=="yesno"?null:{id:"item-"+v,variable:v,kind:"yesno",label:labelOf(v),title:labelOf(v),section:null,el:node,canvas:null,grouped:true};}).filter(Boolean);
  }
  function filterVariables(){
    var seen={},out=[];all(".chip[data-filter]").forEach(function(chip){
      var name=chip.getAttribute("data-filter");if(!owns(seen,name)){seen[name]=1;out.push(name);}});return out;
  }
  function labelOf(variable){var meta=owns(META,variable)?META[variable]:null;return meta&&meta.label?meta.label:variable;}
  /* Variables a reader may group by. Only categorical filter variables, plus
     the profile-table grouping variable, are eligible, and only with two groups
     or more in the file: one group has nothing to be compared with. */
  function groupVariables(){return once("by",function(){
    var out=filterVariables().filter(function(name){var m=META[name]||{};return !m.multi&&m.kind!=="hist"&&m.kind!=="completion"&&m.filterMode!=="completion";});
    var by=CONFIG.table&&CONFIG.table.by;if(by&&owns(META,by)&&!META[by].multi&&out.indexOf(by)<0)out.unshift(by);
    return out.filter(function(name){return D.profileLevels(name,DATA).length>1;});});
  }
  /* The groups a page starts with: those of the table if they are few enough to be
     shown whole, otherwise the first filter that is, otherwise the table's. */
  function defaultGroup(){
    var list=groupVariables(),by=CONFIG.table&&CONFIG.table.by,first=by&&list.indexOf(by)>=0?[by].concat(list):list;
    return first.filter(function(name){return D.profileLevels(name,DATA).length<=MAX_GROUPS;})[0]||first[0]||null;}

  /* ---- counting over many interviews ----
     A theme asks for hundreds of shares after every click, so nothing here goes
     through the interviews more often than it must. The rules stay the engine's
     own: for every DIFFERENT answer to a question it is asked once whether the
     answer counts and as what. After that only plain lists of numbers are added
     up, interview by interview in the engine's order, so that every sum equals
     the engine's to the last digit (a test compares the two). */
  var N=DATA.length,columns={},places=typeof WeakMap==="function"?new WeakMap():null;
  /* what is on the page now: filters, weights and currency */
  function state(){return JSON.stringify(D.getFilters())+"|"+D.weightsActive()+"|"+D.usdActive();}
  /* keep(key,make): make() runs once for each key as long as the page stays as it is */
  var kept={},keptFor=null;
  function keep(key,make){var now=state();if(now!==keptFor){kept={};keptFor=now;}return owns(kept,key)?kept[key]:kept[key]=make();}
  function once(key,make){return owns(columns,key)?columns[key]:columns[key]=make();}   /* the same, for good */
  function rowsNow(){return keep("rows",D.rows);}
  function rowsBut(variable){return keep("but:"+variable,function(){return owns(D.getFilters(),variable)?D.filteredRows(variable):rowsNow();});}
  /* one number for each interview; ask(row) is called once for every different answer */
  function column(variable,ask){
    var out=new Int32Array(N),single=new Map(),lists=new Map();
    for(var i=0;i<N;i++){
      var value=DATA[i][variable],list=Array.isArray(value),known=list?lists:single,key=list?value.length+"|"+value.join("\u0001"):value,got=known.get(key);
      if(got===undefined){got=ask(DATA[i]);known.set(key,got);}out[i]=got;}
    return out;
  }
  /* a question with one answer: code[i] is the place of the answer in keys, -1 where there is no valid one */
  function answers(variable){return once("a:"+variable,function(){
    var keys=[],at=table();return{code:column(variable,function(row){var cat=D.categorical(variable,[row],false),key=cat.keys[0];if(!cat.n)return -1;if(!owns(at,key)){at[key]=keys.length;keys.push(key);}return at[key];}),keys:keys};});}
  /* 1 where the interview has a valid answer to the question of this card */
  function valid(panel){
    var variable=panel.variable,type=typeOf(panel);
    return once("v:"+type+":"+variable,function(){return column(variable,function(row){return engineN(type,variable,[row])>0?1:0;});});
  }
  function typeOf(panel){var kind=panel.kind;return kind==="hist"||kind==="discrete"?"number":kind==="date"?"date":kind==="completion"?"text":kind==="multibar"||(META[panel.variable]||{}).multi===true?"several":"one";}
  function engineN(type,variable,rows){if(type==="date")rows=rows.filter(function(row){return isDate(row[variable]);});return type==="number"?D.numericValues(variable,rows).length:type==="text"||type==="date"?D.completionCounts(variable,rows).answered:D.categorical(variable,rows,type==="several").n;}
  /* An entry the engine's date chart can read, so that both count the same dates
     (the same patterns as monthKey in dashboard.js; a plain number is a Stata date). */
  function isDate(value){
    var text=(""+value).trim(),m=text.match(/^\d{4}(?:m(\d{1,2})|q[1-4]|h[12]|w\d{1,2})$/i);if(m)return m[1]===undefined||isMonth(m[1]);
    if((m=text.match(/\d{4}[-\/.](\d{1,2})/)))return isMonth(m[1]);
    if((m=text.match(/\b\d{1,2}[\s-]*([A-Za-z]{3})[A-Za-z]*[\s-]*\d{4}\b/)))return /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/i.test(m[1]);
    if((m=text.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.]\d{4}\b/)))return isMonth(+m[1]>12?m[2]:m[1]);
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text);
  }
  function isMonth(month){return+month>=1&&+month<=12;}
  function weights(){return once("w:"+D.weightsActive(),function(){var out=new Float64Array(N),any=Object.keys(META)[0]||"";for(var i=0;i<N;i++)out[i]=D.completionCounts(any,[DATA[i]]).totalWeight;return out;});}
  /* the places of some interviews in DATA. The engine hands them out in the order of DATA. */
  function where(rows){
    var got=places&&places.get(rows);if(got)return got;var out=new Int32Array(rows.length),j=0,i;
    for(i=0;i<rows.length;i++){while(j<N&&DATA[j]!==rows[i])j++;if(j===N)break;out[i]=j++;}
    if(i<rows.length){var all=new Map();DATA.forEach(function(row,k){all.set(row,k);});for(i=0;i<rows.length;i++)out[i]=all.has(rows[i])?all.get(rows[i]):-1;}
    if(places)places.set(rows,out);return out;
  }
  function count(flags,rows){var at=where(rows),n=0;for(var i=0;i<at.length;i++)n+=flags[at[i]];return n;}
  /* the engine's categorical() for a question with one answer, without its list of
     respondents. eff is the engine's effective number of answers: as many equal
     weights would give the same precision (sum of weights squared, over the sum of
     squared weights). */
  function tally(variable,rows){
    var a=answers(variable),code=a.code,w=weights(),at=where(rows),sums=new Float64Array(a.keys.length),raw=new Int32Array(a.keys.length),n=0,total=0,squares=0;
    for(var i=0;i<at.length;i++){var c=code[at[i]];if(c<0)continue;n++;total+=w[at[i]];squares+=w[at[i]]*w[at[i]];sums[c]+=w[at[i]];raw[c]++;}
    var out={n:n,total:total,eff:!D.weightsActive()?n:(CONFIG.weightType||"").toLowerCase()==="fweight"?total:squares>0?total*total/squares:0,counts:table(),raw:table()};a.keys.forEach(function(key,k){if(raw[k]){out.counts[key]=sums[k];out.raw[key]=raw[k];}});return out;
  }

  /* ---- estimates (all delegated to the engine) ---- */
  /* Affirmative share of a yes/no item: same rule as the highlight cards. */
  function yesShare(variable,rows){
    var meta=META[variable]||{},yes=meta.affirmative||[];
    if(!yes.length)return null;
    var cat=tally(variable,rows),sum=0,raw=0;
    yes.forEach(function(key){sum+=cat.counts[key]||0;raw+=cat.raw[key]||0;});
    return{value:cat.n&&cat.total>0?100*sum/cat.total:null,n:cat.n,eff:cat.eff,raw:raw,label:yes.map(function(key){return D.labelFor(variable,key);}).join(" / ")};
  }
  /* Raw count of valid answers, i.e. the "valid n" printed on the card. */
  function validN(panel,rows){return panel.kind==="family"||panel.kind==="comparison"?null:rows.length===1?engineN(typeOf(panel),panel.variable,rows):count(valid(panel),rows);}
  /* Was the question answered by at least nine in ten of ALL interviews? The
     lists that put questions side by side use only these, so that a follow-up
     asked of few firms does not stand next to a question asked of everybody.
     It is a plain count over the whole file; it does not change with a filter. */
  var widely={};
  function answeredByMost(item){
    if(owns(widely,item.variable))return widely[item.variable];
    var flags=valid(item),n=0;for(var i=0;i<N;i++)n+=flags[i];return widely[item.variable]=N>0&&n>=.9*N;
  }
  /* Groups of `by` within the other active filters (its own filter is ignored,
     as in the profile table). At most `limit` groups, largest first, returned
     in questionnaire order; `hidden` says how many were left out. */
  function groups(by,limit){
    if(!by)return{by:by,list:[],hidden:0,rows:[]};
    return keep("g:"+by+":"+(limit||MAX_GROUPS),function(){
      var rows=rowsBut(by),order=groupOrder(by),levels=D.profileLevels(by,rows).sort(function(a,b){return order.indexOf(a)-order.indexOf(b);}),list=levels.map(function(level){return{key:level,label:D.labelFor(by,level),rows:matching(by,rows,level)};});
      list.forEach(function(g,i){g.n=g.rows.length;g.index=i;});
      var largest=list.slice().sort(function(a,b){return b.n-a.n;}).slice(0,limit||MAX_GROUPS);
      var shown=list.filter(function(g){return largest.indexOf(g)>=0;});
      var active=(D.getFilters()[by]||[]).map(String);shown.forEach(function(g){g.selected=active.indexOf(g.key)>=0;});
      return{by:by,label:labelOf(by),list:shown,hidden:list.length-shown.length,rows:rows};});
  }
  /* the interviews of one group; again the engine decides, once for every different answer */
  function matching(by,rows,level){
    var flags=once("m:"+by+":"+level,function(){return column(by,function(row){return D.filterMatches(by,row[by],[level])?1:0;});}),at=where(rows),out=[],found=[];
    for(var i=0;i<at.length;i++)if(flags[at[i]]){out.push(rows[i]);found.push(at[i]);}
    if(places)places.set(out,Int32Array.from(found));return out;
  }
  /* One indicator across groups. type is "share" (percent answering yes, or
     percent choosing the answer that is most common in the interviews shown,
     which is the one printed large) or "median". Groups with fewer
     than MIN_N valid answers are flagged small and never enter lo/hi/gap. */
  function compare(panel,by){
    if(!by||panel.variable===by)return null;return keep("c:"+panel.id+":"+by,function(){return compareNow(panel,by);});
  }
  function compareNow(panel,by){
    var set=groups(by),variable=panel.variable,type,label,of,format;
    if(panel.kind==="yesno"&&((META[variable]||{}).affirmative||[]).length){
      type="share";of=function(rows){var s=yesShare(variable,rows);label=s.label;return{value:s.value,n:s.n,eff:s.eff};};format=D.pct;
    }else if(panel.kind==="bar"||panel.kind==="donut"||panel.kind==="yesno"){
      var overall=D.categorical(variable,rowsNow(),false),top=overall.keys.slice().sort(function(a,b){return overall.counts[b]-overall.counts[a];})[0];
      if(top===undefined)return null;
      type="share";label=D.labelFor(variable,top);format=D.pct;
      of=function(rows){var cat=tally(variable,rows);return{value:cat.n&&cat.total>0?100*(cat.counts[top]||0)/cat.total:null,n:cat.n};};
    }else if(panel.kind==="hist"||panel.kind==="discrete"){
      type="median";label=D.weightsActive()?D.tr("weightedMedian","weighted median"):D.tr("median","median");
      format=function(value){return D.metricFmt(variable,value,Math.abs(value)<10?1:0);};
      of=function(rows){return{value:median(variable,rows),n:validN(panel,rows)};};
    }else return null;
    var total=of(set.rows),list=set.list.map(function(g){var r=of(g.rows);return{key:g.key,label:g.label,index:g.index,selected:g.selected,value:r.value,n:r.n,eff:r.eff,small:r.n<MIN_N};});
    var usable=list.filter(function(g){return !g.small&&g.value!==null&&isFinite(g.value);}),lo=null,hi=null;
    usable.forEach(function(g){if(!lo||g.value<lo.value)lo=g;if(!hi||g.value>hi.value)hi=g;});
    return{panel:panel,by:by,byLabel:set.label,type:type,label:label,format:format,overall:total.value,overallN:total.n,
      groups:list,hidden:set.hidden,lo:lo,hi:hi,gap:usable.length>1?hi.value-lo.value:null};
  }
  /* The engine's (weighted) median of the profile table; without its other statistics it costs a quarter. */
  function median(variable,rows){return D.profileMetric(variable,"median",rows).value;}
  /* Largest observed yes/no gaps between groups, in percentage points, over the
     yes/no questions answered by most (see above), including those inside grouped
     cards. A group needs GAP_N answers, and with weights GAP_N effective answers:
     the widest of many gaps between small groups is nearly always chance.
     Descriptive only: no significance test. */
  function gaps(by,limit){
    var out=[];indicators().concat(looseHighlights()).forEach(function(p){
      if(p.kind!=="yesno"||!answeredByMost(p))return;var c=compare(p,by);if(!c||c.type!=="share")return;
      var usable=c.groups.filter(function(g){return g.n>=GAP_N&&g.eff>=GAP_N-1e-9&&g.value!==null&&isFinite(g.value);}).sort(function(a,b){return a.value-b.value;});if(usable.length<2)return;
      var lo=usable[0],hi=usable[usable.length-1];out.push({panel:p,by:by,byLabel:c.byLabel,overall:c.overall,lo:lo,hi:hi,gap:hi.value-lo.value,hidden:c.hidden,shown:c.groups.length});});
    out.sort(function(a,b){return b.gap-a.gap;});return limit?out.slice(0,limit):out;
  }
  /* ---- a distribution with a long tail ----
     Sales, wages and employees have a few very large firms. On an axis that
     reaches the largest one, everybody else falls into the first bar. When the
     whole range is more than 3 times the range up to the 95th percentile, the
     axis stops at a round number just above that percentile, and everything
     from there on is counted in one last bar. No interview is left out, and
     averages, medians and the Stats view go on using every value.
     points are the engine's own {value,w}; whole is true for whole numbers.
     If the 95th percentile equals the smallest value, the 99th takes its place. */
  function longTail(points,whole){
    var list=points.filter(function(p){return isFinite(p.value);}).sort(function(a,b){return a.value-b.value;}),total=list.reduce(function(sum,p){return sum+p.w;},0);
    if(list.length<20||!(total>0))return null;
    function at(share){var sum=0;for(var i=0;i<list.length;i++){sum+=list[i].w;if(sum>=share*total)return list[i].value;}return list[list.length-1].value;}
    var low=list[0].value,high=list[list.length-1].value,upper=at(.95);if(!(upper>low))upper=at(.99);
    if(!(upper>low)||high-low<=3*(upper-low))return null;
    /* every edge is a whole number of steps. 6*0.2 is 1.2000000000000002 in the computer; edge() makes it 1.2, or an answer of 1.2 would miss its bar */
    var step=niceStep((upper-low)/9,whole),first=Math.floor(low/step+1e-9),count=Math.floor(upper/step+1e-9)-first+1,from=edge(0),to=edge(count);
    function edge(i){return+((first+i)*step).toPrecision(15);}
    if(high<to)return null;
    var bins=[],tail={lower:to,upper:high,y:0,raw:0,tail:true};
    for(var i=0;i<count;i++)bins.push({x:from+(i+.5)*step,lower:edge(i),upper:edge(i+1),y:0,raw:0});
    list.forEach(function(p){var bin=p.value>=to?tail:bins[Math.max(0,Math.min(count-1,Math.floor(p.value/step+1e-9)-first))];bin.y+=p.w;bin.raw++;});
    /* one bar for each whole number stands over its number, not beside it */
    var shift=whole&&step===1?-.5:0;bins.forEach(function(bin){bin.x+=shift;});
    tail.x=to+step+shift;return{from:from+shift,to:to+shift,step:step,bins:bins,tail:tail,share:100*tail.y/total};
  }
  /* 1, 2, 2.5 or 5 times a power of ten, not below raw */
  function niceStep(raw,whole){
    if(!(raw>0)||!isFinite(raw))return 1;var power=Math.pow(10,Math.floor(Math.log(raw)/Math.LN10+1e-9)),step=(whole&&power<10?[1,2,5,10]:[1,2,2.5,5,10]).filter(function(c){return c*power>=raw*(1-1e-9);})[0]*power;
    return whole?Math.max(1,Math.round(step)):step;
  }
  /* Composition of the interviews shown by one filter variable (raw counts). */
  function composition(variable){
    var rows=rowsNow(),levels=D.profileLevels(variable,rowsBut(variable));
    return levels.map(function(level,i){var n=matching(variable,rows,level).length;
      return{key:level,label:D.labelFor(variable,level),index:i,n:n,share:rows.length?100*n/rows.length:0};});
  }
  function toggleFilter(variable,key){
    var chip=all(".chip[data-filter]").filter(function(node){return node.getAttribute("data-filter")===variable&&node.getAttribute("data-value")===""+key;})[0];
    if(chip)chip.click();return !!chip;
  }

  /* ---- when something fails ----
     warn() reports the first problem only. safe(fn) is fn that reports instead of
     breaking the page. stop() takes the theme out of everything that follows. */
  var warned=false,stopped=false;
  function warn(problem){if(warned)return;warned=true;console.warn("SurvEye: a part of the theme did not work in this browser. The numbers and the cards are not affected.",problem);}
  function safe(fn){return function(){if(stopped)return undefined;try{return fn.apply(this,arguments);}catch(problem){warn(problem);return undefined;}};}
  function stop(){stopped=true;listeners.length=0;["surveyeThemeSkin","surveyeThemeGroups"].forEach(function(id){try{Chart.unregister({id:id});}catch(ignore){}});}

  /* ---- updates ---- */
  function notify(reason){
    if(pending||stopped)return;
    pending=requestAnimationFrame(function(){pending=null;listeners.forEach(function(fn){safe(fn)(reason);});});
  }
  /* fn runs once the dashboard is ready and again after every change of
     filters, weights, currency or light/dark mode. */
  function onUpdate(fn){listeners.push(fn);if(started)notify("ready");}
  function start(){
    if(started)return;started=true;
    var counter=document.querySelector("[data-matched]");
    if(counter)new MutationObserver(function(){notify("data");}).observe(counter,{childList:true,characterData:true,subtree:true});
    new MutationObserver(function(){notify("mode");}).observe(document.body,{attributes:true,attributeFilter:["data-theme"]});
    guideScrolling();notify("ready");
  }
  /* Runs fn in small slices so hundreds of cards never block the page. */
  function slices(items,fn,done){
    var token={cancelled:false},i=0;
    (function step(){if(token.cancelled)return;var end=Date.now()+12;while(i<items.length&&Date.now()<end)fn(items[i++]);
      if(i<items.length)setTimeout(step,0);else if(done)done();})();
    return token;
  }
  /* Cards are drawn as they come into view and change height, so a long jump
     can stop short. settle() corrects the position once the page is at rest,
     unless the reader has moved on, and then makes sure the charts in view are drawn. */
  var ticket=0;
  ["wheel","touchstart","keydown","pointerdown"].forEach(function(name){window.addEventListener(name,function(){ticket++;},{passive:true,capture:true});});
  function offsetTop(node){return(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0)+(parseFloat(getComputedStyle(node).scrollMarginTop)||0);}
  function settle(node,block){
    var mine=++ticket,tries=0,last=null,still=0;
    function off(){var r=node.getBoundingClientRect(),h=window.innerHeight;
      if(block==="center"&&r.height<h*.8)return(r.top+r.height/2)-h/2;return r.top-offsetTop(node);}
    (function check(){setTimeout(function(){
      if(mine!==ticket)return;var y=window.scrollY;still=y===last?still+1:0;last=y;
      if(still<2)return check();
      var end=y+window.innerHeight>=document.documentElement.scrollHeight-2,gap=off();
      if(Math.abs(gap)>(block==="center"?window.innerHeight*.18:4)&&!(end&&gap>0)&&!(y<=0&&gap<0)&&tries++<5){node.scrollIntoView({block:block||"start",behavior:"instant"});still=0;last=null;return check();}
      D.scheduleChartVisibilityRefresh();
    },90);})();
  }
  function calm(){return !!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);}
  /* go(card or indicator) opens its section, scrolls to the card and marks it
     with the class kit-flash. A search that hides the card is taken off first; goSection(section) does the same for a heading. */
  function go(panel){
    var section=panel.section?panel.section.el:panel.el.closest("details"),target=panel.el,find=document.getElementById("indicator-search");
    if(find&&target.classList.contains("hidden")){find.value="";find.dispatchEvent(new Event("input",{bubbles:true}));}
    if(section)section.open=true;
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      target.scrollIntoView({block:"center",behavior:calm()?"auto":"smooth"});settle(target,"center");
      target.classList.add("kit-flash");setTimeout(function(){target.classList.remove("kit-flash");},1800);
      target.setAttribute("tabindex","-1");target.focus({preventScroll:true});});});
  }
  function goSection(section){section.el.open=true;requestAnimationFrame(function(){section.el.scrollIntoView({block:"start",behavior:calm()?"auto":"smooth"});settle(section.el,"start");});}
  /* Runs once at start: links in the section navigation land exactly, the link
     of the section being read is marked (first and last included), and charts
     that came to rest in view are always drawn. */
  function guideScrolling(){
    var links={},list=all("#section-nav a");list.forEach(function(link){links[(link.getAttribute("href")||"").slice(1)]=link;});
    all('a[href^="#"]').forEach(function(link){link.addEventListener("click",function(){
      var target=document.getElementById(link.getAttribute("href").slice(1));if(target)settle(target,"start");});});
    function mark(){
      var y=window.scrollY,h=window.innerHeight,current="overview",shown=sections().filter(function(s){return s.el.getClientRects().length;});  // a search hides sections
      if(y+h>=document.documentElement.scrollHeight-4&&y>40&&shown.length)current=shown[shown.length-1].id;
      else shown.forEach(function(s){if(s.el.getBoundingClientRect().top<=Math.max(offsetTop(s.el)+8,h*.38))current=s.id;});
      list.forEach(function(link){var on=link===links[current];link.classList.toggle("active",on);if(on)link.setAttribute("aria-current","true");else link.removeAttribute("aria-current");});
    }
    var wait=null;
    window.addEventListener("scroll",function(){clearTimeout(wait);wait=setTimeout(function(){mark();D.scheduleChartVisibilityRefresh();},110);},{passive:true});
    setTimeout(mark,60);
  }

  /* ---- groups keep one colour ----
     The engine colours map groups in the order they occur in the data and a
     grouped chart from a different list. Here a group's colour is its position
     in the questionnaire (blue, gold, green, coral, purple, teal, ...). Values the
     questionnaire does not list, such as years, follow in rising order. With more
     groups than colours the largest groups get the first ones, so that groups
     shown side by side do not share one. */
  var GROUP_TOKENS=["--chart-blue","--chart-gold","--chart-green","--chart-coral","--chart-purple","--chart-teal","--group-7","--group-8","--group-9","--group-10","--group-11","--group-12"];
  var COMPARISON_TOKENS=["--chart-purple","--chart-comparison-neutral","--chart-blue","--chart-green","--chart-gold"];
  function groupOrder(by){return once("o:"+by,function(){
    var meta=owns(META,by)?META[by]:{},order=(meta.order||[]).map(String);Object.keys(meta.labels||{}).forEach(function(k){if(order.indexOf(k)<0)order.push(k);});
    var rest=owns(META,by)?D.profileLevels(by,DATA).filter(function(k){return order.indexOf(k)<0;}):[],numbers=rest.every(function(k){return isFinite(+k);});
    return order.concat(numbers?rest.sort(function(a,b){return a-b;}):rest.sort());});}
  function colourOrder(by){return once("t:"+by,function(){
    var order=groupOrder(by),size=table();if(order.length<=GROUP_TOKENS.length)return order;
    order.forEach(function(k){size[k]=matching(by,DATA,k).length;});return order.slice().sort(function(a,b){return size[b]-size[a];});});}
  function groupIndex(by,key){return groupOrder(by).indexOf(""+key);}
  function groupToken(by,key){var i=colourOrder(by).indexOf(""+key);return GROUP_TOKENS[(i<0?0:i)%GROUP_TOKENS.length];}
  if(CONFIG.map&&CONFIG.map.by&&Array.isArray(CONFIG.map.groups))CONFIG.map.groups=CONFIG.map.groups.map(function(g,i){var at=groupIndex(CONFIG.map.by,g);return{g:g,at:at<0?1e6+i:at};}).sort(function(a,b){return a.at-b.at;}).map(function(x){return x.g;});
  Chart.register({id:"surveyeThemeGroups",beforeInit:function(chart){
    if(chart.canvas.getAttribute("data-kind")!=="comparison")return;
    var record=(CONFIG.comparisons||{})[D.panelKey(chart.canvas)]||{},by=record.by||chart.canvas.getAttribute("data-by"),order=groupOrder(by);
    (chart.config.data.datasets||[]).forEach(function(set,i){
      if((""+set.borderColor).toLowerCase()!==cssVar(COMPARISON_TOKENS[i%5]).toLowerCase())return;  // the reader chose a colour (the fill is the same colour at 90%, the border is the plain one)
      var key=order.filter(function(k){return D.labelFor(by,k)===set.label||((record.groupLabels||{})[k])===set.label;})[0];
      if(key!==undefined)set.backgroundColor=set.borderColor=cssVar(groupToken(by,key));});
  }});

  /* ---- charts ----
     The engine writes 9px chart text. skin({size:12,value:12,weight:700,font:"..."})
     raises axis, legend and value labels together, for every chart. */
  function skin(options){
    var o=options||{},size=o.size||12,value=o.value||size,weight=o.weight||700;
    if(o.font)Chart.defaults.font.family=o.font+(rtl||/arabic|urdu/.test(CONFIG.uiLanguage||"")?',"Noto Sans Arabic","Noto Naskh Arabic",Tahoma,sans-serif':"");
    Chart.defaults.plugins.legend.labels.font={size:size};
    Chart.register({id:"surveyeThemeSkin",
      beforeInit:function(chart){
        var opts=chart.config.options||{},scales=opts.scales||{},plugins=opts.plugins||(opts.plugins={});
        Object.keys(scales).forEach(function(axis){var ticks=scales[axis].ticks;if(!ticks)return;
          var asked=ticks.font&&ticks.font.size?ticks.font.size:9;ticks.font={size:Math.round(size*Math.max(1,asked/10))};
          if(o.tickColor)ticks.color=function(){return cssVar(o.tickColor);};});
        if(plugins.legend&&plugins.legend.labels)plugins.legend.labels.font={size:size};
        /* The engine rounds axis values above a million to whole millions, which can print one label twice. */
        var kind=chart.canvas.getAttribute("data-kind");
        if(kind==="hist"&&scales.x&&scales.x.ticks&&scales.x.type==="linear"&&Math.abs(scales.x.max)>=1e6)scales.x.ticks.callback=function(v){return D.fmt(+v,Math.abs(v)>=1e6?2:0);};
        /* What the height of a histogram bar counts; with weights the engine's own words, because that is not a number of interviews. */
        if((kind==="hist"||kind==="discrete")&&o.countTitle!==false&&scales.y&&opts.indexAxis!=="y")scales.y.title={display:true,
          text:D.weightsActive()?D.tr("weightedFrequency","weighted frequency").replace(/^./,function(c){return c.toUpperCase();}):say("rawCount","Interviews"),font:{size:size},color:function(){return cssVar("--muted");}};
        ["barValueLabels","groupedValueLabels","familyPrimaryValueLabels"].forEach(function(id){
          var cfg=plugins[id];if(!cfg)return;   /* hidden: the reader switched the numbers off; the theme still arranges the chart */
          chart.$kitLabels={id:id,hidden:cfg.display===false,texts:cfg.texts,intervals:cfg.intervals,indexes:cfg.indexes};
          if(id==="familyPrimaryValueLabels")plugins[id]={indexes:null};else cfg.display=false;});
        if(typeof o.chart==="function")safe(o.chart)(chart);
      },
      afterDatasetsDraw:function(chart){
        var spec=chart.$kitLabels;if(!spec||spec.hidden)return;
        var ctx=chart.ctx,ink=cssVar("--ink","#16202e");
        ctx.save();ctx.font=weight+" "+value+"px "+Chart.defaults.font.family;ctx.textBaseline="middle";ctx.direction="ltr";   /* numbers; a printed page turns "47.5%" round otherwise */
        function draw(bar,text,interval){
          if(!bar||!text)return;var w=ctx.measureText(text).width,area=chart.chartArea,
            anchor=interval?chart.scales.x.getPixelForValue(interval.high):bar.x,
            room=rtl?anchor-area.left:area.right-anchor,span=Math.abs(bar.x-bar.base),
            stacked=spec.id==="familyPrimaryValueLabels",inside=stacked?span>w+10:room<w+7&&span>w+11;
          if(stacked&&!inside)return;
          ctx.textAlign=inside?(rtl?"left":"right"):(rtl?"right":"left");ctx.fillStyle=inside?inkOn(ctx,bar.options.backgroundColor):ink;
          ctx.fillText(text,inside?bar.x+(rtl?6:-6):anchor+(rtl?-6:6),bar.y);
        }
        if(spec.id==="barValueLabels"){var data=chart.data.datasets[0].data;
          chart.getDatasetMeta(0).data.forEach(function(bar,i){draw(bar,spec.texts?spec.texts[i]:D.pct(+data[i]||0),spec.intervals&&spec.intervals[i]);});}
        else if(spec.id==="groupedValueLabels")chart.data.datasets.forEach(function(set,s){(chart.getDatasetMeta(s).data||[]).forEach(function(bar,i){
          if(set.data[i]!==null&&set.data[i]!==undefined)draw(bar,D.pct(+set.data[i]));});});
        else (spec.indexes||[]).forEach(function(s,i){if(s===null||s===undefined||s<0)return;var set=chart.data.datasets[s];
          if(set)draw(chart.getDatasetMeta(s).data[i],D.pct(+set.data[i]));});
        ctx.restore();
      }});
  }
  /* dark or white letters on a bar, whichever is easier to read */
  function inkOn(ctx,colour){
    ctx.fillStyle="#808080";ctx.fillStyle=colour;var c=""+ctx.fillStyle,dark="#0d2137";
    function light(v){var part=v.charAt(0)==="#"?[1,3,5].map(function(i){return parseInt(v.substr(i,2),16);}):(v.match(/[\d.]+/g)||[]).map(Number);
      return[.2126,.7152,.0722].reduce(function(sum,share,i){var x=(part[i]||0)/255;return sum+share*(x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4));},0);}
    return (light(c)+.05)/(light(dark)+.05)>=1.05/(light(c)+.05)?dark:"#ffffff";
  }
  /* The engine prints the more common answer as the headline of a yes/no card,
     so neighbouring cards mix "56% Yes" with "51% No". This always leads with
     the affirmative share; the two parts underneath stay as they are. */
  function leadWithYes(){
    panels("yesno").forEach(function(p){
      var meta=META[p.variable]||{},box=p.el.querySelector(".chart-summary");
      if(!box||(meta.affirmative||[]).length!==1)return;
      function fix(){
        var lead=box.querySelector(".summary-lead"),strong=lead&&lead.querySelector("strong"),name=lead&&lead.querySelector("span");
        if(!strong||!name)return;var s=yesShare(p.variable,rowsNow());if(!s||s.value===null)return;
        var text=D.pct(s.value);if(strong.textContent!==text)strong.textContent=text;if(name.textContent!==s.label)name.textContent=s.label;
      }
      new MutationObserver(safe(fix)).observe(box,{childList:true});fix();
    });
  }

  window.SurvEyeKit={D:D,table:table,rtl:rtl,words:words,say:say,MIN_N:MIN_N,GAP_N:GAP_N,MAX_GROUPS:MAX_GROUPS,el:el,svg:svg,all:all,cssVar:cssVar,isDark:isDark,
    sections:sections,panels:panels,indicators:indicators,groupIndex:groupIndex,groupToken:groupToken,settle:settle,goSection:goSection,filterVariables:filterVariables,groupVariables:groupVariables,defaultGroup:defaultGroup,labelOf:labelOf,
    yesShare:yesShare,validN:validN,answeredByMost:answeredByMost,longTail:longTail,niceStep:niceStep,groups:groups,compare:compare,gaps:gaps,
    rows:rowsNow,where:where,median:median,safe:safe,stop:stop,
    composition:composition,toggleFilter:toggleFilter,onUpdate:onUpdate,slices:slices,go:go,skin:skin,leadWithYes:leadWithYes};
  /* The engine initialises on DOMContentLoaded and registered first. */
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
});

/* Shared by the understated themes: the same three small lists and the same
   order of cards in each, so that only the look differs. Uses SurvEyeKit, so
   every number is the engine's own. Each theme's style sheet decides how this
   markup looks. */
window.SurvEyeCalm=function(options){
  "use strict";
  var K=window.SurvEyeKit;if(!K)return null;
  var D=K.D,el=K.el,say=K.say,all=K.all,o=options||{},ROWS=o.rows||5,FEW=K.MIN_N;
  function q(sel,root){return(root||document).querySelector(sel);}
  function count(n){return D.fmt(n,0);}

  /* ---- 1 "At a glance": three short lists ---- */
  var groupNames=K.groupVariables(),by=K.defaultGroup(),yesItems=K.indicators().filter(function(p){return p.kind==="yesno"&&((META[p.variable]||{}).affirmative||[]).length;}),
    most=yesItems.filter(K.answeredByMost),   /* the two lists of yes shares use only these; without any, the two cards are left out */
    answerItems=K.indicators().filter(function(p){return p.kind!=="completion"&&p.kind!=="family"&&p.kind!=="comparison";});
  function card(name,title,note){
    var list=el("ol",{class:"gl-list"}),foot=el("p",{class:"gl-foot"},note),head=el("div",{class:"gl-head"},el("h3",null,title));
    return{name:name,list:list,foot:foot,head:head,el:el("section",{class:"gl-card","data-card":name,"aria-label":title},head,list,foot)};
  }
  function row(item,parts){
    var link=el("a",{class:"gl-row",href:"#"+(item.canvas?item.canvas.id:"overview"),onclick:function(event){event.preventDefault();K.go(item);}},el("span",{class:"gl-label"},item.label),parts);
    link.surveyeItem=item;return el("li",null,link);   /* the question itself: two questions can have the same words */
  }
  function meter(value){return el("span",{class:"gl-bar","aria-hidden":"true"},el("i",{style:{"--v":Math.max(0,Math.min(100,value))+"%"}}));}
  var yes=card("yes",say("highestYes","Highest yes shares")),gaps=card("gaps",say("widestGaps","Widest gaps between groups")),few=card("answers",say("fewest","Fewest answers"));
  var pick=null;if(groupNames.length>1){
    pick=el("select",{class:"gl-pick","aria-label":say("compareBy","Compare by"),onchange:function(){groupBy(pick.value);if(o.onGroup)o.onGroup(by);}},groupNames.map(function(name){return el("option",{value:name},K.labelOf(name));}));
    pick.value=by;gaps.head.appendChild(pick);
  }
  var cards=[];if(yesItems.length>3&&most.length)cards.push(yes);if(yesItems.length>1&&most.length&&by)cards.push(gaps);if(answerItems.length>3)cards.push(few);
  var glance=cards.length?el("section",{class:"glance",id:"glance","data-cards":cards.length},el("h2",{class:"gl-title"},say("glance","At a glance")),el("div",{class:"gl-cards"},cards.map(function(c){return c.el;}))):null;
  /* the groups compared; a theme with its own choice of groups calls this too */
  function groupBy(name){if(groupNames.indexOf(name)<0)return;by=name;if(pick)pick.value=name;if(glance)paintGaps();}
  function fill(target,rows,empty){target.list.replaceChildren.apply(target.list,rows.length?rows:[el("li",{class:"gl-none"},empty)]);}
  function paintYes(){
    var rows=K.rows(),list=most.map(function(p){var s=K.yesShare(p.variable,rows);return{p:p,s:s};})
      .filter(function(x){return x.s&&x.s.value!==null&&x.s.n>=FEW;}).sort(function(a,b){return b.s.value-a.s.value;}).slice(0,ROWS);
    fill(yes,list.map(function(x){return row(x.p,[meter(x.s.value),el("span",{class:"gl-value"},D.pct(x.s.value)),el("span",{class:"gl-note"},"n="+count(x.s.n))]);}),say("tooFew","Fewer than 10 answers in this selection."));
    yes.foot.textContent=(D.weightsActive()?say("yesFootW","Weighted share of valid answers."):say("yesFoot","Share of valid answers."))+" "+say("yesOut","Questions answered by fewer than 9 in 10 of all interviews are left out.");
  }
  function paintGaps(){
    if(cards.indexOf(gaps)<0)return;
    var list=K.gaps(by,ROWS);
    fill(gaps,list.map(function(c){return row(c.panel,[
      el("span",{class:"gl-range","aria-hidden":"true",style:{"--lo":c.lo.value+"%","--hi":c.hi.value+"%"}},el("i")),
      el("span",{class:"gl-value"},say("points","{n} pts",{n:D.fmt(c.gap,1)})),
      el("span",{class:"gl-note"},c.lo.label+" "+D.pct(c.lo.value)+", "+c.hi.label+" "+D.pct(c.hi.value))]);}),say("noGaps","Not enough answers in each group to compare."));
    gaps.foot.textContent=[say("gapsFoot","Yes shares, in percentage points. Not tested: gaps between small groups often arise by chance."),
      D.weightsActive()?say("gapsFewW","Groups with fewer than {n} answers, after allowing for the weights, are left out.",{n:K.GAP_N}):say("gapsFew","Groups with fewer than {n} answers are left out.",{n:K.GAP_N}),
      (D.getFilters()[by]||[]).length?say("gapsEvery","All groups of {name} are compared, also those you filtered out.",{name:K.labelOf(by)}):"",
      list.length&&list[0].hidden?say("gapsLargest","Only the {n} largest of {all} groups are compared.",{n:list[0].shown,all:list[0].shown+list[0].hidden}):"",list.length?say("goldGroups","Gold line: all groups together."):""].filter(Boolean).join(" ");
  }
  /* a plain count: which questions rest on the fewest interviews. Why they do (a
     follow-up question, or refusals) cannot be told from the data file. Questions
     without any answer in the interviews shown are only counted, under the list. */
  function paintFew(){
    var rows=K.rows(),counts=answerItems.map(function(p){return{p:p,n:K.validN(p,rows)};}),empty=rows.length?counts.filter(function(x){return!x.n;}).length:0,list=counts.filter(function(x){return x.n>0&&x.n<rows.length;}).sort(function(a,b){return a.n-b.n;}).slice(0,ROWS);
    fill(few,list.map(function(x){return row(x.p,[meter(100*x.n/rows.length),el("span",{class:"gl-value"},count(x.n)),el("span",{class:"gl-note"},say("ofShown","of {of} interviews",{of:count(rows.length)}))]);}),rows.length?empty?say("restAnswered","Every other question has an answer in all of these interviews."):say("allAnswered","Every question has an answer in all of these interviews."):say("tooFew","Fewer than 10 answers in this selection."));
    few.foot.textContent=[!list.length?"":say("fewFoot","Valid answers, unweighted. Often follow-up questions put to only some firms. Read these results with care."),
      !empty?"":empty===1?say("fewNoneOne","1 question has no answer in this selection and is not listed."):say("fewNone","{n} questions have no answer in this selection and are not listed.",{n:count(empty)})].filter(Boolean).join(" ");
  }

  /* ---- 2 order of the page: results before counts about the dashboard ---- */
  var main=q("main"),highlights=q(".highlight-grid"),kpis=q(".kpis"),messages=q(".messages"),firstSection=q("details.story");
  if(main&&glance){var after=highlights||messages||kpis;if(after)after.parentNode.insertBefore(glance,after.nextSibling);else if(firstSection)firstSection.parentNode.insertBefore(glance,firstSection);}
  if(highlights&&kpis&&(kpis.compareDocumentPosition(highlights)&4))kpis.parentNode.insertBefore(highlights,kpis);
  if(kpis&&firstSection)firstSection.parentNode.insertBefore(kpis,firstSection);

  /* filter buttons in questionnaire order; the engine lists them as they turn up in the data */
  all(".chips").forEach(function(box){
    var chips=all(".chip[data-filter]",box);if(chips.length<2)return;var by=chips[0].getAttribute("data-filter");
    if(chips.some(function(c){return K.groupIndex(by,c.getAttribute("data-value"))<0;}))return;
    chips.sort(function(a,b){return K.groupIndex(by,a.getAttribute("data-value"))-K.groupIndex(by,b.getAttribute("data-value"));}).forEach(function(c){box.appendChild(c);});
  });

  /* ---- 3 yes/no questions as rows, above the charts of their section ----
     The cards stay where they are in the page source and are placed with the
     CSS order property, so the engine still finds them in questionnaire order. */
  K.sections().forEach(function(section){
    var grid=q(".grid",section.el);if(!grid)return;
    var rows=section.panels.filter(function(p){return p.kind==="yesno";}).concat(section.panels.filter(function(p){return p.kind==="completion";}));
    section.panels.forEach(function(p){p.el.style.order=1000;});if(!rows.length)return;
    rows.forEach(function(p,i){p.el.style.order=1+i;p.el.setAttribute("data-row",p.kind);});
    rows[0].el.setAttribute("data-row-first","");rows[rows.length-1].el.setAttribute("data-row-last","");
    grid.insertBefore(el("h3",{class:"rows-title"},rows[0].kind==="yesno"?say("yesNo","Yes or no questions"):say("written","Written answers")),grid.firstChild);
  });
  function tabOrder(event){
    if(event.key!=="Tab"||event.altKey||event.ctrlKey||event.metaKey||event.defaultPrevented)return;
    var list=all("a[href],button,input,select,textarea,summary,[tabindex]").filter(function(node){return node.tabIndex>=0&&!node.disabled&&node.checkVisibility({visibilityProperty:true});})
      .map(function(node,i){var grid=node.closest(".story>.grid"),child=node;while(grid&&child.parentNode!==grid)child=child.parentNode;return{node:node,grid:grid,at:i,order:grid?+getComputedStyle(child).order||0:0};}),i,j,run;
    for(i=0;i<list.length;i=j){j=i+1;if(!list[i].grid)continue;while(j<list.length&&list[j].grid===list[i].grid)j++;
      run=list.slice(i,j).sort(function(a,b){return a.order-b.order||a.at-b.at;});for(var k=0;k<run.length;k++)list[i+k]=run[k];}
    var now=list.map(function(x){return x.node;}).indexOf(document.activeElement),next=list[now+(event.shiftKey?-1:1)];
    if(now<0||!next||(!list[now].grid&&!next.grid))return;event.preventDefault();next.node.focus();
  }
  if(Element.prototype.checkVisibility&&!(window.CSS&&CSS.supports&&CSS.supports("reading-flow","grid-order")))document.addEventListener("keydown",K.safe(tabOrder));
  K.leadWithYes();

  /* ---- 4 one quiet finding in each section heading ---- */
  K.sections().forEach(function(section){
    var meta=q(".sec-meta",section.el);if(!meta)return;
    section.say=el("span",{class:"sec-finding"});meta.parentNode.appendChild(section.say);
    section.own=most.filter(function(p){return p.section===section;});section.some=yesItems.some(function(p){return p.section===section&&most.indexOf(p)<0;});   /* some: yes/no questions were left out here, and the sentence says so */
  });
  function paintSections(){
    var rows=K.rows();K.sections().forEach(function(section){
      if(!section.say)return;var best=null;section.own.forEach(function(p){var s=K.yesShare(p.variable,rows);if(s&&s.value!==null&&s.n>=FEW&&(!best||s.value>best.s.value))best={p:p,s:s};});
      section.say.textContent=best?(section.some?say("secBestMost","Highest yes among widely answered questions: {label}, {share}",{label:best.p.label,share:D.pct(best.s.value)}):say("secBest","Highest yes: {label}, {share}",{label:best.p.label,share:D.pct(best.s.value)})):"";
      section.say.title=best&&section.some?say("yesOut","Questions answered by fewer than 9 in 10 of all interviews are left out."):"";});
  }
  K.onUpdate(function(reason){if(reason==="mode")return;if(glance){paintYes();paintGaps();paintFew();}paintSections();});
  return{glance:glance,groupBy:groupBy,cards:cards,highlights:highlights,kpis:kpis,messages:messages};
};
