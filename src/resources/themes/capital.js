/* Capital: a teal strip with the survey's title, a few key figures on a sand page,
   and everything else closed until the reader asks for it. One colour stands for
   the data; groups get colours of their own only where they stand side by side in
   one chart. theme-kit.js supplies the three lists and the order of the results. Every
   number shown here comes from the engine or from SurvEyeKit. */

/* ---- 0 safety ----
   Capital moves parts of the page about. Before it does, the order and the
   attributes of everything are noted. If any step fails, in this file or in
   theme-kit.js, the page is put back as it was, the look is taken off,
   and the engine's own cards work as if no theme had been asked for. */
(function(look){
  "use strict";
  var body=document.body,K=window.SurvEyeKit,noted=[];
  function note(node){
    var children=Array.prototype.slice.call(node.childNodes);if(node.nodeType!==1)return;
    noted.push({node:node,children:children,attributes:Array.prototype.map.call(node.attributes,function(a){return[a.name,a.value];})});children.forEach(note);
  }
  function putBack(){
    noted.forEach(function(was){
      var node=was.node,now=Array.prototype.slice.call(node.childNodes);
      if(now.length!==was.children.length||now.some(function(child,i){return child!==was.children[i];})){now.forEach(function(child){if(was.children.indexOf(child)<0)node.removeChild(child);});was.children.forEach(function(child){node.appendChild(child);});}
      Array.prototype.slice.call(node.attributes).forEach(function(a){if(!was.attributes.some(function(old){return old[0]===a.name;}))node.removeAttribute(a.name);});
      was.attributes.forEach(function(old){if(node.getAttribute(old[0])!==old[1])node.setAttribute(old[0],old[1]);});
    });
  }
  note(body);
  try{
    if(!Element.prototype.replaceChildren||!Element.prototype.toggleAttribute||!window.Map)throw new Error("This browser is older than the look needs");
    if(!K||!window.SurvEyeCalm)throw window.SurvEyeProblem||new Error("theme-kit.js is missing");
    body.setAttribute("data-cp-ready","");look(K);
  }catch(problem){
    if(K)K.stop();putBack();body.removeAttribute("data-surveye-finish");
    console.warn("SurvEye: the Capital look could not start in this browser, so the page shows the plain cards. The numbers are not affected.",problem);
  }
})(function(K){
  "use strict";
  /* the words theme-kit.js and this file add, for the engine's two other languages */
  K.words({
    arabic:{glance:"أبرز النتائج",highestYes:"أعلى نسب الإجابة بنعم",widestGaps:"أكبر الفروق بين المجموعات",fewest:"أقل الأسئلة إجابات",compareBy:"المقارنة حسب",tooFew:"أقل من 10 إجابات في هذا الاختيار.",allAnswered:"أُجيب عن كل سؤال في جميع هذه المقابلات.",
      yesFootW:"النسبة المرجّحة من الإجابات الصالحة.",yesFoot:"النسبة من الإجابات الصالحة.",yesOut:"لا تشمل القائمة الأسئلة التي أجابت عنها أقل من 9 من كل 10 مقابلات.",points:"{n} نقطة",noGaps:"لا توجد إجابات كافية في كل مجموعة للمقارنة.",rawCount:"المقابلات",restAnswered:"أُجيب عن كل سؤال آخر في جميع هذه المقابلات.",fewNoneOne:"سؤال واحد بلا أي إجابة في هذا الاختيار، ولا يظهر في القائمة.",fewNone:"{n} من الأسئلة بلا أي إجابة في هذا الاختيار، ولا تظهر في القائمة.",
      gapsFoot:"نسب الإجابة بنعم، بالنقاط المئوية. لم تُختبر إحصائيًا: الفروق بين المجموعات الصغيرة كثيرًا ما تنشأ بالصدفة.",gapsFew:"لا تشمل المجموعات التي لديها أقل من {n} إجابة.",gapsFewW:"لا تشمل المجموعات التي لديها أقل من {n} إجابة بعد مراعاة الأوزان.",gapsEvery:"عامل التصفية الذي اخترته على {name} لا يسري على هذه القائمة.",gapsLargest:"تُقارن أكبر {n} من أصل {all} مجموعة فقط.",ofShown:"من أصل {of} مقابلة",fewFoot:"عدد الإجابات الصالحة دون ترجيح. غالبًا أسئلة متابعة طُرحت على بعض المنشآت فقط. اقرأ هذه النتائج بحذر.",above:"{value} فأكثر",aboveTo:"{value} فأكثر، حتى {max}",below:"{low} إلى أقل من {high}",
      yesNo:"أسئلة نعم أو لا",written:"إجابات مكتوبة",bySection:"كل الأسئلة حسب القسم",filterTo:"إظهار {name} فقط",allGroups:"الكل معًا",allOther:"الكل معًا، مع عوامل التصفية الأخرى",
      allWas:"كل المقابلات: {value}",fewGroup:"أقل من 10 إجابات",thinAll:"الخط الرفيع: كل المقابلات، دون عوامل تصفية",order:"الترتيب",asAsked:"كما في الاستبيان",highest:"الأعلى أولًا",
      rangeTo:"من {low} إلى {high}",byGroup:"حسب {name}",sameGroup:"المجموعات هنا هي إجابات هذا السؤال نفسه. اختر مجموعات أخرى للمقارنة.",
      splitBy:"التقسيم حسب: {name}",onlyShowing:"المعروض فقط",remove:"إزالة {name}",search:"بحث: {text}",clearAll:"إزالة الكل",nGroups:"{n} مجموعات",largest:"أكبر {n} من أصل {all} مجموعة",largestAnd:"أكبر {n} من أصل {all} مجموعة، ومعها المجموعات التي اخترتها",otherAnswers:"إجابات أخرى",allSections:"كل الأقسام",found:"{n} من الرسوم، انتقل إلى الأول",foundOne:"رسم واحد، انتقل إليه",foundNone:"لا يوجد رسم مطابق. جرّب أحرفًا أقل أو اسم متغير."},
    urdu:{glance:"نمایاں نتائج",highestYes:"ہاں کے سب سے زیادہ جوابات",widestGaps:"گروہوں کے درمیان سب سے بڑا فرق",fewest:"سب سے کم جوابات والے سوالات",compareBy:"موازنہ بلحاظ",tooFew:"اس انتخاب میں 10 سے کم جوابات ہیں۔",allAnswered:"ان تمام انٹرویوز میں ہر سوال کا جواب موجود ہے۔",
      yesFootW:"درست جوابات کا وزنی حصہ۔",yesFoot:"درست جوابات کا حصہ۔",yesOut:"وہ سوالات شامل نہیں جن کا جواب 10 میں سے 9 سے کم انٹرویوز میں ملا۔",points:"{n} پوائنٹ",noGaps:"موازنے کے لیے ہر گروہ میں کافی جوابات نہیں ہیں۔",rawCount:"انٹرویوز",restAnswered:"باقی ہر سوال کا جواب ان تمام انٹرویوز میں موجود ہے۔",fewNoneOne:"1 سوال کا اس انتخاب میں کوئی جواب نہیں، وہ فہرست میں شامل نہیں۔",fewNone:"{n} سوالات کا اس انتخاب میں کوئی جواب نہیں، وہ فہرست میں شامل نہیں۔",
      gapsFoot:"ہاں کے حصے، فیصد پوائنٹ میں۔ شماریاتی جانچ نہیں کی گئی: چھوٹے گروہوں کے درمیان فرق اکثر اتفاقی ہوتا ہے۔",gapsFew:"{n} سے کم جوابات والے گروہ شامل نہیں۔",gapsFewW:"وزن کا لحاظ رکھنے کے بعد {n} سے کم جوابات والے گروہ شامل نہیں۔",gapsEvery:"{name} پر آپ کا فلٹر اس فہرست پر لاگو نہیں ہوتا۔",gapsLargest:"{all} میں سے صرف سب سے بڑے {n} گروہوں کا موازنہ ہے۔",ofShown:"{of} انٹرویوز میں سے",fewFoot:"درست جوابات کی تعداد، بغیر وزن کے۔ اکثر ایسے ضمنی سوالات جو صرف کچھ اداروں سے پوچھے گئے۔ ان نتائج کو احتیاط سے پڑھیں۔",above:"{value} یا زیادہ",aboveTo:"{value} یا زیادہ، {max} تک",below:"{low} سے {high} سے کم تک",
      yesNo:"ہاں یا نہیں والے سوالات",written:"تحریری جوابات",bySection:"تمام سوالات، حصہ وار",filterTo:"صرف {name} دکھائیں",allGroups:"سب ملا کر",allOther:"سب ملا کر، آپ کے دوسرے فلٹروں کے ساتھ",
      allWas:"تمام انٹرویوز: {value}",fewGroup:"10 سے کم جوابات",thinAll:"باریک لکیر: تمام انٹرویوز، بغیر فلٹر",order:"ترتیب",asAsked:"سوالنامے کی ترتیب",highest:"سب سے زیادہ پہلے",
      rangeTo:"{low} سے {high} تک",byGroup:"بلحاظ {name}",sameGroup:"یہاں گروہ اسی سوال کے جوابات ہیں۔ موازنے کے لیے کوئی اور گروہ چنیں۔",
      splitBy:"تقسیم بلحاظ: {name}",onlyShowing:"صرف یہ دکھایا جا رہا ہے",remove:"{name} ہٹائیں",search:"تلاش: {text}",clearAll:"سب ہٹائیں",nGroups:"{n} گروہ",largest:"{all} میں سے سب سے بڑے {n} گروہ",largestAnd:"{all} میں سے سب سے بڑے {n} گروہ، اور آپ کے چنے ہوئے گروہ",otherAnswers:"دیگر جوابات",allSections:"تمام حصے",found:"{n} چارٹ ملے، پہلے پر جائیں",foundOne:"1 چارٹ ملا، اس پر جائیں",foundNone:"کوئی چارٹ نہیں ملا۔ کم حروف یا متغیر کا نام آزمائیں۔"}
  });
  var LIST=3;   /* questions in each of the three short lists */
  var MOST=12;  /* groups in an opened figure; the line on the cards looks at the same ones */
  var C=window.SurvEyeCalm({rows:LIST,onGroup:function(name){setBy(name);}})||{},el=K.el,D=K.D,all=K.all,say=K.say,body=document.body,root=document.documentElement,
      still=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
  function q(sel,node){return(node||document).querySelector(sel);}
  function before(node,mark){if(node&&mark&&node!==mark)mark.parentNode.insertBefore(node,mark);}
  function put(node,name,value){if(value===null||value===undefined)node.style.removeProperty(name);else node.style.setProperty(name,value);}
  function filtered(){return K.rows().length!==DATA.length;}
  function memo(fn){var kept=K.table(),mode="";return function(key){var now=D.weightsActive()+"|"+D.usdActive();if(now!==mode){kept=K.table();mode=now;}if(!(key in kept))kept[key]=fn(key);return kept[key];};}
  var allYes=memo(function(variable){return K.yesShare(variable,DATA);});   /* the same share over all interviews, for the thin line */

  /* pagewidth(960-2000): the rows of yes/no questions stand in two columns, which need 1240 pixels, so a smaller number counts as 1240 */
  var pageWidth=+body.getAttribute("data-surveye-page-width")||0;if(pageWidth)put(body,"--page",Math.max(1240,Math.min(2000,pageWidth))+"px");
  var main=q("main"),topbar=q(".topbar"),band=q(".topbar .wrap"),hero=q("#overview"),inner=q(".hero-inner"),controls=q("#dashboard-controls"),nav=q("#section-nav"),
      toolbar=q(".controls-toolbar"),badge=q(".badge"),notice=q(".notice"),toggle=q("#theme-toggle"),by=K.defaultGroup();

  var chipBoxes=all(".chip[data-filter]");
  function canFilter(variable,key){return chipBoxes.some(function(c){return c.getAttribute("data-filter")===variable&&(key===undefined||c.getAttribute("data-value")===""+key);});}
  function tone(variable,key){return"var("+K.groupToken(variable,key)+")";}
  /* the name of a group; where the page has that filter it is a button that shows only this group */
  function groupName(variable,key,label,more){
    var live=canFilter(variable,key),attrs={type:live?"button":null,class:"cp-place","data-by":variable,"data-key":key,"aria-pressed":live?"false":null,title:live?say("filterTo","Show only {name}",{name:label}):null,
      onclick:live?function(){K.toggleFilter(variable,key);if(more)more();}:null};
    return el(live?"button":"span",attrs,label);
  }

  /* ---- 1 the strip: the title and three small tools ---- */
  var headline=q(".hero h1"),figures=C.highlights||C.kpis;
  /* the engine's own sharing note is small print for the foot of the page; a note the author wrote stays under the title */
  var USUAL=["Internal working dashboard. Review disclosure risk before sharing.","لوحة عمل داخلية. راجع مخاطر الإفصاح قبل المشاركة.","اندرونی ورکنگ ڈیش بورڈ۔ شیئر کرنے سے پہلے افشا کے خطرے کا جائزہ لیں۔"],
      usual=!!notice&&USUAL.indexOf((q("span",notice)||notice).textContent.trim())>=0;
  if(headline&&headline.textContent.trim().length>60)headline.setAttribute("data-long","");
  if(band&&hero&&inner){
    var tools=el("div",{class:"cp-tools"},[q("#copy-view"),q("#download-data"),toggle].filter(Boolean));
    all("button",tools).forEach(function(button){if(!button.title)button.title=button.textContent.trim();});   /* the tools are pictures; the pointer brings the words */
    if(badge&&badge.classList.contains("sim")&&headline)inner.insertBefore(badge,headline);   /* "simulated data" is never small print */
    band.appendChild(hero);band.appendChild(tools);
  }

  /* ---- 2 the key figures ----
     A card shows the number, what it is, and the lowest and the highest group.
     A click opens the comparison of all groups below the cards, one at a time. */
  var LIVE=/^(yesno|bar|donut|hist|discrete)$/;
  function isNumber(item){return item.kind==="hist"||item.kind==="discrete";}
  /* The short name the author gave a variable in tablelabels() also names its card, but only
     when that column of the table shows the same statistic as the card: a median for a
     number, the yes share for a yes/no question. Otherwise the question itself is printed. */
  function shortName(variable){
    var t=CONFIG.table,i=t&&t.enabled?(t.variables||[]).indexOf(variable):-1,name=i<0?"":((t.labels||[])[i]||"").trim(),stat=i<0?"":((t.stats||[])[i]||"auto")+"",m=META[variable]||{},yes=(m.affirmative||[]).map(String);if(!name)return"";
    if(m.kind==="hist"||m.kind==="discrete")return/^(auto|median)$/i.test(stat)?name:"";
    if(m.kind!=="yesno"||yes.length!==1)return"";
    var code=/^share:/i.test(stat)?stat.slice(6).trim():/^(auto|share)$/i.test(stat)?yes[0]:null;
    return code!==null&&(code===yes[0]||code.toLowerCase()===(D.labelFor(variable,yes[0])+"").toLowerCase())?name:"";
  }
  var allFigures=memo(function(v){return D.highlight(v,DATA).value;}),chosen=null,byPick=null,
  cards=all(".highlight-grid>.highlight").map(function(node){
    var v=node.getAttribute("data-variable"),item=K.indicators().filter(function(i){return i.variable===v;})[0]||(META[v]?{id:"figure-"+v,variable:v,kind:META[v].kind,label:K.labelOf(v)}:null),
        value=q(".highlight-value",node),label=q(".highlight-label",node),detail=q(".highlight-detail",node);if(!value||!label||!detail)return null;
    var whole=item&&/(\u2026|\.\.\.)$/.test(label.textContent.trim())?item.label:label.textContent.trim(),name=shortName(v)||whole,   /* the engine cuts a long question; there is room for all of it */
        live=!!(by&&item&&LIVE.test(item.kind)),word=D.tr("median","median"),line=el("div",{class:"cp-line"});
    label.textContent=name;
    var box=el(live?"button":"div",{type:live?"button":null,class:"cp-fig",title:name===whole?null:whole,"aria-expanded":live?"false":null,"aria-controls":live?"cp-one":null,onclick:live?function(){choose(card);}:null},
      el("div",{class:"cp-value"},value,item&&isNumber(item)&&name.toLowerCase().indexOf(word.toLowerCase())<0&&!/\bmedian\b/i.test(name)?el("small",null,word):null),label,detail,line);
    /* a yes share and a median are clear from the name; of a choice question the card also says which answer is counted */
    node.toggleAttribute("data-detail",!item||!(item.kind==="yesno"||isNumber(item)));
    node.appendChild(box);var card={item:item,variable:v,live:live,box:box,name:name,whole:whole,value:value,detail:detail,line:line};return card;
  }).filter(Boolean);
  if(figures&&main){
    var many=figures.children.length;figures.classList.add("cp-figures");figures.setAttribute("data-cols",many>4?3:many);if(many===5)figures.setAttribute("data-five","");
    main.insertBefore(figures,main.firstChild);
  }
  /* over all interviews: the same statistic, and for a question with a choice of answers (one or several) the share of the same answer */
  function overAll(item){
    var meta=META[item.variable]||{},many=meta.multi===true||meta.kind==="multibar";
    if(!many&&(isNumber(item)||(meta.affirmative||[]).length||!LIVE.test(item.kind)))return allFigures(item.variable);
    var now=D.categorical(item.variable,K.rows(),many),top=now.keys.slice().sort(function(a,b){return now.counts[b]-now.counts[a];})[0],whole=D.categorical(item.variable,DATA,many);
    return top===undefined||!(whole.total>0)?null:D.pct(100*(whole.counts[top]||0)/whole.total);
  }
  /* the currency stands beside the large figure; at each group it would only take the room */
  function plain(variable,text){var code=D.currencyCode(variable);return code&&text.indexOf(code+" ")===0?text.slice(code.length+1):text;}
  function printed(c,variable,value){return c.type==="share"?D.pct(value):plain(variable,D.metricFmt(variable,value,2));}
  function paintFigures(){
    var on=filtered();
    cards.forEach(function(f){
      var code=D.currencyCode(f.variable),words=f.value.textContent,c=f.live?K.compare(f.item,by,MOST):null,was=on&&f.item?overAll(f.item):null;
      if(code&&words.indexOf(code+" ")===0&&!f.value.children.length)f.value.replaceChildren(el("small",null,code)," "+words.slice(code.length+1));
      /* while a filter is on, the line gives the same figure for all interviews; otherwise the lowest and the
         highest group, unless there are groups that were not looked at */
      var low=!on&&c&&c.gap>0&&!c.hidden?printed(c,f.variable,c.lo.value):"",high=low?printed(c,f.variable,c.hi.value):"";
      f.line.replaceChildren();if(was)f.line.textContent=say("allWas","All interviews: {value}",{value:was});else if(low!==high)f.line.appendChild(fromTo(c,f.variable,low,high));
    });
  }
  /* "Northern 53.8% to Western 77.3%". Where several groups share the lowest or the highest value as
     it is printed, no group is named: "By Region: 9 to 13". A name and its number stay in one line. */
  function fromTo(c,variable,low,high){
    var ends={low:low,high:high},alone=true,line=el("span"),shown=c.groups.filter(function(g){return !g.small&&g.value!==null&&isFinite(g.value);}).map(function(g){return printed(c,variable,g.value);});
    [low,high].forEach(function(text){if(shown.filter(function(other){return other===text;}).length>1)alone=false;});
    if(alone)ends={low:c.lo.label+" "+low,high:c.hi.label+" "+high};else add(line,say("byGroup","By {name}",{name:c.byLabel})+": ");
    say("rangeTo","{low} to {high}").split(/(\{low\}|\{high\})/).forEach(function(part){var end=ends[part.replace(/[{}]/g,"")];add(line,part.charAt(0)==="{"?el("span",{class:"cp-pair"},end):part);});
    return line;
  }
  function add(node,child){node.appendChild(typeof child==="object"?child:document.createTextNode(child));}
  /* one figure, all its groups */
  var oneTitle=el("h2",{id:"cp-one-title"}),oneNote=el("p"),bars=el("div",{class:"cp-bars"}),none=el("p",{class:"cp-none",hidden:true}),few=el("p",{class:"cp-few",hidden:true}),byWords=el("span"),
      one=el("section",{class:"cp-one",id:"cp-one","aria-labelledby":"cp-one-title",hidden:true}),lanes=K.table(),told="";
  if(cards.some(function(f){return f.live;})&&figures){
    var choices=K.groupVariables();
    if(choices.length>1){byPick=el("select",{class:"cp-by",onchange:function(){setBy(byPick.value);}},choices.map(function(v){return el("option",{value:v},K.labelOf(v));}));byPick.value=by;}
    [el("header",null,el("div",null,oneTitle,oneNote),byPick?el("label",null,el("span",null,say("compareBy","Compare by")),byPick):el("p",{class:"cp-byname"},byWords)),bars,none,few].forEach(function(n){one.appendChild(n);});
    figures.parentNode.insertBefore(one,figures.nextSibling);
  }
  function choose(card){
    chosen=chosen===card?null:card;paintOne();
    if(chosen&&one.getBoundingClientRect().top>window.innerHeight-140)one.scrollIntoView({block:"nearest",behavior:still?"auto":"smooth"});   /* on a phone the cards fill the screen */
  }
  /* all groups together keeps every filter except the one on the groups themselves */
  function together(){var set=D.getFilters(),other=Object.keys(set).some(function(v){return v!==by&&set[v].length;});return other?say("allOther","All together, with your other filters"):say("allGroups","All together");}
  function fewer(set){
    var count={n:set.list.length-set.extra,all:set.list.length+set.hidden};if(!set.hidden)return"";
    return set.extra?say("largestAnd","The {n} largest of {all} groups, and those you filtered to",count):say("largest","The {n} largest of {all} groups",count);
  }
  function paintOne(){
    cards.forEach(function(f){if(f.live)f.box.setAttribute("aria-expanded",f===chosen?"true":"false");});
    one.hidden=!chosen;if(!chosen)return;
    var item=chosen.item,v=chosen.variable,c=K.compare(item,by,MOST),ok=!!c&&c.gap!==null&&c.overall!==null,same=v===by,was=filtered()?overAll(item):null;
    oneTitle.textContent=chosen.name;byWords.textContent=say("byGroup","By {name}",{name:K.labelOf(by)});
    oneNote.textContent=[chosen.name===chosen.whole?"":chosen.whole,chosen.detail.textContent.trim(),was?say("allWas","All interviews: {value}",{value:was}):""].filter(Boolean).join(" \u00b7 ");
    bars.hidden=!ok;none.hidden=ok;none.textContent=same?say("sameGroup","The groups here are the answers to this very question. Choose other groups to compare."):say("noGaps","Not enough answers in each group to compare.");
    few.textContent=ok?fewer(K.groups(by,MOST)):"";few.hidden=!few.textContent;if(!ok)return;
    var share=c.type==="share",top=share?100:Math.max(c.hi.value,c.overall,0),low=share?0:Math.min(0,c.lo.value,c.overall),any=(D.getFilters()[by]||[]).length>0,
        now=JSON.stringify([by,c.groups.map(function(g){return g.key;})]);
    function at(x){return Math.max(0,Math.min(100,100*(x-low)/((top-low)||1)));}
    function lane(key){var i=el("i"),words=el("em");return lanes[key]={fill:i,words:words,lane:el("span",{class:"cp-lane"},i,words),num:el("b",{class:"cp-num"}),count:el("small",{class:"cp-n"})};}
    function show(row,value,off,small,n){
      row.count.textContent="n="+D.fmt(n,0);row.lane.toggleAttribute("data-none",small);row.words.textContent=small?say("fewGroup","fewer than 10 answers"):"";row.num.textContent=small?"\u2013":printed(c,v,value);
      put(row.fill,"--from",at(small?0:Math.min(0,value)).toFixed(2)+"%");put(row.fill,"--len",(small?0:Math.abs(at(value)-at(0))).toFixed(2)+"%");
      [row.name,row.lane,row.num].forEach(function(n){n.toggleAttribute("data-off",off);});
    }
    if(now!==told){var held=bars.contains(document.activeElement)?document.activeElement.getAttribute("data-key"):null;told=now;lanes=K.table();bars.replaceChildren();   /* the rows stay while the reader goes from figure to figure, so the bars grow and shrink */
      c.groups.forEach(function(g){var row=lane("="+g.key);row.name=el("span",{class:"cp-who"},groupName(by,g.key,g.label)," ",row.count);[row.name,row.lane,row.num].forEach(function(n){n.setAttribute("data-key",g.key);bars.appendChild(n);});});
      var end=lane("all");end.said=el("span");end.name=el("span",{class:"cp-who"},end.said," ",end.count);[end.name,end.lane,end.num].forEach(function(n){n.classList.add("cp-all");bars.appendChild(n);});}
    c.groups.forEach(function(g){show(lanes["="+g.key],g.value,any&&!g.selected,g.small||g.value===null,g.n);});
    lanes.all.said.textContent=together();show(lanes.all,c.overall,false,false,c.overallN);paintPressed();
    if(held)(all("button.cp-place",bars).filter(function(b){return b.getAttribute("data-key")===held;})[0]||chosen.box).focus({preventScroll:true});
  }
  /* One choice of groups for the whole page: the line on the cards, the opened figure,
     the widest gaps, and "Split by" in the sections. */
  function setBy(name){
    if(name===by||K.groupVariables().indexOf(name)<0)return;by=name;if(byPick)byPick.value=name;if(C.groupBy)C.groupBy(name);
    boards.forEach(function(b){if(b.split)q("span",b.split).textContent=splitWords();b.rows.forEach(function(p){if(p.dots){p.dots.remove();p.ends.remove();p.dots=null;}});});
    paintFigures();paintOne();paintLists();if(split)paintSplit();paintPressed();noteChoice();
  }
  /* The engine writes filters, weights and currency into the address of the page, for
     "Copy view link". The choice of groups is added there as "c", 40 ms after the
     engine has written (it waits 150 ms, and 220 ms before it copies). */
  var noting=0;
  function viewNow(){try{var raw=location.hash;return raw.indexOf("#view=")===0?JSON.parse(decodeURIComponent(raw.slice(6)))||{}:{};}catch(ignore){return{};}}
  function noteChoice(){clearTimeout(noting);noting=setTimeout(K.safe(function(){
    var view=viewNow(),want=by===K.defaultGroup()?undefined:by;if(view.c===want)return;if(want)view.c=want;else delete view.c;
    try{history.replaceState(null,"",location.href.split("#")[0]+(Object.keys(view).length?"#view="+encodeURIComponent(JSON.stringify(view)):""));}catch(ignore){}
  }),190);}
  function splitWords(){return say("splitBy","Split by {name}",{name:K.labelOf(by).toLowerCase()});}

  /* ---- 3 the bar that stays: all sections, interviews shown, filters ---- */
  var limits="",bar=el("div",{class:"cp-bar"}),strip=nav?q(".wrap",nav):null,actions=q(".nav-actions");
  if(topbar&&nav){
    topbar.parentNode.insertBefore(bar,topbar.nextSibling);
    bar.appendChild(el("div",{class:"cp-row"},[nav,toolbar].filter(Boolean)));if(controls)bar.appendChild(controls);
    var toggles=q(".estimate-toggles",toolbar||undefined),rowBox=q(".control-row"),searchbox=q(".searchbox");
    if(toggles&&rowBox){if(searchbox&&searchbox.nextSibling)rowBox.insertBefore(toggles,searchbox.nextSibling);else rowBox.insertBefore(toggles,rowBox.firstChild);}
    var matched=q(".controls-summary .matched"),reset=q("#reset"),button=q("#controls-toggle"),count=q("#active-filter-count");
    if(toolbar){[matched,button].forEach(function(n){if(n)toolbar.appendChild(n);});}
    if(toolbar&&matched&&badge&&badge.hasAttribute("data-weight-mode-label")){   /* whether the shares are weighted stands beside the number of interviews */
      matched.parentNode.insertBefore(badge,matched.nextSibling);
      K.onUpdate(function(){badge.textContent=D.weightsActive()?D.tr("weightedEstimates","Weighted estimates"):D.tr("unweightedEstimates","Unweighted estimates");});}
    var spoken=el("span",{class:"sr-only",role:"status"});
    if(count&&button){count.removeAttribute("role");count.removeAttribute("aria-live");button.insertBefore(count,button.firstChild);toolbar.appendChild(spoken);}
    if(rowBox&&reset){var lead=toggles||searchbox;if(lead&&lead.parentNode===rowBox)rowBox.insertBefore(reset,lead.nextSibling);else rowBox.appendChild(reset);}
    if(reset){   /* what the page is limited to, each part removable */
      var active=el("div",{class:"cp-active",hidden:true}),toldActive="";
      active.appendChild(el("div",{class:"cp-active-in"}));bar.insertBefore(active,bar.children[1]||null);
      var paintActive=function(){
        var set=D.getFilters(),parts=[],find=q("#indicator-search"),text=find?find.value.trim():"";limits="";
        K.filterVariables().forEach(function(v){var keys=(set[v]||[]).map(String);if(keys.length)parts.push({name:K.labelOf(v),items:all(".chip[data-filter]").filter(function(c){return c.getAttribute("data-filter")===v&&keys.indexOf(c.getAttribute("data-value"))>=0;}).map(function(c){return{label:(c.getAttribute("title")||c.textContent).trim(),off:function(){c.click();}};})});});
        limits=parts.map(function(p){return p.items.map(function(i){return i.label;}).join(", ");}).join(" \u00b7 ");
        if(text)parts.push({name:"",items:[{label:say("search","Search: {text}",{text:text}),off:function(){find.value="";find.dispatchEvent(new Event("input",{bubbles:true}));}}]});
        /* what a search found stands next to it, because the results are further down the page */
        var found=text?K.panels().filter(function(p){return !p.el.classList.contains("hidden");}):null;
        var now=JSON.stringify([parts,found?found.length:-1]);if(now===toldActive)return;toldActive=now;active.hidden=!parts.length;spoken.textContent=count&&!count.hidden?count.textContent.trim():"";
        var box=active.firstChild;box.replaceChildren(el("span",{class:"cp-active-say"},say("onlyShowing","Showing only")));
        function after(at){return function(){paintActive();measure();var left=all("button:not(.cp-found)",box);(active.hidden||!left.length?button:left[Math.min(at,left.length-1)]).focus({preventScroll:true});};}
        var at=0;parts.forEach(function(p){box.appendChild(el("span",{class:"cp-part"},p.name?el("span",null,p.name):null,p.items.map(function(i){var done=after(at++);return el("button",{type:"button",class:"cp-off","aria-label":say("remove","Remove {name}",{name:i.label}),onclick:function(){i.off();done();}},el("span",null,i.label));})));});
        if(found)box.appendChild(found.length?el("button",{type:"button",class:"cp-found",onclick:function(){K.go(found[0]);}},found.length===1?say("foundOne","1 chart found, go to it"):say("found","{n} charts found, go to the first",{n:D.fmt(found.length,0)})):el("span",{class:"cp-found"},say("foundNone","No chart matches. Try fewer letters or a variable name.")));
        box.appendChild(el("button",{type:"button",class:"cp-clear",onclick:function(){reset.click();after(0)();}},say("clearAll","Clear all")));
      };
      K.onUpdate(paintActive);reset.addEventListener("click",function(){setTimeout(paintActive,0);});var finder=q("#indicator-search");if(finder)finder.addEventListener("input",function(){setTimeout(paintActive,0);});
    }
  }
  function measure(){root.style.setProperty("--cp-bar",Math.round(bar.getBoundingClientRect().height)+"px");}
  if(window.ResizeObserver)new ResizeObserver(measure).observe(bar);measure();
  /* The engine's row of section tabs is not shown: ten names do not fit in one line.
     "All sections" opens the same names as a list, and a click is passed on to the tab itself. */
  if(nav&&strip){
    var tabs=all("a",strip),
        menuButton=el("button",{type:"button",class:"cp-more","aria-expanded":"false","aria-controls":"cp-sections",onclick:function(){openMenu(menu.hidden);}},el("span",null,say("allSections","All sections"))),
        names=el("div",{class:"cp-names"}),menu=el("div",{class:"cp-sections",id:"cp-sections",hidden:true},names);
    nav.appendChild(menuButton);nav.parentNode.insertBefore(menu,nav.nextSibling);
    var entries=tabs.map(function(tab){
      var entry=el("a",{href:tab.getAttribute("href"),onclick:function(event){event.preventDefault();openMenu(false);tab.click();}},(tab.getAttribute("title")||tab.textContent).trim());names.appendChild(entry);return entry;});
    var openMenu=function(show){
      if(show&&button&&button.getAttribute("aria-expanded")==="true")button.click();   /* one at a time: the list would open below the filters */
      menu.hidden=!show;menuButton.setAttribute("aria-expanded",show?"true":"false");if(!show)return;
      put(menu,"--room",Math.max(200,window.innerHeight-bar.getBoundingClientRect().bottom-10)+"px");
      tabs.forEach(function(tab,i){if(tab.classList.contains("active"))entries[i].setAttribute("aria-current","true");else entries[i].removeAttribute("aria-current");});
    };
    document.addEventListener("click",function(event){if(!menu.hidden&&!menu.contains(event.target)&&!menuButton.contains(event.target))openMenu(false);});
    nav.parentNode.addEventListener("focusout",function(event){var to=event.relatedTarget;if(to&&!menu.contains(to)&&!menuButton.contains(to))openMenu(false);});
    bar.addEventListener("keydown",function(event){if(event.key==="Escape"&&!menu.hidden){openMenu(false);menuButton.focus();}});
  }
  /* line icons come from the style sheet in place of the typed signs; every button keeps its aria-label and title */
  all(".panel-customize,.panel-export,.controls-chevron,.chevron,.map-chevron,.searchbox .icon").forEach(function(node){node.textContent="";});

  /* ---- 4 order: figures, messages, and closed rows for everything else ----
     First the three short lists, the table and the map, then all sections, then
     the quality notes; each is one row until the reader opens it. The engine keeps details.story for its sections
     (a search hides those without a hit), so the rows added here have a class of their own. */
  var folds=[];
  function closedRow(title,more,node){
    var row=el("details",{class:"cp-fold"},el("summary",null,el("span",null,el("span",{class:"sec-title"},title),more?el("span",{class:"sec-meta"},more):null),el("span",{class:"chevron","aria-hidden":"true"})));
    row.appendChild(node);folds.push(row);return row;
  }
  var first=q("details.story"),flag=q(".flagbox"),map=q("#spatial-map"),table=q("#summary-profile"),footer=q(".footer"),messages=q(".messages"),glance=C.glance;
  if(messages&&figures&&main)main.insertBefore(messages,(one.parentNode?one:figures).nextSibling);
  if(first){
    var intro=el("div",{class:"cp-intro"},el("h2",null,say("bySection","All questions, by section")));before(intro,first);before(q("#no-results"),first);if(actions)intro.appendChild(actions);
    if(glance)before(closedRow(say("glance","What stands out"),C.cards.map(function(card){return card.title;}).join(" \u00b7 "),glance),intro);
    if(table)before(closedRow((q("h2",table)||table).textContent.trim(),"",table),intro);
    if(map)before(map,intro);
    if(flag)first.parentNode.insertBefore(flag,K.sections()[K.sections().length-1].el.nextSibling);
    /* the reader opens what interests them; a page of one section, and a section named in the address, start open */
    if(K.sections().length>1)K.sections().forEach(function(s){if("#"+s.id!==location.hash)s.el.open=false;});
    closeAgain();
  }
  /* A search opens every section with a hit, and the first letter finds something in all of them. When
     the search is taken off, the sections are open or closed as they were, except the one being read. */
  function closeAgain(){
    var find=q("#indicator-search"),rest=null;if(!find)return;
    function now(){return K.sections().map(function(s){return s.el.open;});}
    var reading=null,card=null,top=0;
    function look(){   /* before the engine brings the hidden questions back and moves the page: the section and the question in the middle of the window */
      reading=card=null;if(!rest)return;var middle=window.innerHeight/2,near=1/0;
      K.sections().forEach(function(s){var r=s.el.getBoundingClientRect();if(!s.el.open||!r.height||r.top>=middle||r.bottom<=middle)return;reading=s.el;
        s.panels.forEach(function(p){var b=p.el.getBoundingClientRect(),far=Math.max(b.top-middle,middle-b.bottom,0);if(b.height&&far<near){near=far;card=p.el;}});});
      if(card)top=card.getBoundingClientRect().top;
    }
    function restore(){
      if(find.value.trim()||!rest)return;var was=rest;rest=null;
      K.sections().forEach(function(s,i){if(s.el!==reading)s.el.open=was[i];});
      place();if(card)window.scrollBy({top:card.getBoundingClientRect().top-top,behavior:"instant"});reading=card=null;
    }
    var start=now();K.onUpdate(function(){if(find.value.trim()&&!rest)rest=start;});   /* a copied link can carry a search */
    document.addEventListener("input",function(event){if(event.target!==find)return;look();if(find.value.trim()&&!rest)rest=now();},true);
    document.addEventListener("click",function(event){if(reset&&reset.contains(event.target))look();},true);
    ["#expand-all","#collapse-all"].forEach(function(id){var button=q(id);if(button)button.addEventListener("click",function(){setTimeout(function(){if(rest)rest=now();},0);});});   /* the reader's own wish stays */
    document.addEventListener("input",function(event){if(event.target===find)restore();});
    if(reset)reset.addEventListener("click",function(){setTimeout(restore,0);});
  }
  if(footer&&main){   /* small print: the sharing note, what the file holds, and the engine's own lines */
    var foot=el("div",{class:"cp-foot"}),print=el("div",{class:"cp-small"},[usual?notice:null,C.kpis&&C.kpis!==figures?C.kpis:null,badge&&!badge.classList.contains("sim")&&!badge.hasAttribute("data-weight-mode-label")?badge:null].filter(Boolean));
    main.parentNode.insertBefore(foot,main.nextSibling);if(print.firstChild)foot.appendChild(print);foot.appendChild(footer);
  }

  /* ---- 5 the lists: bars that move from where they were, and a thin line for all interviews ---- */
  var was={};
  function paintLists(){
    if(!glance)return;var on=filtered(),thin=say("thinAll","Thin line: all interviews, without filters");
    all(".gl-card",glance).forEach(function(card){
      var name=card.getAttribute("data-card"),foot=q(".gl-foot",card);
      if(name==="yes"&&on&&foot&&foot.textContent.indexOf(thin)<0)foot.textContent+=" "+thin+".";
      all(".gl-row",card).forEach(function(row){
        var item=row.surveyeItem||{},id=name+"|"+item.id,barNode=q(".gl-bar",row),fill=barNode&&q("i",barNode);if(!fill)return;
        var now=fill.style.getPropertyValue("--v");put(fill,"--was",was[id]||"0%");was[id]=now;
        if(name==="yes"&&on){var s=item.variable&&allYes(item.variable);
          if(s&&s.value!==null){put(barNode,"--all",s.value.toFixed(2)+"%");barNode.setAttribute("data-all","");}}
      });
    });
  }
  var pickBox=q(".gl-pick");if(pickBox)pickBox.addEventListener("change",function(){setTimeout(paintLists,0);});

  /* the table: the names of the groups filter. The engine writes the table again after a click, so the keyboard goes back to the same name */
  var goBack=null;
  function paintTable(){
    var grid=q("#summary-profile-table");if(!grid||!CONFIG.table||!CONFIG.table.by)return;
    var tb=CONFIG.table.by,levels=K.composition(tb).map(function(level){return level.key;});
    all("tbody tr",grid).forEach(function(r,i){
      if(r.classList.contains("profile-total"))return;var name=q("th",r),key=levels[i];if(key===undefined||q(".cp-place",name))return;
      name.replaceChildren(groupName(tb,key,name.textContent,function(){goBack=key;}));
    });
    if(goBack!==null){var again=all("button.cp-place",grid).filter(function(b){return b.getAttribute("data-key")===goBack;})[0];goBack=null;if(again)again.focus({preventScroll:true});}
  }

  /* ---- 6 a section: one row of charts, the yes/no board, then the other charts ---- */
  var boards=[];
  /* the page shortens long questions and filter names; there is room to print them whole */
  all(".panel-title,.chip").forEach(function(title){var whole=title.getAttribute("title");if(whole&&/(\u2026|\.\.\.)$/.test(title.textContent.trim())&&whole.length>=title.textContent.trim().length)title.textContent=whole;});
  K.sections().forEach(function(section){
    var grid=q(".grid",section.el);if(!grid)return;
    section.panels.forEach(function(p){p.at=section.panels.indexOf(p);if(!p.el.hasAttribute("data-row")){
      if(/^(hist|discrete|bar|multibar|donut|date)$/.test(p.kind)){p.el.setAttribute("data-cell","");var name=q(".varbadge",p.el),line=q(".panel-meta",p.el);if(name&&line)line.appendChild(name);}}});
    var rows=section.panels.filter(function(p){return p.el.hasAttribute("data-row");}),title=q(".rows-title",grid);
    if(!rows.length){   /* no list of yes/no questions that explains the thin line: the line gets its own key above the bar charts */
      if(section.panels.some(function(p){return p.kind==="bar"||p.kind==="multibar";}))before(el("p",{class:"cp-legend cp-when cp-barkey"},el("span",{class:"cp-thin"},say("thinAll","Thin line: all interviews, without filters"))),grid);
      return;}
    var board={section:section,rows:rows,sorted:false,back:el("div",{class:"cp-board","aria-hidden":"true"}),head:el("div",{class:"cp-board-head"})},yes=rows.some(function(p){return p.kind==="yesno";});
    var legend=el("div",{class:"cp-legend"},el("span",{class:"cp-yn"},yes?[el("span",{class:"cp-yes"},"" +yesWord(rows)),el("span",{class:"cp-no"},""+noWord(rows)),el("span",{class:"cp-other"},say("otherAnswers","Other answers"))]:null),el("span",{class:"cp-regions"}),el("span",{class:"cp-thin cp-when"},say("thinAll","Thin line: all interviews, without filters")));
    if(title)board.head.appendChild(title);board.head.appendChild(legend);board.tools=el("div",{class:"cp-board-tools"});board.head.appendChild(board.tools);
    if(yes&&by&&K.groups(by).list.length>1){board.split=el("button",{type:"button",class:"cp-switch",role:"switch","aria-checked":"false",onclick:function(){setSplit(!split);}},el("i",{"aria-hidden":"true"}),el("span",null,splitWords()));board.tools.appendChild(board.split);}
    if(rows.filter(function(p){return p.kind==="yesno";}).length>3){
      var sort=el("div",{class:"cp-sort",role:"group","aria-label":say("order","Order")});
      [["order",say("asAsked","As asked"),false],["sorted",say("highest","Highest first"),true]].forEach(function(o){sort.appendChild(el("button",{type:"button","aria-pressed":o[2]?"false":"true",onclick:function(){
        board.sorted=o[2];all("button",sort).forEach(function(b){b.setAttribute("aria-pressed",(b===this)?"true":"false");},this);glide(board);}},o[1]));});
      board.tools.appendChild(sort);
    }
    grid.insertBefore(board.head,grid.firstChild);grid.insertBefore(board.back,grid.firstChild);boards.push(board);section.board=board;
    if(board.split)section.el.addEventListener("toggle",function(){if(split&&section.el.open)paintSplit();});
  });
  /* "Split by": every yes/no bar also shows where each group stands */
  var split=false,splitting=null;
  function setSplit(on){split=on;body.toggleAttribute("data-cp-split",on);boards.forEach(function(b){if(b.split)b.split.setAttribute("aria-checked",on?"true":"false");});if(on)paintSplit();}
  function paintSplit(){
    if(splitting)splitting.cancelled=true;var work=[];
    boards.forEach(function(b){
      if(!b.split||!b.section.el.open)return;q(".cp-regions",b.head).replaceChildren.apply(q(".cp-regions",b.head),K.groups(by).list.map(function(g){return el("span",{style:{"--c":tone(by,g.key)}},g.label);}).concat(fewer(K.groups(by))||[]));
      b.rows.forEach(function(p){if(p.kind==="yesno")work.push(p);});});
    splitting=K.slices(work,function(p){
      var c=K.compare(p,by),wrap=q(".chartwrap",p.el),ok=c&&c.type==="share"&&c.lo;if(!p.dots){p.dots=el("div",{class:"cp-dots","aria-hidden":"true"});p.ends=el("p",{class:"cp-ends"});wrap.appendChild(p.dots);wrap.parentNode.insertBefore(p.ends,wrap.nextSibling);p.spots=K.table();}
      p.dots.hidden=p.ends.hidden=!ok;if(!ok)return;
      var seen=K.table(),room=900/(wrap.clientWidth||230),lanes=[-99,-99,-99],full=c.groups.filter(function(g){return !g.small&&g.value!==null;});
      full.slice().sort(function(a,b){return a.value-b.value;}).forEach(function(g){
        var dot=p.spots[g.key]||(p.spots[g.key]=p.dots.appendChild(el("i",{style:{"--c":tone(by,g.key),"--at":"0%"}})));seen[g.key]=1;
        /* three lanes: the first with 9 pixels to the last dot in it, otherwise the one where that dot is furthest away */
        var lane=lanes.map(function(last){return g.value-last>=room;}).indexOf(true);if(lane<0)lane=lanes.indexOf(Math.min.apply(null,lanes));lanes[lane]=g.value;put(dot,"--dy",[0,-7,7][lane]+"px");
        put(dot,"--at",g.value.toFixed(2)+"%");dot.title=g.label+" "+D.pct(g.value);dot.toggleAttribute("data-on",g.selected);});
      Object.keys(p.spots).forEach(function(k){if(!seen[k]){p.spots[k].remove();delete p.spots[k];}});
      p.ends.replaceChildren.apply(p.ends,(D.pct(c.hi.value)===D.pct(c.lo.value)?[c.lo]:[c.lo,c.hi]).map(function(end){   /* two groups at the same share are both named, more are counted */
        var share=D.pct(end.value),level=full.filter(function(g){return D.pct(g.value)===share;}),many=level.length>2;
        return el("span",null,many?say("nGroups","{n} groups",{n:level.length})+" "+share:level.map(function(g){return el("span",{style:{"--c":tone(by,g.key)}},g.label+" "+share);}));}).concat(el("span",{class:"sr-only"},c.byLabel+": "+full.map(function(g){return g.label+" "+D.pct(g.value);}).join(", "))));
    });
  }
  function wordOf(rows,which){for(var i=0;i<rows.length;i++){var m=META[rows[i].variable]||{},k=(m[which]||[])[0];if(k!==undefined&&rows[i].kind==="yesno")return D.labelFor(rows[i].variable,k);}return"";}
  function yesWord(rows){return wordOf(rows,"affirmative")||D.tr("yes","Yes");}
  function noWord(rows){return wordOf(rows,"negative")||D.tr("no","No");}
  function glide(board){   /* rows travel to their new place, so the eye can follow */
    var old=board.rows.map(function(p){return p.el.getBoundingClientRect();});place();if(still)return;
    board.rows.forEach(function(p,i){var now=p.el.getBoundingClientRect(),dx=old[i].left-now.left,dy=old[i].top-now.top;if((dx||dy)&&p.el.animate)p.el.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],{duration:420,easing:"cubic-bezier(.2,.7,.2,1)"});});
  }
  var paper=false;   /* true while the page is being printed, see section 10 */
  function place(){
    if(!body.hasAttribute("data-surveye-finish"))return;   /* the look was taken off, see section 0 */
    var w=window.innerWidth,most=paper?2:w<700?1:w<1120||body.getAttribute("data-density")==="comfortable"?2:3,halves=w>=1000&&!paper?2:1,data=K.rows();
    K.sections().forEach(function(section){
      var line=1,order=1,shown=section.panels.filter(function(p){return !p.el.classList.contains("hidden");}),
          rows=shown.filter(function(p){return p.el.hasAttribute("data-row");}),charts=shown.filter(function(p){return !p.el.hasAttribute("data-row");}),board=section.board,groups=[],run=[],tracks=[];
      function full(p){return p.kind==="family"||p.kind==="comparison"||p.el.getAttribute("data-panel-width")==="full";}
      function flush(){var i=0,left=run.length;while(left>0){var size=most===3&&left===4?2:Math.min(most,left);groups.push(run.slice(i,i+size));i+=size;left-=size;}run=[];}
      charts.forEach(function(p){p.el.setAttribute("data-paper",full(p)?"wide":"half");if(full(p)){flush();groups.push([p]);}else run.push(p);});flush();
      function lay(group){
        group.forEach(function(p,i){var span=6/group.length;p.el.style.gridColumn=(1+i*span)+" / span "+span;p.el.style.gridRow=line+" / span "+(p.el.hasAttribute("data-cell")?4:1);p.el.style.order=order++;});
        var cells=group.some(function(p){return p.el.hasAttribute("data-cell");});line+=cells?4:1;
        /* title, small print and tabs take their own height; whatever a tall neighbour adds goes to the charts */
        tracks.push(cells?"repeat(3,minmax(min-content,0px)) auto":"auto");}
      var lead=rows.length&&shown[0]&&!shown[0].el.hasAttribute("data-row")&&groups.length?1:0;if(lead)lay(groups[0]);
      if(board){
        board.back.hidden=board.head.hidden=!rows.length;
        if(rows.length){
          var yes=rows.filter(function(p){return p.kind==="yesno";}),rest=rows.filter(function(p){return p.kind!=="yesno";});
          if(board.sorted)yes=yes.map(function(p){var s=K.yesShare(p.variable,data);return{p:p,v:s&&s.value!==null?s.value:-1};}).sort(function(a,b){return b.v-a.v||a.p.at-b.p.at;}).map(function(x){return x.p;});
          var listed=yes.concat(rest),two=listed.length>1?halves:1,odd=two===2&&listed.length%2===1,half=Math.floor(listed.length/two);
          board.back.style.gridRow=line+" / span "+(half+(odd?2:1));board.head.style.gridRow=""+line;board.head.style.order=order;board.back.style.order=order++;line++;tracks.push("auto");
          listed.forEach(function(p,i){var col=Math.floor(i/half),r=i%half,wide=odd&&i===listed.length-1;if(wide){col=0;r=half;}p.el.style.gridColumn=two===1||wide?"1 / -1":(col?"4 / span 3":"1 / span 3");p.el.style.gridRow=""+(line+r);p.el.style.order=order++;
            p.el.toggleAttribute("data-top",r===0);p.el.toggleAttribute("data-end",odd?wide:r===half-1);p.el.toggleAttribute("data-right",col===1);p.el.toggleAttribute("data-wide",wide);});
          line+=half+(odd?1:0);tracks.push("repeat("+(half+(odd?1:0))+",auto)");
        }
      }
      groups.slice(lead).forEach(lay);var grid=q(".grid",section.el);if(grid)grid.style.gridTemplateRows=tracks.join(" ");
      section.rowsOf=groups;levelTitles(section);
    });
  }
  /* Cards side by side have their charts at one height. Where one title is shorter
     than its neighbour's, the small print stays under its own title (--lift), and a
     chart without the two tabs starts right after the small print (--meta). */
  var SUBGRID=!!(window.CSS&&CSS.supports&&CSS.supports("(grid-template-rows:subgrid)"));   /* without it each card is a plain column, see the style sheet */
  function levelTitles(section){
    if(!section.el.open||paper||!section.rowsOf||!SUBGRID)return;
    var sizes=section.rowsOf.map(function(group){return group.map(function(p){var t=q(".panel-title",p.el),m=q(".panel-meta",p.el);return{p:p,title:t?t.offsetHeight:0,meta:m&&/^(bar|multibar|donut)$/.test(p.kind)?m.scrollHeight:0};});});
    sizes.forEach(function(group){var most=Math.max.apply(null,group.map(function(x){return x.title;}));
      group.forEach(function(x){put(x.p.el,"--lift",most>x.title&&x.title?(x.title-most)+"px":null);if(x.meta)put(x.p.el,"--meta",x.meta+"px");});});
  }
  var unlevel=[];
  function levelSoon(node){   /* the engine writes "valid n" under a title only when it draws the chart */
    K.sections().forEach(function(section){if(section.el.contains(node)&&unlevel.indexOf(section)<0)unlevel.push(section);});
    if(unlevel.length===1)requestAnimationFrame(function(){unlevel.splice(0).forEach(levelTitles);});
  }
  K.sections().forEach(function(section){section.el.addEventListener("toggle",function(){levelTitles(section);});});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){K.sections().forEach(levelTitles);});
  K.sections().forEach(function(section){var grid=q(".grid",section.el);if(grid)new MutationObserver(place).observe(grid,{attributes:true,attributeFilter:["data-row-pattern"]});});
  var wait=false;window.addEventListener("resize",function(){if(wait)return;wait=true;requestAnimationFrame(function(){wait=false;place();});});
  place();
  function paintRows(){
    var on=filtered();body.toggleAttribute("data-cp-filtered",on);
    K.panels("yesno").forEach(function(p){var s=on?allYes(p.variable):null,w=q(".chartwrap",p.el);if(!w)return;put(w,"--all",s&&s.value!==null?s.value.toFixed(2)+"%":null);w.toggleAttribute("data-all",!!(s&&s.value!==null));});
    if(boards.some(function(b){return b.sorted;}))place();if(split)paintSplit();
  }
  function paintPressed(){
    var set=D.getFilters();all("button.cp-place[data-by]").forEach(function(n){n.setAttribute("aria-pressed",(set[n.getAttribute("data-by")]||[]).map(String).indexOf(n.getAttribute("data-key"))>=0?"true":"false");});
  }
  /* the answer already printed large is not repeated in the small line under the bar */
  K.panels("yesno").concat(K.panels("completion")).forEach(function(p){
    var box=q(".chart-summary",p.el);if(!box||!p.el.hasAttribute("data-row"))return;
    function mark(){var lead=q(".summary-lead span",box),name=lead&&lead.textContent;all(".summary-part",box).forEach(function(part){var label=q("span",part);part.classList.toggle("is-lead",!!label&&label.textContent===name);});}
    new MutationObserver(mark).observe(box,{childList:true,characterData:true,subtree:true});mark();
  });
  /* a comparison: the count of variables stands in front of their names */
  all(".panel>.group-vars").forEach(function(names){var n=q(".varbadge",names.parentNode);if(n)names.insertBefore(n,names.firstChild);});

  K.onUpdate(function(reason){if(reason!=="mode"){noteChoice();paintFigures();paintOne();paintLists();paintTable();paintRows();}paintPressed();});

  /* the choice of groups in a copied link; the engine writes the address again after a search and before it copies */
  [["#indicator-search","input"],["#copy-view","click"]].forEach(function(x){if(q(x[0]))q(x[0]).addEventListener(x[1],noteChoice);});
  setBy(viewNow().c);

  /* ---- 7 the customise window ----
     The engine opens it under the button, on top of the chart it changes. Here
     it moves beside the card when there is room, so the reader sees the change. */
  new MutationObserver(function(changes){changes.forEach(function(change){[].forEach.call(change.addedNodes,function(box){
    if(!box.classList||!box.classList.contains("chart-popover"))return;
    var panel=all(".panel").filter(function(p){var c=q("canvas.chart",p);return c&&D.panelKey(c)===box.getAttribute("data-variable");})[0];if(!panel)return;
    var card=panel.getBoundingClientRect(),wide=document.documentElement.clientWidth,own=box.offsetWidth+12,left=null;
    if(card.right+own<=wide)left=card.right+12;else if(card.left-own>=0)left=card.left-own;
    if(left!==null){box.style.left=left+window.scrollX+"px";box.style.top=Math.max(measureBar()+12,Math.min(card.top,window.innerHeight-box.offsetHeight-12))+window.scrollY+"px";}
    /* the engine shows its own blue until a colour is chosen; show the one the chart has */
    var colour=q("input[type=color]",box),clear=q(".popover-clear",box);
    function current(){var chart=Chart.getChart(q("canvas.chart",panel)),set=chart&&chart.data.datasets[0],c=set&&[].concat(set.backgroundColor)[0];return typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c)?c:K.cssVar("--chart-blue");}
    if(colour&&colour.value==="#009fda")colour.value=current();
    if(colour&&clear)clear.addEventListener("click",function(){setTimeout(function(){colour.value=current();},0);});
    if(panel.contains(document.activeElement)&&q("input,select",box)&&document.activeElement.matches(":focus-visible"))q("input,select",box).focus({preventScroll:true});
  });});}).observe(body,{childList:true});
  function measureBar(){return bar.getBoundingClientRect().bottom>0?bar.getBoundingClientRect().bottom:0;}

  /* ---- 8 charts ---- */
  if(typeof Chart==="undefined")return;
  /* The edges of bars and the numbers of an axis stand on multiples of a step. exact()
     prints as many decimals as that step needs, at least the engine's two: with steps
     of 0.0025 it prints 0.0225 and not 0.02. */
  function exact(v,step){
    var size=Math.abs(v),unit=size>=1e9?1e9:size>=1e6?1e6:1,digits=2;
    if(step>0)while(digits<10){var part=step/unit*Math.pow(10,digits);if(Math.abs(part-Math.round(part))<1e-6)break;digits++;}
    return unit===1&&(digits>2||size>=1e4&&step%1)?(+v.toFixed(digits)).toLocaleString(Chart.defaults.locale,{maximumFractionDigits:digits}):D.fmt(v,digits);
  }
  /* "900.00M" as "900M", for the axis and the last bar */
  function brief(v,step){return exact(v,step).replace(/(\.\d*?)0+(?=[MB]$)/,"$1").replace(/\.(?=[MB]$)/,"");}
  /* The compact page of the engine shows seven answers at most and adds the rest up
     as "Other". Here there is room for as many as maxcategories() allows (12 unless
     the command says otherwise). Same rule, same shares, only a later cut. With
     confidence intervals the engine draws the chart, so there its own cut stays. */
  function wholeList(variable,multi){
    var most=Math.max(2,+CONFIG.maxCategories||12),cat=D.categorical(variable,K.rows(),multi),meta=META[variable]||{};if(!(cat.total>0))return null;if(CONFIG.showCI&&CONFIG.density!=="comfortable")most=Math.min(most,7);
    var list=cat.keys.map(function(key){return{key:key,label:D.labelFor(variable,key),count:cat.counts[key]||0,raw:cat.raw[key]||0};});
    if(!(meta.order&&meta.order.length))list.sort(function(a,b){return b.count-a.count;});
    if(list.length>most){
      var kept=list.slice().sort(function(a,b){return b.count-a.count;}).slice(0,most-1),rest=list.filter(function(x){return kept.indexOf(x)<0;}),sum={count:0,raw:0};
      if(multi){var out=K.table();rest.forEach(function(x){out[x.key]=1;});cat.respondents.forEach(function(r){if(r.keys.some(function(k){return out[k];})){sum.count+=r.w;sum.raw++;}});}
      else rest.forEach(function(x){sum.count+=x.count;sum.raw+=x.raw;});
      list=list.filter(function(x){return kept.indexOf(x)>=0;});list.push({key:null,label:(multi?D.tr("anyOtherResponse","Any other response"):D.tr("other","Other"))+" ("+D.localNumber(rest.length)+" "+(multi?D.tr("options","options"):D.tr("categories","categories"))+")",count:sum.count,raw:sum.raw,other:true});
    }
    list.forEach(function(x){x.share=100*x.count/cat.total;x.pale=x.other||(meta.special||[]).indexOf(x.key)>=0;});return list;
  }
  /* pale stripes for the last bar, which collects everything above */
  function striped(colour){
    var tile=document.createElement("canvas"),pen=tile.getContext("2d");tile.width=tile.height=8;pen.fillStyle=colour;pen.fillRect(0,0,8,8);
    pen.strokeStyle=K.cssVar("--card");pen.lineWidth=2.2;pen.beginPath();[-8,0,8].forEach(function(x){pen.moveTo(x-1,9);pen.lineTo(x+9,-1);});pen.stroke();return pen.createPattern(tile,"repeat");
  }
  /* A distribution: a long tail is gathered (K.longTail says when), and the numbers
     on the axis are round and never touch each other. */
  function distribution(chart,kind,variable){
    var o=chart.config.options,scale=o.scales&&o.scales.x,set=chart.config.data.datasets[0];if(!scale||scale.type!=="linear"||!set)return;
    var points=D.numericValues(variable,K.rows()),whole=points.every(function(p){return p.value%1===0;}),plan=K.longTail(points,whole),low=scale.min,high=scale.max,every=0;   /* in USD a count of amounts is not whole any more; every: the step between two numbers on the axis */
    if(plan){
      var colour=set.backgroundColor,tail=plan.tail;chart.$tail=plan;low=plan.from;high=plan.to+plan.step*1.6;scale.min=low;scale.max=high;
      set.data=plan.bins.concat(tail);set.backgroundColor=plan.bins.map(function(){return colour;}).concat(typeof colour==="string"?striped(colour):colour);set.hoverBackgroundColor=set.backgroundColor;
      set.barPercentage=.93;set.categoryPercentage=1;delete set.maxBarThickness;
      var code=D.currencyCode(variable),money=function(v,step){return(code?code+" ":"")+exact(v,step===undefined?plan.step:step);};
      o.plugins.tooltip.callbacks.title=function(items){var b=items[0].raw;return b.tail?say("aboveTo","{value} or more, up to {max}",{value:money(b.lower),max:money(b.upper,b.upper<1e6?plan.step:0)}):whole&&plan.step===1?money(b.lower):whole&&kind==="discrete"?money(b.lower)+"\u2013"+money(b.upper-1):say("below","{low} to under {high}",{low:money(b.lower),high:money(b.upper)});};
    }
    var words=plan?say("above","{value} or more",{value:brief(plan.tail.lower,plan.step)}):"";
    scale.ticks.callback=function(v){return plan&&v===plan.tail.x?words:brief(v,every);};scale.ticks.autoSkip=false;delete scale.ticks.stepSize;
    scale.afterBuildTicks=function(axis){
      var face="400 13px",range=axis.max-axis.min,end=plan?plan.tail.x:null,wide=axis.width||chart.width-70,
          over=plan?Math.max(0,width(words,face)/2-(axis.max-end)*wide/range):0,   /* half of "1,800 or more" stands beside the axis, and Chart.js shortens the axis for it only later */
          room=Math.min(wide,chart.width-(chart.scales.y?chart.scales.y.width:0)-over),top=plan?plan.to:axis.max,first=whole&&!plan&&axis.min%1?Math.ceil(axis.min):axis.min,list=[],step=0,perUnit=room/range;
      for(var tries=(top-first)/9,k=0;k<14;k++,tries=step*1.01){   /* the closest round step at which the numbers keep their distance */
        step=K.niceStep(tries,whole);list=[];for(var v=Math.ceil(first/step-1e-9)*step,n=0;v<=top+step*1e-9&&n<200;v+=step,n++)list.push(Math.abs(v)<step*1e-9?0:+v.toPrecision(12));
        var space=function(t){return width(brief(t,step),face);};every=step;
        if(plan)list=list.filter(function(t){return(end-t)*perUnit>(width(words,face)+space(t))/2+10;});
        var ok=list.every(function(t,i){return!i||(t-list[i-1])*perUnit>=(space(t)+space(list[i-1]))/2+12;});if(ok&&list.length<9)break;}
      axis.ticks=(plan?list.concat(end):list).map(function(t){return{value:t};});};
  }
  function thin(hex){var n=parseInt(hex.slice(1),16);return"rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+",0.9)";}
  function recolour(set,from,to){
    var a=K.cssVar(from),b=K.cssVar(to),swap=function(c){return c===a||c===thin(a)?b:c;};
    set.backgroundColor=Array.isArray(set.backgroundColor)?set.backgroundColor.map(swap):swap(set.backgroundColor);
  }
  var probe=document.createElement("canvas").getContext("2d"),FONT=getComputedStyle(body).fontFamily;   /* follows typography() */
  function width(text,face){probe.font=face+" "+FONT;return probe.measureText(text).width;}
  function fold(text,most,size){var out=[],line="",words=[],face="400 "+(size||13)+"px";
    text.split(/\s+/).forEach(function(word){if(width(word,face)<=most)words.push(word);else words.push.apply(words,word.replace(/-(?=[^-]{3})/g,"- ").split(" "));});   /* a word wider than the column breaks at its hyphen */
    words.forEach(function(word){var next=line?line+" "+word:word;if(line&&width(next,face)>most){out.push(line);line=word;}else line=next;});if(line)out.push(line);return out;}
  /* The height of one row, the same for all rows of a chart: enough for every two names
     that stand one above the other, and for the first and the last one. One long name
     between short ones uses their free room, so it does not stretch the whole chart. */
  function rowHeight(names,size){
    var line=(size||13)*1.2+.4,need=0,last=names.length-1;
    names.forEach(function(name,i){var n=name.length;need=Math.max(need,i?(n+names[i-1].length)/2*line+10:0,i&&i<last?0:n*line+6);});return Math.ceil(need);
  }
  /* The height of a chart. Where the reader has changed the chart the engine writes a
     height on its box; the names then get at least the room they need. */
  function setHeight(room,need){
    if(!room.classList.contains("chartwrap--custom")){room.style.setProperty("--chart-height",need+"px");return;}
    var now=parseFloat(room.style.height)||0;if(now!==room.surveyeMade)room.surveyeAsked=now;
    room.surveyeMade=Math.max(room.surveyeAsked,need);room.style.height=room.surveyeMade+"px";
  }
  /* the room the names beside a grouped chart get */
  function beside(wide){return wide<520?Math.max(110,wide*.4):Math.min(300,wide*.3);}
  /* the room for the numbers at the end of the rows */
  function widest(texts){return Math.ceil(Math.max.apply(null,texts.map(function(t){return width(t,"700 14px");}).concat([36])))+12;}
  /* the height of the key above a chart */
  function keyHeight(sets,wide){var rows=1,used=0;sets.forEach(function(set){var w=width(""+(set.label||""),"400 12.5px")+32;if(used&&used+w>wide){rows++;used=0;}used+=w;});return rows*28+20;}
  var allShares=memo(function(key){   /* shares over all interviews, by answer code */
    var multi=key.charAt(0)==="m",variable=key.slice(2),cat=D.categorical(variable,DATA,multi),out=K.table();cat.keys.forEach(function(k){if(cat.total>0)out[k]=100*(cat.counts[k]||0)/cat.total;});return out;});
  /* the small window at the pointer, in the colours of the page; a bar keeps its colour under the pointer */
  var tips=Chart.defaults.plugins.tooltip;tips.backgroundColor=function(){return K.cssVar("--tip");};tips.titleColor=tips.bodyColor=tips.footerColor=function(){return K.cssVar("--tip-ink");};
  tips.padding=10;tips.cornerRadius=6;tips.caretSize=5;tips.boxPadding=4;tips.titleFont={size:13,weight:"bold"};tips.bodyFont={size:12.5};
  Chart.defaults.hoverBackgroundColor=function(context,options){return options.backgroundColor;};
  K.skin({size:12.5,value:13,weight:700,font:FONT,tickColor:"--muted",chart:function(chart){
    var data=chart.config.data,o=chart.config.options||{},scales=o.scales||{},plugins=o.plugins||{},sets=data.datasets||[],
        kind=chart.canvas.getAttribute("data-kind"),variable=chart.canvas.getAttribute("data-variable"),room=chart.canvas.parentNode,labels=chart.$kitLabels,rtl=K.rtl,
        card=chart.canvas.closest(".panel"),custom=room.classList.contains("chartwrap--custom"),strip=(kind==="yesno"||kind==="completion")&&chart.config.type==="bar"&&!labels;
    levelSoon(room);
    /* what the reader changed: a taller chart needs a taller card, and the thin line and
       the dots of a yes/no row fit only on the plain strip */
    card.toggleAttribute("data-taller",custom);room.toggleAttribute("data-changed",card.hasAttribute("data-row")&&!strip);
    if(!still)o.animation={duration:500,easing:"easeOutCubic"};
    if(plugins.legend&&plugins.legend.labels){
      var l=plugins.legend.labels;l.boxWidth=10;l.boxHeight=10;l.usePointStyle=true;l.pointStyle="rectRounded";l.padding=14;l.color=function(){return K.cssVar("--ink");};
    }
    if(chart.config.type==="doughnut"){o.cutout="62%";if(!room.classList.contains("chartwrap--custom"))room.style.setProperty("--chart-height","230px");return;}
    if(chart.config.type!=="bar")return;
    if(plugins.legend){plugins.legend.position="top";plugins.legend.align="start";}
    if(strip){   /* one solid strip */
      if(kind==="completion"){sets.forEach(function(set){recolour(set,"--chart-green","--chart-navy");recolour(set,"--chart-special","--chart-binary-no");});
        all(".summary-part i",chart.canvas.closest(".panel")).forEach(function(dot,i){if(sets[i])dot.style.backgroundColor=sets[i].backgroundColor;});}
      if(plugins.tooltip){   /* a 20 px canvas cuts its own tooltip off, so the same words stand above the bar */
        var tip=q(".cp-tip",room)||room.appendChild(el("span",{class:"cp-tip","aria-hidden":"true"}));tip.hidden=true;plugins.tooltip.enabled=false;
        plugins.tooltip.external=function(context){var t=context.tooltip,words=[].concat.apply([],(t.body||[]).map(function(b){return b.lines;})).join(", ");tip.hidden=!t.opacity||!words;tip.textContent=words;put(tip,"--at",Math.round(Math.max(60,Math.min(chart.width-60,t.caretX||0)))+"px");};
      }
      var shown=sets.filter(function(set){return set.data[0]>0;});
      sets.forEach(function(set){var a=set===shown[0]?3:0,b=set===shown[shown.length-1]?3:0,s=rtl?b:a,e=rtl?a:b;
        set.barThickness=custom?Math.round((parseFloat(room.style.height)||56)/4):14;set.borderWidth=0;set.borderRadius={topLeft:s,bottomLeft:s,topRight:e,bottomRight:e};});
      return;
    }
    if(o.indexAxis==="y"){
      if(scales.y&&scales.y.ticks){scales.y.ticks.color=function(){return K.cssVar("--ink");};scales.y.ticks.crossAlign="far";scales.y.ticks.padding=8;}
      var stacked=scales.y&&scales.y.stacked;
      sets.forEach(function(set){recolour(set,"--chart-blue","--chart-blue");set.borderWidth=0;set.maxBarThickness=stacked?18:14;if(set.barThickness)set.barThickness=18;set.borderRadius=stacked?0:3;});
      if(labels&&labels.id==="barValueLabels"){
        /* medians: the reader split a number question by group in the customise window. The bars are amounts then, not shares */
        var medians=!!labels.texts,multi=kind==="multibar"||(META[variable]||{}).multi===true,list=medians?null:wholeList(variable,multi);
        if(list&&list.length>(data.labels||[]).length){
          var special=K.cssVar("--chart-special"),usual=(sets[0].backgroundColor||[]).filter(function(c){return c!==special;})[0]||K.cssVar("--chart-blue");
          data.labels=list.map(function(x){return x.label;});sets[0].data=list.map(function(x){return x.share;});sets[0].backgroundColor=list.map(function(x){return x.pale?special:usual;});
          plugins.tooltip.callbacks={title:function(items){return data.labels[items[0].dataIndex];},label:function(c){return" "+D.pct(c.parsed.x)+" ("+D.tr("rawN","raw n")+"="+D.localNumber(list[c.dataIndex].raw)+")";}};
        }
        var keys=list?list.map(function(x){return x.key;}):null;   /* the answer code of each bar: two answers can have the same words */
        /* the engine rounds these medians to one decimal or none ("2M"); written as in the headline figures. The small window reads the same list */
        if(medians)sets[0].data.forEach(function(v,i){if(v!==null&&isFinite(v))labels.texts[i]=D.metricFmt(variable,v,2);});
        /* names on the card's left edge, a pale track to 100%, the share at the right-hand end */
        var letters=scales.y&&scales.y.ticks&&scales.y.ticks.font&&scales.y.ticks.font.size||13,texts=(sets[0]?sets[0].data:[]).map(function(v,i){return medians?""+(labels.texts[i]||""):D.pct(+v||0);}),value=labels.hidden?0:widest(texts),
            half,names,wide;
        /* long names get more room, up to two thirds, but only where that makes the chart shorter or saves a line */
        var fit=chart.$fit=function(across){
        half=0;names=[];wide=0;var least=1e9,deep=99,single=(data.labels||[]).length>8?29:34;
        [.5,.58,.66].forEach(function(part){
          var most=Math.max(84,(across-value)*part),tried=(data.labels||[]).map(function(name){return fold([].concat(name).join(" "),most,letters);}),lines=Math.max.apply(null,[1].concat(tried.map(function(l){return l.length;}))),high=Math.max(single,rowHeight(tried,letters));
          if(high<least||high===least&&lines<deep){half=most;names=tried;deep=lines;least=high;}});
        names.forEach(function(l){l.forEach(function(t){wide=Math.max(wide,width(t,"400 "+letters+"px"));});});
        setHeight(room,names.length*least);};
        fit(room.clientWidth);
        chart.$kitLabels=null;chart.$track={texts:texts,keys:keys,multi:multi,variable:variable,hidden:labels.hidden,bare:medians};
        o.layout={padding:rtl?{left:value}:{right:value}};
        if(scales.x){
          var amounts=medians?sets[0].data.map(Number):[],low=Math.min.apply(null,[0].concat(amounts));
          scales.x.min=low;scales.x.max=medians?Math.max.apply(null,[0].concat(amounts))||(low<0?0:1):100;scales.x.display=false;}
        if(scales.y&&scales.y.ticks){var y=scales.y;y.ticks.font={size:letters};y.ticks.callback=function(v){return names[v]||this.getLabelForValue(v);};y.afterFit=function(axis){axis.width=Math.ceil(Math.min(wide,half))+14;axis.paddingTop=axis.paddingBottom=0;};}
      }
      var members=(chart.canvas.getAttribute("data-members")||"").split(/\s+/).filter(Boolean),whole=members.length>0&&members.length===(data.labels||[]).length,named=null,rows=(data.labels||[]).length;
      if((kind==="family"||kind==="comparison")&&scales.y){
        scales.y.afterFit=function(axis){axis.paddingTop=axis.paddingBottom=0;};
        /* whole questions where the engine has two short lines */
        var of=D.panelKey(chart.canvas),record=(kind==="family"?CONFIG.families:CONFIG.comparisons)[of]||{};
        named=function(i,wide){var name=members[i],own=record.labels&&!Array.isArray(record.labels)&&record.labels[name];return fold(own||K.labelOf(name),beside(wide)).concat(name);};
        if(whole)scales.y.ticks.callback=function(v){return members[v]===undefined?this.getLabelForValue(v):named(v,chart.width);};
        if(kind==="comparison")sets.forEach(function(set,i){var key=D.profileLevels(record.by,DATA).filter(function(k){return D.labelFor(record.by,k)===set.label;})[0],at=key===undefined?-1:K.groupIndex(record.by,key);set.order=at<0?100+i:at+1;});   /* groups in questionnaire order */
      }
      if(labels&&labels.id==="familyPrimaryValueLabels"){
        /* one stacked bar for each question of a grouped card, or for each group the reader compares by */
        var type=scales.y.ticks.font&&scales.y.ticks.font.size||13;
        if(kind!=="family"){named=function(i,wide){return fold([].concat(data.labels[i]).join(" "),beside(wide),type);};
          scales.y.afterFit=function(axis){axis.paddingTop=axis.paddingBottom=0;};scales.y.ticks.callback=function(v){return named(v,chart.width);};}
        chart.$fit=function(wide){
          var need=kind==="family"?46:30;if(kind!=="family"||whole)need=Math.max(need,rowHeight((data.labels||[]).map(function(name,i){return named(i,wide);}),type));
          setHeight(room,rows*need+keyHeight(sets,wide));};
        chart.$fit(room.clientWidth||600);
        /* yes/no: the yes share stands at the end of the row, as on the rows of the yes/no
           list, so that a small share is printed too. Other questions keep the number in its part of the bar. */
        var first=(labels.indexes||[])[0],isYes=function(v){return((META[v]||{}).affirmative||[]).length>0;},plainYes=first>=0&&labels.indexes.every(function(i){return i===first;})&&(kind==="family"?members.every(isYes):kind==="yesno"||kind==="completion");
        if(plainYes&&!labels.hidden){
          var ends=sets[first].data.map(function(v,i){return sets.some(function(set){return set.data[i]>0;})?D.pct(+v||0):"\u2013";}),end=widest(ends);
          chart.$kitLabels=null;chart.$track={texts:ends,keys:null,bare:true};o.layout={padding:rtl?{left:end}:{right:end}};
        }else sets.forEach(function(set){recolour(set,"--chart-blue","--blue-deep");});   /* white numbers can be read on it */
      }
      if(labels&&labels.id==="groupedValueLabels"){sets.forEach(function(set){set.categoryPercentage=.8;set.barPercentage=.82;set.maxBarThickness=14;});
        /* the axis leaves room for "100%" behind the longest bar, and a long question gets the height it needs */
        var across=scales.x,comfortable=sets.length*19+18,fitGroups=chart.$fit=function(wide){
          if(across&&!(across.max<=100))across.max=Math.round(100*(1+60/Math.max(80,wide-beside(wide)-16)));
          var need=whole?rowHeight(members.map(function(name,i){return named(i,wide);}))+4:0;
          setHeight(room,rows*Math.max(comfortable,need)+30);};
        fitGroups(room.clientWidth||600);}
    }else sets.forEach(function(set){recolour(set,"--chart-purple","--chart-navy");set.borderRadius={topLeft:3,topRight:3};if(kind==="hist")set.barPercentage=.93;else if(kind==="discrete")set.maxBarThickness=30;});
    if((kind==="hist"||kind==="discrete")&&chart.config.type==="bar"&&o.indexAxis!=="y")distribution(chart,kind,variable);
    if(plugins.threeSdGuide){chart.$guide=plugins.threeSdGuide;plugins.threeSdGuide=false;if(kind==="hist"||kind==="discrete")chart.$median=K.median(variable,K.rows());chart.$behind=kind==="discrete";}
  }});
  /* ---- 9 the picture of a chart ----
     The engine's button copies the chart as it stands on the screen, in small and
     in another typeface. This draws the same chart again in the size of the
     picture, and adds what the page is limited to, because a picture travels
     without the page. If anything goes wrong the engine's own picture is made. */
  function picture(panel){
    var canvas=q("canvas.chart",panel);D.ensureBuilt(canvas);var chart=Chart.getChart(canvas);if(!chart)return false;
    var kind=canvas.getAttribute("data-kind"),SCALE=2,edge=28,full=kind==="comparison"||kind==="family",width=full?1000:760,inner=width-2*edge,
        thin=chart.config.type==="bar"&&(kind==="yesno"||kind==="completion")&&(chart.data.labels||[]).length===1,ratio=chart.options.devicePixelRatio,
        shownHigh=chart.height,high=thin?22:chart.config.type==="doughnut"?300:kind==="hist"||kind==="discrete"||kind==="date"?Math.max(280,shownHigh):Math.max(60,shownHigh);
    var page=document.createElement("canvas"),pen=page.getContext("2d"),rows=[],y=edge,x=K.rtl?width-edge:edge,family=Chart.defaults.font.family,ink=K.cssVar("--ink"),grey=K.cssVar("--muted");
    function lines(text,font){pen.font=font;var out=[],line="";(""+text).split(/\s+/).forEach(function(word){var next=line?line+" "+word:word;if(line&&pen.measureText(next).width>inner){out.push(line);line=word;}else line=next;});if(line)out.push(line);return out;}
    function write(text,weight,size,step,colour,gap){var font=weight+" "+size+"px "+family;if(!text)return;y+=gap||0;lines(text,font).forEach(function(line){y+=step;rows.push({text:line,font:font,colour:colour,y:y});});}
    var name=q(".panel-title",panel),badge=q(".varbadge",panel),stat=q(".panel-stat",panel),said=stat?stat.textContent.trim():"",code=badge?badge.textContent.trim():"";
    write(name?name.textContent.trim():"",700,20,26,K.cssVar("--navy"));
    write([said.indexOf(code)===0?"":code,said].filter(Boolean).join(" \u00b7 "),400,13,20,grey,2);y+=18;
    var top=y;y+=high;
    if(kind==="yesno"||kind==="completion"){   /* the two answers under the strip */
      var parts=all(".summary-part",panel).map(function(part){return{colour:q("i",part)?q("i",part).style.backgroundColor:"",name:q("span",part)?q("span",part).textContent.trim():"",value:q("b",part)?q("b",part).textContent.trim():""};});
      if(parts.length&&thin){y+=30;rows.push({parts:parts,y:y});}}
    var stash=chart.$surveye,names=stash&&stash.labels||[];   /* names the chart had to shorten are written out */
    if(stash&&stash.kind==="donut")names.forEach(function(label,i){y+=i?22:26;rows.push({parts:[{colour:stash.colors[i],name:label,value:D.pct(stash.shares[i]||0)}],y:y});});
    if(chart.$track&&chart.$track.keys&&filtered())write(say("thinAll","Thin line: all interviews, without filters"),400,13,20,grey,8);
    write([document.title.trim(),CONFIG.weighted?(D.weightsActive()?D.tr("weightedEstimates","Weighted estimates"):D.tr("unweightedEstimates","Unweighted estimates")):"",new Date().toLocaleDateString(CONFIG.locale||undefined)].filter(Boolean).join(" \u00b7 "),400,12.5,18,grey,16);
    if(limits)write(say("onlyShowing","Showing only")+": "+limits,600,12.5,18,ink,2);
    page.width=width*SCALE;page.height=Math.ceil(y+edge)*SCALE;pen.scale(SCALE,SCALE);pen.fillStyle=K.cssVar("--card");pen.fillRect(0,0,width,y+edge);
    /* the chart itself, drawn once in the new size and then put back */
    var legend=stash&&stash.kind==="donut"&&chart.options.plugins.legend,hadLegend=legend&&legend.display;
    try{
      if(legend)legend.display=false;canvas.style.maxWidth="none";chart.stop();chart.options.devicePixelRatio=SCALE;chart.resize(inner,high);chart.stop();chart.update("none");chart.draw();
      pen.drawImage(canvas,edge,top,inner,high);
    }finally{if(legend)legend.display=hadLegend;canvas.style.maxWidth="";chart.options.devicePixelRatio=ratio;if(chart.$fit)chart.$fit(canvas.parentNode.clientWidth);chart.resize();chart.update("none");}   /* $fit: the box still had the height for the wide picture */
    pen.direction=K.rtl?"rtl":"ltr";pen.textAlign=K.rtl?"right":"left";pen.textBaseline="alphabetic";
    rows.forEach(function(row){
      if(row.text){pen.font=row.font;pen.fillStyle=row.colour;pen.fillText(row.text,x,row.y);return;}
      var at=x,way=K.rtl?-1:1;row.parts.forEach(function(part){
        pen.fillStyle=part.colour||grey;pen.fillRect(K.rtl?at-11:at,row.y-10,11,11);at+=way*18;pen.fillStyle=ink;
        pen.font="400 14px "+family;pen.fillText(part.name,at,row.y);at+=way*(pen.measureText(part.name).width+7);pen.font="700 14px "+family;pen.fillText(part.value,at,row.y);at+=way*(pen.measureText(part.value).width+26);});});
    var link=el("a",{href:page.toDataURL("image/png"),download:(D.panelKey(canvas).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"chart")+".png"});
    body.appendChild(link);link.click();link.remove();return true;
  }
  document.addEventListener("click",function(event){
    var button=event.target.closest&&event.target.closest("[data-export-chart]"),panel=button&&button.closest(".panel");if(!panel)return;
    try{if(picture(panel))event.stopPropagation();}catch(problem){console.warn("Capital: the plain chart picture is used instead",problem);}
  },true);

  /* the median as a strong line, and the engine's "Mean + 3 SD" as a fine dotted one. Where every
     value has its own bar the line stands behind the bars, so none is cut in two. */
  function guide(chart){
    var g=chart.$guide,s=chart.$median,ctx=chart.ctx,area=chart.chartArea;if(!g||!area)return;
    var scale=chart.scales.x,most=chart.$tail?chart.$tail.to:scale.max,end=null,font=Chart.defaults.font.family;
    function text(words,x,weight,tone,avoid){
      ctx.font=weight+" 12.5px "+font;var w=ctx.measureText(words).width,left=Math.max(area.left-(chart.width>500?0:26),Math.min(chart.width-w-1,x-w/2));
      if(avoid&&left<avoid[1]+12&&left+w>avoid[0]-12){if(avoid[1]+12+w<=chart.width-1)left=avoid[1]+12;else return null;}
      ctx.fillStyle=tone;ctx.textBaseline="bottom";ctx.textAlign="left";ctx.direction=K.rtl?"rtl":"ltr";ctx.fillText(words,left,area.top-7);return[left,left+w];}
    ctx.save();
    if(s!==null&&isFinite(s)&&s>=scale.min&&s<=most){
      var m=Math.round(scale.getPixelForValue(s));
      ctx.lineCap="butt";ctx.strokeStyle=K.cssVar("--card");ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(m,area.top-3);ctx.lineTo(m,area.bottom);ctx.stroke();
      ctx.strokeStyle=K.cssVar("--mark");ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(m,area.top-3);ctx.lineTo(m,area.bottom);ctx.stroke();
      end=text(D.tr("median","Median").replace(/^./,function(c){return c.toUpperCase();})+" "+D.metricFmt(g.variable||"",s,2),m,700,K.cssVar("--ink"));
    }
    var value=+g.mean+3*+g.sd;
    if(isFinite(value)&&+g.sd>0&&value>+g.minimum&&value<Math.min(+g.maximum,most)){
      var x=Math.round(scale.getPixelForValue(value))+.5;ctx.strokeStyle=K.cssVar("--chart-stone");ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(x,area.top-3);ctx.lineTo(x,area.bottom);ctx.stroke();ctx.setLineDash([]);
      text(D.tr("meanPlusThreeSd","Mean + 3 SD")+" "+D.metricFmt(g.variable||"",value,2),x,400,K.cssVar("--muted"),end);
    }
    ctx.restore();
  }
  var marks={id:"capitalMarks",resize:function(chart,change){if(chart.$fit&&change.size.width>0)chart.$fit(change.size.width);},beforeDraw:function(chart){
    chart.ctx.direction="ltr";   /* as on the screen; without it the printed page turns "47.5%" round on Arabic pages */
  },afterLayout:function(chart){
    var key=chart.legend,o=key&&key.options;if(key&&!K.rtl&&o&&o.display!==false&&o.align==="start"&&o.position==="top")key.left-=12;
  },beforeDatasetsDraw:function(chart){
    if(chart.$guide&&chart.$behind)guide(chart);
    if(!chart.$track||chart.$track.bare)return;var ctx=chart.ctx,area=chart.chartArea;ctx.save();ctx.fillStyle=K.cssVar("--track");   /* bare: amounts have no 100% */
    (chart.getDatasetMeta(0).data||[]).forEach(function(b){ctx.beginPath();ctx[ctx.roundRect?"roundRect":"rect"](area.left,b.y-b.height/2,area.right-area.left,b.height,3);ctx.fill();});ctx.restore();
  },afterDatasetsDraw:function(chart){
    if(chart.$track){
      var t=chart.$track,c=chart.ctx,a=chart.chartArea,every=t.keys&&filtered()?allShares((t.multi?"m:":"s:")+t.variable):null;c.save();
      c.font="700 14px "+Chart.defaults.font.family;c.textBaseline="middle";c.direction="ltr";c.textAlign=K.rtl?"left":"right";
      (chart.getDatasetMeta(0).data||[]).forEach(function(b,i){
        c.fillStyle=K.cssVar("--navy");if(!t.hidden)c.fillText(t.texts[i],K.rtl?0:chart.width,b.y+1);
        var v=every&&t.keys[i]!==null?every[t.keys[i]]:null;if(v===null||v===undefined)return;var x=Math.round(chart.scales.x.getPixelForValue(v)),y=b.y-b.height/2-3,h=b.height+6;
        c.fillStyle=K.cssVar("--card");c.fillRect(x-2.5,y,6,h);c.fillStyle=K.cssVar("--mark");c.fillRect(x-1,y,3,h);});
      c.restore();return;
    }
    if(chart.$guide&&!chart.$behind)guide(chart);
  }};
  Object.keys(marks).forEach(function(name){if(name!=="id")marks[name]=K.safe(marks[name]);});Chart.register(marks);

  /* ---- 10 paper ----
     Before printing: light colours (through the engine's own button, the reader's
     choice is put back afterwards), two charts a row, and every chart drawn once
     more in the width it has on A4. The first part runs before the engine opens
     all sections and draws their charts, the second part after it. */
  var scrolled=0,A4={half:397,wide:843,row:260},wasDark=false,choice=null,notes=q("details.flagbox"),notesOpen=false,
      limited=el("p",{class:"cp-printed"});
  if(band)band.appendChild(limited);
  function switchMode(){var button=q("#theme-toggle");if(button)button.click();}
  window.addEventListener("beforeprint",K.safe(function(){
    if(paper)return;paper=true;scrolled=window.scrollY;var find=q("#indicator-search"),text=find?find.value.trim():"";
    limited.textContent=[limits?say("onlyShowing","Showing only")+": "+limits:"",text?say("search","Search: {text}",{text:text}):""].filter(Boolean).join(" \u00b7 ");
    wasDark=K.isDark();if(wasDark){try{choice=localStorage.getItem("surveye-theme-mode");}catch(ignore){choice=null;}switchMode();}
    folds.forEach(function(row){row.$open=row.open;row.open=true;});if(notes){notesOpen=notes.open;notes.open=true;}
    body.setAttribute("data-cp-paper","open");place();
  }));
  function drawForPaper(){
    var list=all(".panel:not(.hidden) canvas.chart").map(function(canvas){
      var chart=Chart.getChart(canvas),panel=canvas.closest(".panel"),room=canvas.parentNode,row=panel.hasAttribute("data-row"),custom=room.classList.contains("chartwrap--custom");if(!chart)return null;
      var across=row?(custom?A4.wide:A4.row):A4[panel.getAttribute("data-paper")]||A4.half;if(chart.$fit)chart.$fit(across);
      return{chart:chart,panel:panel,room:room,across:across,high:row&&!custom?20:custom?parseFloat(room.style.height)||230:chart.config.type==="bar"&&chart.options.indexAxis!=="y"?180:parseFloat(room.style.getPropertyValue("--chart-height"))||230};
    }).filter(Boolean);
    K.sections().forEach(function(s){if(s.board){s.board.title=s.board.head.cloneNode(true);s.board.title.removeAttribute("style");}});   /* the heading of the yes/no list stays with its first question */
    K.sections().forEach(function(s){var first=s.panels.filter(function(p){return p.el.hasAttribute("data-row")&&!p.el.classList.contains("hidden");}).sort(function(a,b){return a.el.style.order-b.el.style.order;})[0];if(first&&s.board){first.el.appendChild(s.board.title);first.el.setAttribute("data-paper-first","");}});
    K.sections().forEach(function(s,i){   /* the room a heading needs under it: the first row, a chart and its title */
      var top=list.filter(function(x){return s.el.contains(x.room);}).sort(function(a,b){return a.panel.style.order-b.panel.style.order;}),row=!top.length||top[0].panel.hasAttribute("data-row"),
          keep=row?90:Math.max(top[0].high,top[1]&&!top[1].panel.hasAttribute("data-row")?top[1].high:0)+(top[0].across===A4.wide?130:95);
      put(s.el,"--keep",keep+"px");if(!i&&q(".cp-intro"))put(q(".cp-intro"),"--keep",keep+80+"px");});
    list.forEach(function(x){put(x.room,"--paper-w",x.across+"px");put(x.room,"--paper-h",x.high+"px");});body.setAttribute("data-cp-paper","drawn");
    list.forEach(function(x){var chart=x.chart;chart.$screen=chart.options.devicePixelRatio;chart.stop();chart.options.devicePixelRatio=2;chart.resize(x.across,x.high);chart.stop();chart.update("none");chart.draw();});
  }
  function drawForScreen(){
    paper=false;body.removeAttribute("data-cp-paper");K.sections().forEach(function(s){if(s.board&&s.board.title){s.board.title.remove();s.panels.forEach(function(p){p.el.removeAttribute("data-paper-first");});}});folds.forEach(function(row){if("$open" in row)row.open=row.$open;delete row.$open;});if(notes)notes.open=notesOpen;place();
    all("canvas.chart").forEach(function(canvas){var chart=Chart.getChart(canvas);put(canvas.parentNode,"--paper-w",null);put(canvas.parentNode,"--paper-h",null);if(!chart||!("$screen" in chart))return;chart.options.devicePixelRatio=chart.$screen;delete chart.$screen;var room=canvas.parentNode.clientWidth;if(!room)return;if(chart.$fit)chart.$fit(room);chart.resize();});
    window.dispatchEvent(new Event("resize"));   /* the open map takes its full width again */
    if(wasDark){wasDark=false;switchMode();try{if(choice===null)localStorage.removeItem("surveye-theme-mode");else localStorage.setItem("surveye-theme-mode",choice);}catch(ignore){}}
    if(window.scrollY!==scrolled)window.scrollTo({top:scrolled,behavior:"instant"});
  }
  function listen(){window.addEventListener("beforeprint",K.safe(drawForPaper));window.addEventListener("afterprint",K.safe(drawForScreen));}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",listen);else listen();
});