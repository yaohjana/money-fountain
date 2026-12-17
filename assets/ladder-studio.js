// Self-check answers stay in this module. Only general, level-specific notes go on the card.
const ladderStudio = (() => {
  const ideas = [
    [
      "為了少花一點，你最近常省掉一頓飯，或連休息都覺得奢侈嗎？",
      "挑一天，用家裡現有的食材做頓喜歡的飯，坐下來慢慢吃。",
      "好好吃飯、安心休息，也是照顧未來的自己。"
    ],
    [
      "家裡有沒有每天都要用、早已不好用，卻一直等特價才肯換的東西？",
      "挑一件天天在用的東西，像漏水的雨傘。先看看能否修好，預算允許再換。用一週後，看看少了多少麻煩。",
      "每天少一件麻煩，一年就多了好多自在。"
    ],
    [
      "明明很想見面，卻常因為捨不得一頓飯錢而推掉邀約嗎？",
      "約一位想念的人吃飯。先訂一個自己舒服的上限，也可以在家煮。吃完後，想想這段相處值不值得再安排。",
      "有些飯局，值得的是坐在對面的人。"
    ],
    [
      "為了省車錢，你常選擇多轉幾趟車，連休息或陪家人的時間也縮短了嗎？",
      "下次出門，把兩條路線的價差和時間差寫在一起。若預算允許，試一次直達車，把省下的時間留給自己。",
      "時間也有價值，留一段給自己。"
    ],
    [
      "家裡有沒有一處不便，明明能改善，卻因為「還能用」就一直忍耐？",
      "從最常待的地方開始，調整燈光、椅子或收納。試用幾天再決定是否值得請人修繕。",
      "讓家舒服一點，從每天看得見的小地方開始。"
    ],
    [
      "你是否總說「再多存一點」，把想陪的人、想做的事又往後排了？",
      "翻開行事曆，為在乎的人或想支持的事留半天。先問問對方需要什麼，從一次陪伴開始。",
      "想陪伴的人，值得在今天的行事曆上有個位置。"
    ]
  ];
  const choiceKey = 'moneyClock.lifeCheck.v1';
  const artKey = 'moneyClock.cardScene';
  const week = 7 * 86400000;
  let artPreference = '', answered = '', saved = null, lastLevel;
  let lastDraw = '', sequence = 0, bound = false, localPack;
  const classic = 'classic';
  const lifeButtons = () => document.querySelectorAll('[data-life]');
  function renderLife(cur) {
    if (saved && (Date.now()-saved.time >= week || saved.time > Date.now())) {
      saved = null;
      try { localStorage.removeItem(choiceKey); } catch {}
    }
    if (cur.level !== lastLevel) {
      answered = saved?.level === cur.level ? saved.answer : '';
      lastLevel = cur.level;
    }
    setText($('lifeLevel'), 'Lv. '+cur.level);
    setText($('lifeQuestion'),tr(ideas[cur.level-1][0]));
    for (const button of lifeButtons()) button.setAttribute('aria-pressed',String(button.dataset.life === answered));
    const [title, tip] = {
      hesitate: ['這週，試一個小改變',ideas[cur.level-1][1]],
      tight: ['先讓日子輕鬆一點','即使升了階，手頭也可能不寬裕。這週先留一個不用花錢的晚上，散步、聽歌，或找朋友聊聊。'],
      content: ['把喜歡的日常留下來','不必因為升階就增加開銷。想一件最近讓你感到滿足的小事，這週再為它留一段時間。'],
      '': ['留一點餘裕給自己','回想最近一次為了省錢而放棄的事。你省下了多少？又多花了多少時間、少了哪些體驗？選出最接近你現況的答案。']
    }[answered];
    setText($('lifeTitle'),tr(title));
    setText($('lifeTip'),tr(tip));
    const kept = saved?.level === cur.level && saved.answer === answered;
    $('keepLife').hidden = !answered;
    $('keepLife').setAttribute('aria-pressed',String(kept));
    setText($('keepLife'),tr(kept ? '✓ 已記下，保留 7 天' : '記為本週行動'));
  }

  function bind() {
    if (bound) return;
    bound = true;
    try {
      const id = localStorage.getItem(artKey);
      if (id === classic || sceneIds.includes(id)) artPreference = id;
      const record = JSON.parse(localStorage.getItem(choiceKey));
      if (record && Number.isSafeInteger(record.time) && [...lifeButtons()].some(b=>b.dataset.life===record.answer)) saved = record;
    } catch {}
    for (const button of lifeButtons()) {
      button.onclick = () => {
        answered = button.dataset.life;
        renderLife(levelOfNetWorth(state.netWorth));
      };
    }
    $('keepLife').onclick = () => {
      const cur = levelOfNetWorth(state.netWorth);
      const next = saved?.level === cur.level && saved.answer === answered ? null :
        {level:cur.level,answer:answered,time:Date.now()};
      try {
        if (next) localStorage.setItem(choiceKey,JSON.stringify(next));
        else localStorage.removeItem(choiceKey);
        saved = next;
        renderLife(cur);
      } catch { toast(tr('無法儲存，設定僅在本次有效')); }
    };
    $('toStudio').onclick = () => {
      $('cardHeading').focus({preventScroll:true});
      $('cardStudio').scrollIntoView({block:'start',behavior:reduceMotion ? 'instant' : 'smooth'});
    };
    $('matchScene').onclick = () => chooseArt('');
    $('downloadCard').onclick = download;
  }

  function chooseArt(id) {
    artPreference = id;
    try {
      if (id) localStorage.setItem(artKey,id); else localStorage.removeItem(artKey);
    } catch {}
    render(levelOfNetWorth(state.netWorth));
  }

  function nameOf(id) { return id === classic ? tr('經典階梯') : SCENES[id].name; }
  function render(cur) {
    if (!bound) return;
    renderLife(cur);
    if ($('view-ladder').hidden) return;
    const selected = artPreference || state.scene;
    const choices = $('cardScenes');
    if (!choices.childElementCount) {
      for (const id of [...sceneIds,classic]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.art = id;
        if (id !== classic) button.style.setProperty('--scenery',sceneThumbnail(id));
        else button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-ladder"/></svg>';
        button.appendChild(document.createElement('span'));
        button.onclick = () => chooseArt(id);
        choices.appendChild(button);
      }
    }
    for (const button of choices.children) {
      const id = button.dataset.art, label = nameOf(id);
      setText(button.lastElementChild,label);
      button.title = label;
      button.setAttribute('aria-label',label);
      button.setAttribute('aria-pressed',String(selected === id));
    }
    $('matchScene').setAttribute('aria-pressed',String(!artPreference));
    setText($('cardChoice'),nameOf(selected));
    const signature = [locale,selected,state.netWorth,state.privacyCard].join('|');
    if (signature !== lastDraw) {
      lastDraw = signature;
      preview(cur,selected);
    }
  }

  // Browsers prohibit exporting canvases containing file:// images. The bundled
  // WebP copies are only used in that mode. Hosted sites use the cached originals.
  async function loadImage(id) {
    if (location.protocol === 'file:' && !window.localCardArt) {
      localPack ||= new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = 'assets/local-card-art.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
      await localPack;
    }
    const image = new Image();
    image.src = window.localCardArt?.[id] || 'assets/'+id+'.png';
    await image.decode();
    return image;
  }

  async function preview(cur,id) {
    const version = ++sequence;
    const canvas = $('ladderPreview');
    const status = $('cardStatus');
    status.hidden = true;
    $('downloadCard').disabled = true;
    canvas.setAttribute('aria-busy','true');
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1.5,0,0,1.5,0,0);
    ctx.clearRect(0,0,720,1080);
    let image;
    if (id !== classic) {
      try { image = await loadImage(id); }
      catch {
        if (version !== sequence) return;
        id = classic;
        lastDraw = '';
        setText(status,tr('插畫暫時無法載入，已改用經典階梯。'));
        status.hidden = false;
      }
    }
    if (version !== sequence) return;
    paintCard(ctx,cur,id,image);
    canvas.setAttribute('aria-label',[tr('財富階梯小卡預覽'),nameOf(id),'Lv.'+cur.level,cur.name,
      state.privacyCard ? tr('已隱藏個人金額') : price(state.netWorth)].join(' · '));
    canvas.setAttribute('aria-busy','false');
    $('downloadCard').disabled = false;
  }

  function paintCard(ctx,cur,id,image) {
    const accent = ['koi','cat','pig'].includes(id) ? '#ffad98' :
      ['galaxy','crystal','whale'].includes(id) ? '#99dbff' : '#ffcf70';
    const bg = ctx.createLinearGradient(0,340,720,1080);
    bg.addColorStop(0,'#112b40'); bg.addColorStop(.56,'#0c1b2c'); bg.addColorStop(1,'#081320');
    ctx.fillStyle = bg;
    ctx.fillRect(0,0,720,1080);
    const font = '"Segoe UI","Microsoft JhengHei","PingFang TC",sans-serif';
    function label(text,x,y,size,color,width=600,align='left',weight=600) {
      ctx.textAlign=align;
      ctx.fillStyle=color;
      ctx.font=weight+' '+size+'px '+font;
      ctx.fillText(text,x,y,width);
    }
    function box(x,y,w,h,r,fill) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x,y,w,h,r); else ctx.rect(x,y,w,h);
      ctx.fillStyle=fill;ctx.fill();
    }
    if (image) {
      ctx.drawImage(image,0,0,720,405);
      if (id==='pusher') {
        ctx.save();ctx.scale(720/1672,405/941);paintPusher(ctx,0,2,.67);ctx.restore();
      }
      const fade=ctx.createLinearGradient(0,0,0,405);
      fade.addColorStop(0,'#031022b0');fade.addColorStop(.22,'#03102200');
      fade.addColorStop(.76,'#112b4000');fade.addColorStop(1,'#112b40');
      ctx.fillStyle=fade;ctx.fillRect(0,0,720,405);
      const blend=ctx.createLinearGradient(0,405,0,480);
      blend.addColorStop(0,'#112b40');blend.addColorStop(1,'#112b4000');
      ctx.fillStyle=blend;ctx.fillRect(0,405,720,75);
    } else {
      const glow=ctx.createRadialGradient(380,315,0,380,315,370);
      glow.addColorStop(0,'#29a59060'); glow.addColorStop(1,'#13283b00');
      ctx.fillStyle=glow;ctx.fillRect(0,0,720,415);
      for (let i=0;i<6;i++) {
        const h=64+i*37, x=65+i*100;
        box(x,366-h,88,h,9,i+1===cur.level ? accent : i+1<cur.level ? '#318e87' : '#25415a');
        label('0'+(i+1),x+44,402-h,22,i+1===cur.level ? '#302512':'#dbe6f0',72,'center');
      }
    }
    ctx.save();ctx.shadowColor='#041223';ctx.shadowBlur=8;
    label(tr('金錢噴泉'),50,62,25,'#ffdf9a',300);
    label('TAIWAN   /   TWD',670,60,18,'#ecf3ff',280,'right');
    ctx.restore();
    label(tr('財富階梯')+'   /   LEVEL  0'+cur.level,54,446,24,accent,332);
    for(let i=0;i<6;i++) {
      const h=9+i*5;
      box(413+i*43,445-h,35,h,4,i+1===cur.level ? accent : i<cur.level ? '#4aceb8':'#38506a');
    }
    label(cur.name,51,522,55,'#fff7e8',618,'left',800);
    const daily = Math.max(0,state.netWorth*.0001);
    const unlocked = DAILY_UNLOCKS.filter(u=>daily>=u.cost);
    const item = unlocked.at(-1)?.name;
    label(state.privacyCard ? tr('已隱藏個人金額') : tr('目前淨資產：{0}',price(state.netWorth)),54,573,26,'#b8cddd',612);
    box(48,611,624,151,20,'#ffffff0d');
    label(tr('0.01% 每日無痛消費法則'),76,665,23,'#75e3ce',568);
    const headline = state.privacyCard ? (item ? tr('已解鎖：{0}',item) : tr('正在累積安全氣囊')) :
      tr('每日 {0} 元無痛額度',amountNumber(daily));
    label(headline,76,722,36,'#fff5db',564,'left',700);
    label(tr('給自己的提醒'),55,829,24,accent,610);
    const note=tr(ideas[cur.level-1][2]);
    const units=locale==='en'||locale==='ko' ? note.match(/\S+\s*/g) : Array.from(note);
    let lines=[];
    for(let size=32;size>=22;size--) {
      ctx.font='600 '+size+'px '+font;
      lines=[''];
      for (const unit of units) {
        if (ctx.measureText(lines.at(-1)+unit).width>596 && !/^[。！、，]/.test(unit)) lines.push(unit);
        else lines[lines.length-1]+=unit;
      }
      if(lines.length<=2)break;
    }
    ctx.fillStyle='#f2f6ff';
    lines.forEach((line,i)=>ctx.fillText(line.trim(),55,883+i*43,610));
    box(54,974,612,1,0,'#365064');
    label(tr('僅供娛樂，無實際金錢價值'),54,1023,19,'#a9bdd4',460);
    label('0'+cur.level+'    /    06',666,1023,19,accent,130,'right');
    ctx.strokeStyle=accent+'72';ctx.lineWidth=1.5;
    ctx.strokeRect(20,20,680,1040);
  }

  function download() {
    if ($('downloadCard').disabled) return;
    const canvas=$('ladderPreview');
    const link = document.createElement('a');
    link.download = 'wealth-ladder-lv'+levelOfNetWorth(state.netWorth).level+'.png';
    try {
      link.href=canvas.toDataURL('image/png');
      link.click();
      toast(tr('已下載你的財富階梯分享小卡 PNG！'));
    } catch {
      setText($('cardStatus'),tr('無法下載，請長按預覽圖片儲存。'));
      $('cardStatus').hidden=false;
    }
  }
  return {bind,render};
})();
