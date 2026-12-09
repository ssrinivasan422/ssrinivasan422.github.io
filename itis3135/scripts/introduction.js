// M12 and M13: collect introduction data, display it locally, and export it.
// The default result uses the actual existing introduction as its layout template.
(async function () {
    const form = document.getElementById('intro-form');
    const main = document.querySelector('main');
    const output = document.getElementById('intro-output');
    const textArea = document.getElementById('export-text');
    const formView = Array.from(main.childNodes);
    const parser = new DOMParser();
    const fetchHTML = async (url) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Cannot load ' + url);
        return await response.text();
    };
    try {
        const [originalHTML, footerHTML] = await Promise.all([
            fetchHTML('introduction.html'), fetchHTML('components/footer.html')
        ]);
        const originalDoc = parser.parseFromString(originalHTML, 'text/html');
        const original = originalDoc.querySelector('main');
        const originalFooter = parser.parseFromString(footerHTML, 'text/html').querySelector('footer');
        if (!original || !originalFooter) throw new Error('Introduction or footer template is missing.');
        const clone = (obj) => JSON.parse(JSON.stringify(obj));
        const clean = (str) => String(str || '').replace(/\s+/g, ' ').trim();
        const direct = (el) => {
            if (!el) return '';
            const copy = el.cloneNode(true);
            copy.querySelectorAll('ul,ol').forEach((child) => child.remove());
            return clean(copy.textContent);
        };
        const fields = [
            ['personalBackground','Personal Background',/^personal background\b/i],
            ['professionalBackground','Professional Background',/^professional background\b/i],
            ['academicBackground','Academic Background',/^academic background\b/i],
            ['primaryWorkComputer','Primary Work Computer',/^(primary work computer|primary computer|computer platform|computer)\b/i],
            ['primaryWorkLocation','Primary Work Location',/^(primary work location|primary location|work location)\b/i],
            ['alternateComputerLocation','Alternate Computer Location',/^(alternate computer( and)? location|alternate work location|alternate computer|backup computer|alternate location)\b/i]
        ];
        const findItem = (root, pattern) => Array.from(root.querySelectorAll('li')).find((el) => pattern.test(direct(el)));
        const valueOf = (el) => {
            const txt = direct(el);
            const colon = txt.indexOf(':');
            return colon >= 0 ? txt.slice(colon + 1).trim() : txt;
        };
        const coursePattern = /^courses? (i.m taking|i am taking|i take|currently taking)|^courses?:/i;
        const courseItem = (root) => findItem(root, coursePattern) || Array.from(root.querySelectorAll('li')).find((el) => el.querySelector('ol,ul') && /course/i.test(direct(el)));
        const statementNode = (root) => Array.from(root.querySelectorAll('p')).find((p) => !p.closest('li,figure,blockquote') && !/^acknowledg/i.test(clean(p.textContent)));
        const originalPicture = original.querySelector('figure img') || original.querySelector('img');
        const courseList = courseItem(original)?.querySelector('ol,ul');
        const courseDefaults = Array.from(courseList?.children || []).map((li) => {
            const text = direct(li);
            const match = text.match(/^([A-Za-z]{2,8})\s*[- ]?\s*(\d{3,5}[A-Za-z]?)\s*[:\-–—]?\s*(.*)$/);
            if (!match) return {department:'',courseNumber:'',courseTitle:text,reasonForTaking:''};
            let rest = match[3].trim();
            const titleElement = li.querySelector('strong,b,a');
            const titleText = clean(titleElement?.textContent).replace(/^([A-Za-z]{2,8})\s*[- ]?\s*\d{3,5}[A-Za-z]?\s*[:\-–—]?\s*/, '').replace(/[:\-–—]+$/, '').trim();
            let title = '', reason = '';
            if (titleText && rest.startsWith(titleText)) {
                title = titleText;
                reason = rest.slice(titleText.length).replace(/^\s*[:\-–—]\s*/, '').trim();
            } else {
                const pieces = rest.split(/\s+[-–—]\s+|:\s+/);
                title = pieces.shift() || rest;
                reason = pieces.join(' - ');
            }
            const nested = li.querySelector('ul,ol');
            if (nested && clean(nested.textContent)) reason = clean(nested.textContent);
            return {department:match[1],courseNumber:match[2],courseTitle:title,reasonForTaking:reason || 'Course information from my introduction.'};
        });
        const quoteBlock = original.querySelector('blockquote');
        const quoteText = quoteBlock?.querySelector('p') || quoteBlock;
        const quoteAuthor = quoteBlock?.querySelector('cite,footer') || original.querySelector('cite');
        let extractedQuote = clean(quoteText?.textContent);
        let extractedAuthor = clean(quoteAuthor?.textContent).replace(/^[-–—]\s*/, '');
        if (extractedAuthor && extractedQuote.endsWith(extractedAuthor)) extractedQuote = extractedQuote.slice(0,-extractedAuthor.length).replace(/\s*[-–—]\s*$/, '').trim();
        if (!extractedAuthor) {
            const match = extractedQuote.match(/^(.*)\s+[-–—]\s+(.+)$/);
            if (match) { extractedQuote=match[1]; extractedAuthor=match[2]; }
        }
        const defaults = {
            firstName:'Shruthi', middleName:'', nickname:'', lastName:'Srinivasan',
            acknowledgment:'I understand that this is a public document, and I will not put anything here I would not want anyone to see.',
            acknowledgmentDate:'2026-08-31', prettyNameDivider:'|', adjectives:'Sophisticated', animal:'Swan',
            img: originalPicture?.getAttribute('src') || 'images/shruthi.jpg',
            pictureAlt: originalPicture?.getAttribute('alt') || 'Shruthi Srinivasan',
            caption: clean(original.querySelector('figcaption')?.textContent) || 'My introduction photograph',
            personalInfo: { statement:clean(statementNode(original)?.textContent),
                personalBackground:'I grew up in Cary, North Carolina.',
                professionalBackground:'I have completed two technology internships at Fidelity Investments.',
                academicBackground:'I am a Computer Science student at UNC Charlotte.',
                primaryWorkComputer:'MacBook Pro',primaryWorkLocation:'My apartment',alternateComputerLocation:'Campus library computers'},
            courses:courseDefaults.length ? courseDefaults : [
                {department:'ITIS',courseNumber:'3135',courseTitle:'Front End Web App Development',reasonForTaking:'To learn front end development.'},
                {department:'ITCS',courseNumber:'3162',courseTitle:'Introduction to Data Mining',reasonForTaking:'Required for my concentration.'},
                {department:'ITCS',courseNumber:'4122',courseTitle:'Visual Analytics',reasonForTaking:'For my computer science degree.'},
                {department:'GEOL',courseNumber:'1200L',courseTitle:'Physical Geology Lab',reasonForTaking:'General education requirement.'}],
            quote:extractedQuote || 'Just keep swimming.', quoteAuthor:extractedAuthor || 'Dory',
            funnyItem:valueOf(findItem(original,/^(funny thing|funny item|funny fact|fun fact)\b/i)),
            somethingToShare:valueOf(findItem(original,/^(something (i would like|i.d like|to share)|anything else)\b/i)),
            footerLinks:Array.from(originalFooter.querySelectorAll('nav a')).map((a)=>({label:clean(a.textContent),url:a.getAttribute('href')}))
        };
        fields.forEach(([key,label,pattern]) => {const node=findItem(original,pattern); if(node) defaults.personalInfo[key]=valueOf(node);});
        const ack = Array.from(original.querySelectorAll('p')).find((p)=>/acknowledg/i.test(clean(p.textContent)));
        if (ack) defaults.acknowledgment=clean(ack.textContent);
        const nameHeading = original.querySelector('h6') || original.querySelector('h3');
        if (nameHeading) {
            const match = clean(nameHeading.textContent).match(/^Shruthi Srinivasan\s*(.*?)\s*Sophisticated Swan$/i);
            if (match && match[1]) defaults.prettyNameDivider=match[1];
        }
        if (!defaults.personalInfo.statement) defaults.personalInfo.statement='I am Shruthi Srinivasan, a Computer Science student at UNC Charlotte.';
        // Every input is labeled and populated through its value/defaultValue property.
        function el(tag, txt) { const node=document.createElement(tag); if(txt !== undefined) node.textContent=txt; return node; }
        function input(parent, key, label, val, options={}) {
            const wrapper=el('label',label + (options.optional?' (optional)':''));
            const control=el(options.multiline?'textarea':'input');
            if(!options.multiline) control.type=options.type || 'text';
            control.name=key;
            if(control.type!=='file') {control.defaultValue=val || '';control.value=val || '';control.placeholder=options.placeholder || 'Enter '+label.toLowerCase();}
            else {control.accept='image/*';}
            control.required=!options.optional;
            wrapper.append(control);parent.append(wrapper);return control;
        }
        function fieldset(parent,title){const f=el('fieldset');f.append(el('legend',title));parent.append(f);return f;}
        function button(parent,label,type,handler){const b=el('button',label);b.type=type;if(handler)b.addEventListener('click',handler);parent.append(b);return b;}
        let courseBox, linkBox, courseCounter=0;
        function addCourse(value={department:'',courseNumber:'',courseTitle:'',reasonForTaking:''}) {
            const group=fieldset(courseBox,'Course '+(courseCounter+1));
            group.dataset.course='true';courseCounter++;
            input(group,'department','Department',value.department);
            input(group,'courseNumber','Course Number',value.courseNumber);
            input(group,'courseTitle','Course Name',value.courseTitle);
            input(group,'reasonForTaking','Reason for Taking',value.reasonForTaking,{multiline:true});
            button(group,'Remove Course','button',()=>group.remove());
        }
        function makeForm() {
            form.replaceChildren();courseCounter=0;
            const identity=fieldset(form,'Name and Mascot');
            [['firstName','First Name'],['middleName','Middle Name or Initial',true],['nickname','Nickname or Preferred Name',true],['lastName','Last Name'],['adjectives','Mascot Adjective'],['animal','Mascot Animal'],['prettyNameDivider','Divider']].forEach(([key,label,optional])=>input(identity,key,label,defaults[key],{optional}));
            const acknowledgment=fieldset(form,'Acknowledgment');
            input(acknowledgment,'acknowledgment','Acknowledgment Statement',defaults.acknowledgment,{multiline:true});
            input(acknowledgment,'acknowledgmentDate','Acknowledgment Date',defaults.acknowledgmentDate,{type:'date'});
            const picture=fieldset(form,'Photograph');
            picture.append(el('p','Default image: '+defaults.img+'. Upload an image to replace it.'));
            input(picture,'picture','Choose a Replacement Image','',{type:'file',optional:true});
            input(picture,'pictureAlt','Image Description',defaults.pictureAlt);
            input(picture,'caption','Picture Caption',defaults.caption);
            const info=fieldset(form,'Personal Information');
            input(info,'statement','Personal Statement',defaults.personalInfo.statement,{multiline:true});
            fields.forEach(([key,label])=>input(info,key,label,defaults.personalInfo[key],{multiline:true}));
            courseBox=fieldset(form,'Courses I Am Taking');
            defaults.courses.forEach(addCourse);
            button(form,'Add Course','button',()=>addCourse());
            const more=fieldset(form,'Quote and Other Information');
            input(more,'quote','Quote',defaults.quote,{multiline:true});
            input(more,'quoteAuthor','Quote Author',defaults.quoteAuthor);
            input(more,'funnyItem','Funny Thing',defaults.funnyItem,{optional:true});
            input(more,'somethingToShare','Something I Would Like to Share',defaults.somethingToShare,{optional:true,multiline:true});
            linkBox=fieldset(form,'Footer Links');
            defaults.footerLinks.forEach((link,i)=>{
                const group=fieldset(linkBox,'Link '+(i+1));group.dataset.link='true';
                input(group,'label','Link Label',link.label);
                input(group,'url','Link URL',link.url,{type:'url'});
            });
            button(form,'Submit','submit');button(form,'Reset','reset');
            button(form,'Clear','button',()=>{form.querySelectorAll('input,textarea').forEach((c)=>{c.value='';});output.hidden=true;});
            ['HTML','JSON','XML'].forEach((kind)=>button(form,'Generate '+kind,'button',()=>generate(kind)));
        }
        const read=(root,key)=>root.querySelector(`[name="${key}"]`)?.value.trim() || '';
        function readFile(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}
        async function getData(){
            const data=clone(defaults);
            ['firstName','middleName','nickname','lastName','acknowledgment','acknowledgmentDate','prettyNameDivider','adjectives','animal','pictureAlt','caption','quote','quoteAuthor','funnyItem','somethingToShare'].forEach((key)=>data[key]=read(form,key));
            data.personalInfo.statement=read(form,'statement');
            fields.forEach(([key])=>data.personalInfo[key]=read(form,key));
            data.courses=Array.from(courseBox.querySelectorAll('[data-course]')).map((group)=>Object.fromEntries(['department','courseNumber','courseTitle','reasonForTaking'].map((key)=>[key,read(group,key)])));
            data.footerLinks=Array.from(linkBox.querySelectorAll('[data-link]')).map((group)=>({label:read(group,'label'),url:read(group,'url')}));
            const file=form.querySelector('[name="picture"]').files[0];
            if(file){if(!file.type.startsWith('image/'))throw new Error('Choose an image file.');data.img=await readFile(file);}
            return data;
        }
        const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        function setBullet(node,label,value){
            if(!node)return;
            const strong=el('strong',label+': ');node.replaceChildren(strong,document.createTextNode(value));
        }
        function getResult(data){
            const result=original.cloneNode(true);
            result.querySelector('h2').textContent='Introduction Form';
            const changed=(key)=>!same(data[key],defaults[key]);
            const name=result.querySelector('h6')||result.querySelector('h3');
            if(name && ['firstName','middleName','nickname','lastName','prettyNameDivider','adjectives','animal'].some(changed)){
                const pretty=[data.firstName,data.middleName,data.lastName].filter(Boolean).join(' ')+(data.nickname?` (${data.nickname})`:'');
                name.textContent=`${pretty} ${data.prettyNameDivider} ${data.adjectives} ${data.animal}`;
            }
            const pic=result.querySelector('figure img')||result.querySelector('img');
            if(pic){if(changed('img'))pic.src=data.img;if(changed('pictureAlt'))pic.alt=data.pictureAlt;}
            const caption=result.querySelector('figcaption');if(caption&&changed('caption'))caption.textContent=data.caption;
            if(data.personalInfo.statement!==defaults.personalInfo.statement){const p=statementNode(result);if(p)p.textContent=data.personalInfo.statement;else result.querySelector('h2').after(el('p',data.personalInfo.statement));}
            fields.forEach(([key,label,pattern])=>{
                if(data.personalInfo[key]===defaults.personalInfo[key])return;
                const item=findItem(result,pattern);if(item)setBullet(item,label,data.personalInfo[key]);
                else {const list=result.querySelector('ul');if(list){const li=el('li');setBullet(li,label,data.personalInfo[key]);list.append(li);}else result.append(el('p',label+': '+data.personalInfo[key]));}
            });
            if(changed('courses')){
                let parent=courseItem(result);
                if(!parent){parent=el('li','Courses I Am Taking:');let outer=result.querySelector('ul');if(!outer){outer=el('ul');result.append(outer);}outer.append(parent);}
                let list=parent.querySelector('ol,ul');if(!list){list=el('ol');parent.append(list);}list.replaceChildren();
                data.courses.forEach((course)=>{const li=el('li');const title=el('strong',`${course.department} ${course.courseNumber}: ${course.courseTitle}`);li.append(title,document.createTextNode(' - '+course.reasonForTaking));list.append(li);});
            }
            if(changed('quote')||changed('quoteAuthor')){
                let b=result.querySelector('blockquote');if(!b){b=el('blockquote');result.append(b);}
                b.replaceChildren(el('p',data.quote),el('cite',data.quoteAuthor));
            }
            for(const [key,label,pattern] of [['funnyItem','Funny Thing',/^(funny thing|funny item|funny fact|fun fact)\b/i],['somethingToShare','Something I Would Like to Share',/^(something (i would like|i.d like|to share)|anything else)\b/i]]){
                if(!changed(key))continue;
                let item=findItem(result,pattern);
                if(!data[key]){if(item)item.remove();continue;}
                if(item)setBullet(item,label,data[key]);else {const list=result.querySelector('ul');if(list){item=el('li');setBullet(item,label,data[key]);list.append(item);}else result.append(el('p',label+': '+data[key]));}
            }
            if(changed('acknowledgment')||changed('acknowledgmentDate')){
                const existing=Array.from(result.querySelectorAll('p')).find((p)=>/^acknowledg/i.test(clean(p.textContent)));
                const p=el('p','Acknowledgment: '+data.acknowledgment+' ('+data.acknowledgmentDate+')');
                if(existing)existing.replaceWith(p);else result.append(p);
            }
            return result;
        }
        function getFooter(data){
            const footer=originalFooter.cloneNode(true);
            if(!same(data.footerLinks,defaults.footerLinks)){
                const nav=footer.querySelector('nav');if(nav){nav.replaceChildren();data.footerLinks.forEach((link,i)=>{if(i)nav.append(document.createTextNode(' | '));const a=el('a',link.label);try{const url=new URL(link.url);if(['http:','https:'].includes(url.protocol))a.href=url.href;}catch{}nav.append(a);});}
            }
            return footer;
        }
        function restore(){main.replaceChildren(...formView);document.querySelector('footer')?.replaceWith(originalFooter.cloneNode(true));makeForm();output.hidden=true;}
        function exportHTML(data){
            const doc=parser.parseFromString(originalHTML,'text/html');
            doc.title=document.title;doc.querySelector('main').replaceWith(getResult(data));
            const oldFooter=doc.querySelector('footer,[data-include="components/footer.html"]');if(oldFooter)oldFooter.replaceWith(getFooter(data));
            return '<!DOCTYPE html>\n'+doc.documentElement.outerHTML;
        }
        const xmlEscape=(s)=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
        function xmlNode(key,value,depth=0){
            const pad='  '.repeat(depth);
            if(Array.isArray(value)){const singular=key==='courses'?'course':key==='footerLinks'?'link':'item';return `${pad}<${key}>\n${value.map((v)=>xmlNode(singular,v,depth+1)).join('\n')}\n${pad}</${key}>`;}
            if(value && typeof value==='object')return `${pad}<${key}>\n${Object.entries(value).map(([k,v])=>xmlNode(k,v,depth+1)).join('\n')}\n${pad}</${key}>`;
            return `${pad}<${key}>${xmlEscape(value)}</${key}>`;
        }
        async function generate(kind){
            if(!form.reportValidity())return;
            try {const data=await getData();textArea.value=kind==='JSON'?JSON.stringify(data,null,2):kind==='XML'?'<?xml version="1.0" encoding="UTF-8"?>\n'+xmlNode('introduction',data):exportHTML(data);output.hidden=false;output.querySelector('h3').textContent='Generated '+kind;output.scrollIntoView({block:'nearest'});}catch(error){window.alert(error.message);}
        }
        form.addEventListener('submit',async(event)=>{
            event.preventDefault();if(!form.reportValidity())return;
            try{const data=await getData();const result=getResult(data);main.replaceChildren(...Array.from(result.childNodes));const p=el('p');const reset=el('a','Reset Introduction Form');reset.href='introduction_form.html';reset.addEventListener('click',(e)=>{e.preventDefault();restore();});p.append(reset);main.append(p);document.querySelector('footer')?.replaceWith(getFooter(data));}catch(error){window.alert(error.message);}
        });
        form.addEventListener('reset',(event)=>{event.preventDefault();makeForm();output.hidden=true;});
        makeForm();
    } catch(error) {form.textContent='Unable to load the introduction defaults: '+error.message;console.error(error);}
})();
