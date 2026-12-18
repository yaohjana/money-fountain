'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const languages = ['zh-TW','en','zh-CN','ja','ko'];
  const languageKey = 'moneyClock.language';
  function initialLanguage() {
    try {
      const stored = localStorage.getItem(languageKey);
      if (languages.includes(stored)) return stored;
    } catch {}
    for (const tag of navigator.languages || [navigator.language]) {
      const code = tag.split('-')[0];
      if (code === 'zh') return /-(Hans|CN|SG)(-|$)/i.test(tag) ? 'zh-CN' : 'zh-TW';
      if (languages.includes(code)) return code;
    }
    return 'zh-TW';
  }
  let language=initialLanguage();
  const t = key => guideCopy[key][languages.indexOf(language)];
  const num = (value,digits=2) => value.toLocaleString('en-US',{maximumFractionDigits:digits});
  const money = value => 'NT$' + num(value);
  const months = n => t('months').replace('{0}',num(n));
  const ratio = (a,b) => b>0 ? num(a*100/b,1)+'%' : '—';
  const balance = n => [n<0?'short':n>0?'surplus':'even',money(Math.abs(n)),n<0];
  // Keep the guide's stage boundaries aligned with LADDER_LEVELS in moneymoney.html.
  const limits = [320000,3200000,32000000,320000000,3200000000];
  const year = new Date().getFullYear();
  const seconds = (new Date(year+1,0,1)-new Date(year,0,1))/1000;
  const income = (active,passive,budget) => ({active,passive,budget});

  // Figures in the editor belong only to this document. Each example also
  // specifies exactly which derived values to send to the temporary preview.
  const scenarios = [
    {
      id:'wealth', art:'vault', tab:'fountain',
      fields:{worth:708200000000,active:12000000,passive:7082000000},
      calc({worth,active,passive}) {
        const total=active+passive;
        return {
          stats:[['perSec','NT$'+num(total/seconds,4)],['daily',money(total*86400/seconds)],['annual',money(total)]],
          sample:{active,passive,netWorth:worth}
        };
      }
    },
    {
      id:'retirement', art:'koi', tab:'income',
      fields:{active:60000,passive:300000,expenses:35000},
      calc({active,passive,expenses}) {
        const monthly=(active+passive)/12;
        return {
          stats:[balance(monthly-expenses),['monthly',money(monthly)],['coverage',ratio(monthly,expenses)]],
          sample:income(active,passive,expenses)
        };
      }
    },
    {
      id:'raise', art:'tree', tab:'ledger',
      fields:{active:600000,raise:3000,passive:12000},
      calc({active,raise,passive}) {
        const before=(active+passive)/12;
        return {
          stats:[['extra',money(raise*12)],['before',money(before)],['after',money(before+raise)]],
          sample:income(active+raise*12,passive)
        };
      }
    },
    {
      id:'side-job', art:'hive', tab:'income',
      fields:{active:600000,side:9000,hours:30},
      calc({active,side,hours}) {
        return {
          stats:[['hourly',money(side/hours)],['sideYear',money(side*12)],['annual',money(active+side*12)]],
          sample:income(active+side*12,0)
        };
      }
    },
    {
      id:'break', art:'pig', tab:'ledger',
      fields:{cash:180000,passive:60000,expenses:35000},
      calc({cash,passive,expenses}) {
        const shortfall=expenses-passive/12;
        const duration=shortfall>0 ? months(Math.floor(cash*1200/(expenses*12-passive))/100) : t('covered');
        return {
          stats:[['duration',duration],balance(-shortfall),['monthly',money(passive/12)]],
          sample:income(0,passive,expenses)
        };
      }
    },
    {
      id:'dividends', art:'bowl', tab:'income',
      fields:{dividend:120000,cut:30,active:360000,expenses:38500},
      calc({dividend,cut,active,expenses}) {
        const passive=dividend*(100-cut)/100;
        return {
          stats:[balance((active+passive)/12-expenses),['divAfter',money(passive/12)],['divDiff',money((dividend-passive)/12)]],
          sample:income(active,passive,expenses)
        };
      }
    },
    {
      id:'mortgage', art:'press', tab:'taiwan',
      fields:{active:1080000,passive:60000,other:50000,mortgage:32000},
      calc({active,passive,other,mortgage}) {
        const monthly=(active+passive)/12;
        return {
          stats:[balance(monthly-other-mortgage),['mortgageRate',ratio(mortgage,monthly)],['outgo',money(other+mortgage)]],
          sample:income(active,passive,other+mortgage)
        };
      }
    },
    {
      id:'travel', art:'whale', tab:'wish',
      fields:{goal:60000,active:600000,passive:0,expenses:40000},
      calc({goal,active,passive,expenses}) {
        const annual=active+passive, left=annual-expenses*12;
        return {
          stats:[['time',left>0?months(Math.ceil(goal*12/left)):t('needSurplus'),left<=0],balance(left/12),
            ['grossTime',annual?months(goal*12/annual):t('wait')]],
          sample:{...income(active,passive,expenses),wish:goal}
        };
      }
    },
    {
      id:'ladder', art:'dragon', tab:'ladder',
      fields:{assets:3600000,debts:700000,saving:15000},
      calc({assets,debts,saving}) {
        const netWorth=assets-debts, next=limits.find(n=>n>netWorth);
        const level=next ? limits.indexOf(next)+1 : 6;
        return {
          stats:[['level','Lv. '+level],['gap',next?money(next-netWorth):t('top')],
            ['speed',!next?'—':saving?months(Math.ceil((next-netWorth)/saving)):t('wait')]],
          sample:{netWorth,active:0,passive:0}
        };
      }
    },
    {
      id:'comfort', art:'cat', tab:'wish',
      fields:{active:720000,passive:48000,reserved:60000,upgrade:1500},
      calc({active,passive,reserved,upgrade}) {
        const flex=(active+passive)/12-reserved;
        return {
          stats:[balance(flex-upgrade),['flex',money(flex),flex<0],['yearCost',money(upgrade*12)]],
          sample:{...income(active,passive),wish:upgrade*12}
        };
      }
    }
  ];
  const drafts = new Map();
  let current, sample;
  function calculate() {
    const inputs=[...$('fields').querySelectorAll('input')];
    let invalid;
    for (const input of inputs) {
      const raw=input.value.trim();
      const value=Number(raw.replaceAll(',',''));
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw) || value<+input.min || value>+input.max) {
        invalid ||= input;
        input.setAttribute('aria-invalid','true');
      } else input.removeAttribute('aria-invalid');
    }
    $('play').disabled=!!invalid;
    $('results').hidden=!!invalid;
    $('error').hidden=!invalid;
    if (invalid) {
      $('error').textContent=t(invalid.name)+' ('+num(+invalid.min)+' – '+num(+invalid.max)+') · '+t('invalid');
      sample=null;
      return;
    }
    const values=Object.fromEntries(inputs.map(input=>[input.name,Number(input.value.replaceAll(",",""))]));
    drafts.set(current.id,values);
    const result=current.calc(values);
    sample=result.sample;
    const items=result.stats.map(([label,value,loss])=>{
      const item=document.createElement('dl');
      const name=document.createElement('dt'), amount=document.createElement('dd');
      name.textContent=t(label);
      amount.textContent=value;
      if (loss) item.classList.add('loss');
      if (value.length>13) amount.classList.add('long');
      item.append(name,amount);
      return item;
    });
    $('results').replaceChildren(...items);
  }
  function render() {
    const index=Math.max(0,scenarios.findIndex(s=>'#'+s.id===location.hash));
    current=scenarios[index];
    const n=index+1, key=String(n).padStart(2,'0');
    $('marker').textContent=key+' / 10';
    $('topic').textContent=t('name'+n);
    $('headline').textContent=t('title'+n);
    $('lead').textContent=t('lead'+n);
    $('step').textContent=t('step'+n);
    $('try').textContent=t('try'+n);
    $('note').textContent=t('note'+n);
    $('ref').hidden=index!==0;
    $('pension').hidden=index!==1;
    $('art').src='./assets/'+current.art+'.png';
    $('next').querySelector('span').textContent=t(n===scenarios.length?'first':'next');
    for(const link of $('toc').children) {
      if(link.hash==='#'+current.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    $('picker').value=current.id;
    document.title=t('name'+n)+' · '+t('guide')+' · '+t('brand');
    const fields=$('fields');
    const data=drafts.get(current.id)||current.fields;
    fields.style.setProperty('--n',Object.keys(data).length);
    fields.dataset.count=Object.keys(data).length;
    fields.replaceChildren();
    for (const [name,value] of Object.entries(data)) {
      const label=document.createElement('label');
      label.textContent=t(name);
      const input=document.createElement('input');
      Object.assign(input,{type:'text',name,value:num(value),inputMode:'numeric',required:true,autocomplete:'off',
        min:['goal','upgrade','hours','expenses','mortgage'].includes(name)?1:0,
        max:name==='cut'?100:name==='hours'?744:9999999999999,step:1});
      input.onfocus=()=>{
        if (!input.hasAttribute('aria-invalid')) {
          input.value=input.value.replaceAll(',','');
          input.select();
        }
      };
      input.onblur=()=>{
        if (!input.hasAttribute('aria-invalid')) input.value=num(Number(input.value.replaceAll(',','')));
      };
      label.append(input);
      fields.append(label);
    }
    calculate();
  }
  function localize() {
    document.documentElement.lang=language;
    $('lang').value=language;
    $('lang').setAttribute('aria-label',t('language'));
    $('picker').setAttribute('aria-label',t('menu'));
    for(const el of document.querySelectorAll('[data-i]')) el.textContent=t(el.dataset.i);
    $('toc').replaceChildren();
    $('picker').replaceChildren();
    scenarios.forEach((s,i)=>{
      const line=document.createElement('a'), no=document.createElement('span');
      line.href='#'+s.id;
      no.textContent=String(i+1).padStart(2,'0');
      const label=t('name'+(i+1));
      line.append(no,label);
      $('toc').append(line);
      $('picker').add(new Option(no.textContent+' / 10　'+label,s.id));
    });
    render();
  }

  function openPreview() {
    if (!sample) return;
    const frame=document.createElement('iframe');
    frame.title=t('demo')+' · '+$('headline').textContent;
    frame.src='./moneymoney.html#guide-preview';
    const config={type:'money-guide',sample,language,tab:current.tab,scene:current.art};
    frame.addEventListener('load',()=>{
      if (!frame.isConnected) return;
      // No financial inputs in the URL, server logs or browser history.
      frame.contentWindow.postMessage(config,location.protocol==='file:'?'*':location.origin);
    },{once:true});
    $('demoNote').textContent=t('name'+(scenarios.indexOf(current)+1))+' · '+t('discard');
    $('preview').showModal();
    $('frame').replaceChildren(frame);
  }
  $('lang').onchange=e=>{
    language=e.target.value;
    try { localStorage.setItem(languageKey,language); } catch {}
    localize();
  };
  $('picker').onchange=e=>{location.hash=e.target.value;};
  $('fields').oninput=calculate;
  $('reset').onclick=()=>{ drafts.delete(current.id); render(); };
  $('next').onclick=()=>{ location.hash=scenarios[(scenarios.indexOf(current)+1)%scenarios.length].id; };
  $('play').onclick=openPreview;
  $('close').onclick=()=>$('preview').close();
  $('preview').onclose=()=>$('frame').replaceChildren();
  window.addEventListener('hashchange',()=>{
    if ($('preview').open) $('preview').close();
    render();
    if (document.querySelector('nav').getBoundingClientRect().top<0)
      document.querySelector('.layout').scrollIntoView({block:'start'});
  });
  localize();
  if(location.protocol!=='file:' && window.isSecureContext && 'serviceWorker' in navigator)
    navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
})();
