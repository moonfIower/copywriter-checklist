const {test}=require('node:test'),assert=require('node:assert/strict'),a=require('../src/analyzer'),w=require('../src/website');
const meta={content_type:'website',copywriter:true,primary_keyword:['site care'],secondary_keywords:['rehabilitation'],local_keywords:['Riverton, OH']};
const home=`# Home
| **Title Tag** | Skilled Nursing \\| Riverton Care Center |
|---|---|
| **Meta Description** | Skilled nursing and personalized site care help residents pursue their goals in Riverton, OH. |
| **URL** | riverton.example/ |
| **Keywords** | skilled nursing<br>site care |

## Skilled Nursing for Our Community
Skilled nursing supports daily life in Riverton, OH.

### Daily Support
Site care and rehabilitation support everyday needs.

#### Personalized Goals
A caring team provides support.
`;
const services=`# Services
Title Tag: Rehabilitation Services | Riverton Care Center
Meta Description: Explore rehabilitation services, skilled nursing and personalized support for residents and families.
Slug: /services
Keywords: rehabilitation; wound care

## Rehabilitation Services and Support
Rehabilitation helps residents work toward personal goals.

### Our Services
Wound care is available. [Our home](/)
`;
function run(body=home+'\n'+services,extra={},eol='\n'){const source=('---\ncontent_type: website\n---\n'+body).replace(/\n/g,eol),doc=a.splitDocument(source,()=>({...meta,...extra}));return {source,doc,result:w.analyzeWebsite(doc)};}
test('website splits on H1 page names and shifts actual page headings without moving offsets',()=>{
 const {result}=run();assert.equal(result.pages.length,2);assert.deepEqual(result.pages.map(p=>p.name),['Home','Services']);const page=result.pages[0];assert.ok(page.checks.find(c=>c.label==='H1 heading').detail.includes('✓ primary keyword'));assert.equal(page.checks.find(c=>c.label==='Heading count').detail,'1 H2 headings');assert.equal(page.checks.find(c=>c.label==='Heading hierarchy').status,'pass');assert.deepEqual(page.meta.primary_keyword,['skilled nursing']);assert.deepEqual(page.meta.secondary_keywords,['site care']);assert.equal(result.toc[0].words,page.total);
});
test('page metadata and keyword declarations do not inflate body counts or style checks',()=>{
 const {result}=run();assert.equal(result.pages[0].meta.title_tag,'Skilled Nursing | Riverton Care Center');assert.equal(result.pages[1].meta.slug,'/services');assert.equal(result.pages[0].checks.find(c=>c.label==='Style elements').detail.includes('table'),false);assert.equal(result.total,result.pages.reduce((n,p)=>n+p.total,0));assert.equal(result.keywords.find(k=>k.phrase==='site care').count,2);assert.equal(result.keywords.find(k=>k.phrase==='Riverton, OH').count,2);assert.equal(result.pages[1].checks.filter(c=>c.keyword).every(c=>c.status==='pass'),true);
});
test('site keywords count across pages while page assignments must occur on their own page',()=>{
 const {result}=run(home+'\n'+services.replace('Wound care is available.','Support is available.'),{local_keywords:['Riverton, OH'],primary_keyword:['wound care']});assert.equal(result.pages[1].checks.find(c=>c.keyword?.phrase==='wound care').status,'review');assert.equal(result.pages[1].checks.find(c=>c.keyword?.phrase==='wound care').keyword.count,0);
});
test('missing page keywords do not require the site primary in every page heading or lede',()=>{
 const {result}=run(services.replace('Keywords: rehabilitation; wound care\n',''));assert.equal(result.pages[0].meta.primary_keyword.length,0);assert.equal(result.pages[0].checks.find(c=>c.label==='H1 heading').detail.includes('keyword'),false);assert.equal(result.pages[0].checks.find(c=>c.label==='Lede').detail.includes('keyword'),false);assert.equal(result.pages[0].checks.find(c=>c.label==='Page keywords').status,'info');
});
test('pasted multiline keywords preserve commas and make only the first phrase primary',()=>{
 const {result}=run(services.replace('Keywords: rehabilitation; wound care','**Keywords:**\n- rehabilitation\n- Riverton, OH\n- wound care'));assert.deepEqual(result.pages[0].meta.keywords,['rehabilitation','Riverton, OH','wound care']);
});
test('fences and comments cannot create pages, metadata or keyword mentions',()=>{
 const body=home+'\n```\n# Fake page\nsite care\n```\n\n<!--\n# Fake comment\nsite care\n-->\n'+services;const {result}=run(body);assert.equal(result.pages.length,2);assert.equal(result.keywords.find(k=>k.phrase==='site care').count,2);
});
test('website matches and page findings keep exact original source offsets for LF, CRLF and BOM',()=>{
 for(const eol of ['\n','\r\n']){let {source,doc}=run(undefined,{},eol);if(eol==='\r\n'){source='\uFEFF'+source;doc=a.splitDocument(source,()=>meta);}const r=w.analyzeWebsite(doc);for(const k of r.keywords)for(const m of k.mentions)assert.ok(a.ranges(source.slice(m.from,m.to),k.phrase).length,k.phrase);for(const page of r.pages){assert.ok(source.slice(page.from,page.to).startsWith('# '));for(const c of page.checks)for(const loc of c.locations||[])assert.ok(loc.from>=page.from&&loc.to<=source.length);}}
});
test('website metadata can repeat neither URLs nor title tags without a review',()=>{const {result}=run(home+'\n'+home.replace('# Home','# Other'));assert.ok(result.checks.some(c=>c.label==='Duplicate page metadata'));});
test('an empty website provides a setup finding rather than inventing a page',()=>{const {result}=run('Website plan.');assert.equal(result.pages.length,0);assert.equal(result.checks[0].label,'Website pages');});
test('metadata-like lines in code never override real page metadata',()=>{
 const {result}=run(home.replace('## Skilled Nursing','```\nTitle Tag: Wrong\nKeywords: wrong phrase\n```\n\n## Skilled Nursing'));
 assert.equal(result.pages[0].meta.title_tag,'Skilled Nursing | Riverton Care Center');assert.deepEqual(result.pages[0].meta.keywords,['skilled nursing','site care']);
});
test('website aliases, shared origin and independent page findings work',()=>{
 const {result}=run(home+'\n'+services.replace('Meta Description:','Meta Desc:'));const p=result.pages[1];assert.ok(p.meta.meta_description);assert.equal(p.preview.url,'https://riverton.example/services');
 const first=result.pages[0].checks.find(c=>c.label==='Heading count'),second=p.checks.find(c=>c.label==='Heading count');assert.notEqual(a.rowKey(first,''),a.rowKey(second,''));
});
test('website sync writes counts without inventing a whole-site goal',async()=>{
 const {WordCountSync}=require('../src/support');const file={path:'Site.md',extension:'md'},text='---\ncontent_type: website\n---\n# Home';let fm={content_type:'website'},calls=0;const sync=new WordCountSync({vault:{cachedRead:async()=>text},fileManager:{processFrontMatter:async(_,fn)=>{calls++;fn(fm);}}},{eligible:()=>true,parseYaml:()=>({...fm}),count:()=>100,allowGoal:meta=>meta.content_type!=='website',defaultGoal:()=>900});await sync.flush(file);assert.equal(fm.word_count,100);assert.equal(fm.word_goal,undefined);fm.word_goal=5000;await sync.flush(file);assert.equal(fm.word_goal,5000);assert.equal(calls,1);
});

test('page keyword dropdown has scoped primary and secondary counts with no local or global keyword leakage',()=>{
 const {result}=run();
 for(const page of result.pages){assert.equal(page.keywords.length,2);assert.equal(page.keywords[0].kind,'primary');assert.equal(page.keywords[1].kind,'secondary');for(const keyword of page.keywords)for(const loc of keyword.mentions)assert.ok(loc.from>=page.from);}
 const service=result.pages[1];assert.equal(service.keywords[1].count,1);assert.ok(result.keywords.some(k=>k.kind==='local'));
});

test('Site Keywords includes only note Properties while page assignments remain in their pages',()=>{
 const {result}=run();
 assert.deepEqual(result.keywords.map(k=>k.phrase),['site care','rehabilitation','Riverton, OH']);
 assert.ok(result.checks.filter(c=>c.keyword).every(c=>c.group==='Site Keywords'));
 assert.ok(result.pages[0].keywords.some(k=>k.phrase==='skilled nursing'));
 const empty=run(undefined,{primary_keyword:[],secondary_keywords:[],local_keywords:[],topical_keywords:[]}).result;
 assert.equal(empty.keywords.length,0);assert.ok(empty.pages[0].keywords.length);
});
