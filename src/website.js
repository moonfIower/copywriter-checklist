'use strict';
const a=require('./analyzer');
const blank=s=>s.replace(/[^\n]/g,' ');
const fields={title_tag:'title_tag',meta_description:'meta_description',meta_desc:'meta_description',url:'url',slug:'slug',website:'site_url',site_url:'site_url',keywords:'keywords'};
const label=s=>s.replace(/[*_`]/g,' ').trim().toLowerCase().replace(/[\s-]+/g,'_');
const decode=s=>s.replace(/<br\s*\/?\s*>/gi,'\n').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/&#124;|&vert;/gi,'|').trim();
const phrases=s=>[...new Set(decode(s).split(/[\n;]+/).map(v=>v.replace(/^\s*[-*+]\s+/,'').trim()).filter(Boolean))];
const original=(doc,n)=>doc.originalOffset?.(n)??n;
function websitePages(doc){
 if(doc.error)return [];
 const visible=a.visibleSource(doc.body).split('\n'),headings=a.parseBody(a.visibleSource(doc.body)).headings,starts=headings.filter(h=>h.level===1),lines=doc.body.split('\n'),offsets=[];let at=doc.offset||0;
 for(const line of lines){offsets.push(at);at+=line.length+1;}
 return starts.map((h,index)=>{
  const end=starts[index+1]?.line??lines.length,raw=lines.slice(h.line,end),masked=[blank(raw[0]),...raw.slice(1)],meta={copywriter:true,content_type:'webpage'},locations={},metadataSpans=[],issues=[],seen=new Set();let inKeywords=false,table=false;
  const read=(key,value,lineNo,start)=>{if(seen.has(key)){issues.push(`Duplicate ${key}.`);return;}seen.add(key);const text=decode(value);meta[key]=key==='keywords'?phrases(text):text.replace(/\n/g,' ');locations[key]={label:key,from:offsets[lineNo],to:offsets[lineNo]+lines[lineNo].length};if(['title_tag','meta_description','url','slug','site_url'].includes(key))metadataSpans.push({from:offsets[lineNo]+start,to:offsets[lineNo]+start+value.length});};
  // Page metadata belongs between its label H1 and first content heading.
  for(let n=h.line+1;n<end;n++){
   const line=lines[n];if(line.trim()&&!visible[n]?.trim())continue;if(headings.some(x=>x.line===n))break;
   if(!line.trim()){inKeywords=false;table=false;continue;}
   if(/^\s*\|/.test(line)){
    const cells=a.tableCells(line),key=fields[label(cells[0]||'')];
    if(key){table=true;for(let back=n;back>h.line&&/^\s*\|/.test(lines[back]);back--)masked[back-h.line]=blank(lines[back]);if(cells.length!==2){issues.push(`Invalid ${key} table row. Escape title pipes as \\|.`);continue;}const firstPipe=line.indexOf('|'),second=line.indexOf('|',firstPipe+1);read(key,cells[1],n,second+1+line.slice(second+1).search(/\S/));if(metadataSpans.at(-1)?.from>=offsets[n]&&metadataSpans.at(-1)?.from<=offsets[n]+line.length)metadataSpans.at(-1).to=offsets[n]+(line.lastIndexOf('|')>second?line.lastIndexOf('|'):line.length);}
    else if(table&&cells.every(c=>/^:?-+:?$/.test(c.replace(/\s/g,''))))masked[n-h.line]=blank(line);
    continue;
   }
   const match=line.match(/^\s*(?:\*\*|__)?(Title[ _-]*Tag|Meta[ _-]*(?:Description|Desc)|URL|Slug|Website|Site[ _-]*URL|Keywords)(?:\*\*|__)?\s*:\s*(?:\*\*|__)?\s*(.*?)\s*$/i);
   if(match){const key=fields[label(match[1])];read(key,match[2],n,line.lastIndexOf(match[2]));masked[n-h.line]=blank(line);inKeywords=key==='keywords';continue;}
   if(inKeywords&&/^\s*[-*+]\s+/.test(line)){meta.keywords.push(...phrases(line));masked[n-h.line]=blank(line);continue;}
   inKeywords=false;
  }
  if(meta.url){const url=a.pageUrl(meta.url);meta.site_url=url?.origin||'';meta.slug=url?.slug||'';meta.page_url=url?.url||'';meta.page_path=url?.path||'';if(!url)issues.push('Enter a valid URL.');locations.slug=locations.url;}
  else if(meta.site_url&&!/^[a-z]+:\/\//i.test(meta.site_url))meta.site_url='https://'+meta.site_url;
  meta.keywords=[...new Set(meta.keywords||[])];meta.primary_keyword=meta.keywords.slice(0,1);meta.secondary_keywords=meta.keywords.slice(1);
  for(let n=1;n<masked.length;n++){const heading=headings.find(x=>x.line===h.line+n);if(heading){const match=masked[n].match(/^( {0,3})(#{2,6})\s/);if(match)masked[n]=match[1]+' '+masked[n].slice(match[1].length+1);else issues.push('Use # headings for website pages and their content.');}}
  return {id:h.text.toLowerCase()+':'+index,name:h.text,line:h.line,from:original(doc,offsets[h.line]),to:original(doc,offsets[h.line]+lines[h.line].length),body:masked.join('\n'),offset:offsets[h.line],meta,metadataSpans,metadataLocations:locations,issues};
 });
}
function websiteKeywords(doc,pages){
 const result=[];for(const kind of ['primary','secondary','local','topical']){
  const list=a.keywordList(doc,kind==='primary'?'primary_keyword':kind+'_keywords');
  if(kind==='primary')list.push(...pages.flatMap(p=>p.meta.primary_keyword));if(kind==='secondary')list.push(...pages.flatMap(p=>p.meta.secondary_keywords));
  const seen=new Set();for(const phrase of list){const key=phrase.toLowerCase();if(!seen.has(key)){seen.add(key);result.push({phrase,kind});}}
 }return result;
}
function websiteKeywordRanges(doc,pages=websitePages(doc)){
 const configured=websiteKeywords(doc,pages),source=doc.source||'',candidates=[];
 for(const page of pages){const text=a.visibleSource(page.body).replace(/[*_~]/g,' ');for(const k of configured){for(const r of a.ranges(text,k.phrase))candidates.push({...r,from:page.offset+r.from,to:page.offset+r.to,kind:k.kind,phrase:k.phrase});for(const span of page.metadataSpans)for(const r of a.ranges(source.slice(span.from,span.to),k.phrase))candidates.push({from:span.from+r.from,to:span.from+r.to,kind:k.kind,phrase:k.phrase});}}
 return candidates;
}
function analyzeWebsite(doc,options={}){
 if(doc.error)return {error:doc.error};
 const config=a.settingsWithDefaults(options.settings),pages=websitePages(doc),siteOrigin=a.pageUrl(doc.meta.url||doc.meta.site_url||'')?.origin||pages.map(p=>p.meta.site_url).find(Boolean)||'',pageChecks=[],configured=websiteKeywords(doc,[]),found=websiteKeywordRanges(doc,pages);
 for(const page of pages){
  if(!page.meta.site_url&&siteOrigin)page.meta.site_url=siteOrigin;
  const r=a.analyze({meta:page.meta,body:page.body,offset:page.offset,source:doc.source,prepared:true,metadataLocations:page.metadataLocations,originalOffset:doc.originalOffset},options);page.total=r.total;page.preview=r.preview;page.images=r.images;
  page.checks=r.checks.filter(c=>c.group!=='Keywords');
  const hasPrimary=page.meta.primary_keyword.length>0;
  for(const c of page.checks){
   if(!hasPrimary&&['Title tag','Meta description','H1 heading','Lede'].includes(c.label)){
    const value={'Title tag':page.meta.title_tag||'','Meta description':page.meta.meta_description||'','H1 heading':r.body.headings.find(h=>h.level===1)?.text||'','Lede':r.body.lede}[c.label],key={'Title tag':'title','Meta description':'meta','H1 heading':'h1','Lede':'lede'}[c.label];
    c.status=a.rangeStatus(Array.from(value).length,config.ranges[key],!!value);c.detail=value?`${Array.from(value).length} characters`:c.label==='H1 heading'?'H1 missing':'Missing';c.target=`${config.ranges[key][0]}–${config.ranges[key][1]} characters`;
    if(c.label==='H1 heading'&&r.body.headings.filter(h=>h.level===1).length!==1)c.status='review';
   }
   if(c.label==='Heading character counts'){const h2=r.body.headings.filter(h=>h.level===2),statuses=h2.map(h=>a.rangeStatus(h.text.length,config.ranges.h2));c.status=!h2.length?'info':statuses.includes('review')?'review':statuses.includes('near')?'near':'pass';c.detail=[h2.filter(h=>h.text.length<config.ranges.h2[0]).length+' too short',h2.filter(h=>h.text.length>config.ranges.h2[1]).length+' too long'].filter(v=>!v.startsWith('0 ')).join(' · ')||'Within length range';c.target=`${config.ranges.h2[0]}–${config.ranges.h2[1]} characters`;c.issues=[];}
   c.pageId=page.id;
  }
  if(page.issues.length)page.checks.push({group:'Metadata',label:'Page metadata',status:'review',detail:`${page.issues.length} issues`,issues:page.issues,pageId:page.id});
  const pageWordTotal=page.total+page.metadataSpans.reduce((n,span)=>n+a.words((doc.source||'').slice(span.from,span.to)).length,0);
  page.keywords=[];
  for(const [index,phrase]of page.meta.keywords.entries()){
   const kind=index===0?'primary':'secondary',mentions=found.filter(m=>m.kind===kind&&m.phrase.toLowerCase()===phrase.toLowerCase()&&m.from>=page.offset&&m.from<page.offset+page.body.length).map(m=>({label:phrase,from:original(doc,m.from),to:original(doc,m.to)})).sort((a,b)=>a.from-b.from),count=mentions.length,density=pageWordTotal?count/pageWordTotal*100:0;
   const keyword={phrase,kind,mentions,count,density};page.keywords.push(keyword);
   page.checks.push({group:'Keywords',label:kind+': '+phrase,status:count?'pass':'review',detail:count+' mentions · '+Number(density.toFixed(3))+'% density',target:'Mention at least once on this page',keyword,pageId:page.id});
  }
  if(!page.meta.keywords.length)page.checks.push({group:'Keywords',label:'Page keywords',status:'info',scored:false,detail:'No page keywords assigned.'});

  page.score=a.checklistScore(page.checks);pageChecks.push(...page.checks);
 }
 const total=pages.reduce((n,p)=>n+p.total,0),denominator=total+pages.reduce((n,p)=>n+p.metadataSpans.reduce((sum,s)=>sum+a.words((doc.source||'').slice(s.from,s.to)).length,0),0),keywords=[],keywordChecks=[];
 for(const k of configured){const mentions=found.filter(m=>m.kind===k.kind&&m.phrase===k.phrase).map(m=>({label:k.phrase,from:original(doc,m.from),to:original(doc,m.to)})).sort((x,y)=>x.from-y.from),count=mentions.length,density=denominator?count/denominator*100:0;const keyword={...k,count,density,mentions};keywords.push(keyword);keywordChecks.push({group:'Site Keywords',label:`${k.kind}: ${k.phrase}`,status:count&&density<=config.repeatDensity?'pass':'review',detail:`${count} mentions · ${Number(density.toFixed(3))}% density`,target:'Mention at least once across the website',keyword});}
 const checks=[];if(!pages.length)checks.push({group:'Pages',label:'Website pages',status:'review',detail:'Add an H1 for each webpage name, then its metadata and H2 page heading.'});
 const duplicates=new Map();for(const p of pages){for(const key of ['title_tag','page_url']){const value=(p.meta[key]||'').trim().toLowerCase().replace(/\/$/,'');if(!value)continue;const id=key+':'+value;if(duplicates.has(id))checks.push({group:'Pages',label:'Duplicate page metadata',status:'review',detail:`${p.name} and ${duplicates.get(id)} share ${key==='title_tag'?'a title tag':'a URL'}.`,locations:[{label:p.name,from:p.from,to:p.to}]});else duplicates.set(id,p.name);}}
 const allChecks=[...checks,...pageChecks,...keywordChecks],overview=pages.map(p=>({group:'Pages',label:p.name,status:p.score.review?'review':p.score.near?'near':'pass',detail:`${p.total} words · ${p.score.pass} pass · ${p.score.near} close · ${p.score.review} review`,scored:false,locations:[{label:p.name,from:p.from,to:p.to}]}));
 return {optedIn:true,website:true,profile:'website',total,pages,checks:[...checks,...overview,...keywordChecks],allChecks,keywords,images:pages.flatMap(p=>p.images.map(image=>({...image,pageId:p.id}))),toc:pages.map(p=>({line:p.line,title:p.name,from:p.from,to:p.to,words:p.total})),metadata:doc.meta,preview:null,score:a.checklistScore(allChecks)};
}
module.exports={websitePages,websiteKeywords,websiteKeywordRanges,analyzeWebsite};
