// The editor holds a snapshot of the selected tip. Drawing a card never touches the deck.
const fortuneStudio = (() => {
  const plain = 'ink';
  const savedKey = 'moneyClock.tipCard.v1';
  const sans = '"Segoe UI","PingFang TC","Microsoft JhengHei",sans-serif';
  const serif = '"Georgia","Songti TC","Noto Serif CJK TC","PMingLiU","Microsoft JhengHei",serif';
  const palettes = {
    lake: ['#144b50','#466262','#9d6f2d','#fffaf0'],
    plum: ['#4b3052','#62506a','#98532f','#fff8f1'],
    night: ['#142f56','#435975','#91601e','#fffcf5'],
    ember: ['#712f20','#674b3e','#946321','#fff9ed']
  };
  let selected='', tip=null, sequence=0, cached=null;
  const isTent = () => document.querySelector('input[name="tipLayout"]:checked').value === 'tent';
  const nameOf = id => id === plain ? tr('省墨版') : SCENES[id].name;
  const preview = () => $('tipPreview');
  function remember() {
    try {
      appStorage().setItem(savedKey,JSON.stringify({art:selected,tent:isTent(),action:$('tipInclude').checked}));
    } catch {}
  }

  function bind() {
    try {
      const saved = JSON.parse(appStorage().getItem(savedKey));
      if (saved?.art === plain || sceneIds.includes(saved?.art)) selected=saved.art;
      if (saved?.tent === false) document.querySelector('input[value="flat"][name="tipLayout"]').checked=true;
      if (saved?.action === false) $('tipInclude').checked=false;
    } catch {}
    $('quickTipCard').onclick = $('makeTipCard').onclick = open;
    $('tipClose').onclick = () => $('tipStudio').close();
    $('tipStudio').addEventListener('click',e=>{
      if (e.target === $('tipStudio')) $('tipStudio').close();
    });
    $('tipStudio').addEventListener('close',()=>{
      sequence++;
      cached=null;
      document.documentElement.classList.remove('print-tip');
      releaseSheet();
    });
    $('tipMatch').onclick = () => choose('');
    $('tipInclude').onchange = () => { remember(); paint(); };
    for (const radio of document.querySelectorAll('input[name="tipLayout"]')) {
      radio.onchange = () => { remember(); guide(); };
    }
    $('tipDownload').onclick = download;
    $('tipPrint').onclick = () => {
      if ($('tipPrint').disabled) return;
      try {
        makeSheet();
        window.print();
      } catch { status(tr('這個瀏覽器無法直接列印，請下載 PNG 後列印。')); }
    };
    window.addEventListener('beforeprint',makeSheet);
    window.addEventListener('afterprint',releaseSheet);
  }

  function open() {
    const {topic,quote,action,source}=FORTUNES[fortuneIndex];
    tip={topic,quote,action,source,number:String(fortuneIndex+1).padStart(3,'0')};
    if (fortuneDialog.open) clearFortuneFx();
    const group=$('tipScenes');
    if (!group.childElementCount) {
      for (const id of [...sceneIds,plain]) {
        const button=document.createElement('button');
        button.type='button';
        button.dataset.tipArt=id;
        if (id===plain) button.innerHTML='<svg class="icon" aria-hidden="true"><use href="#i-card"/></svg>';
        else button.style.setProperty('--scenery',sceneThumbnail(id));
        button.appendChild(document.createElement('span'));
        button.onclick=()=>choose(id);
        group.appendChild(button);
      }
    }
    for (const button of group.children) {
      const name=nameOf(button.dataset.tipArt);
      button.title=name;
      button.setAttribute('aria-label',name);
      setText(button.lastElementChild,name);
    }
    guide();
    $('tipStudio').showModal();
    document.documentElement.classList.add('print-tip');
    $('tipStudio').querySelector('.tip-body').scrollTop=0;
    paint();
  }
  function guide() {
    setText($('tipGuide'),isTent()
      ? tr('A4 直向，100%，關閉頁首頁尾。剪下、沿虛線向後折，黏合底邊。')
      : tr('A4 直向，100%，關閉頁首頁尾。沿四角裁切線剪下。'));
  }
  function choose(id) {
    selected=id;
    remember();
    paint();
  }
  function status(message) {
    setText($('tipStatus'),message);
    $('tipStatus').hidden=!message;
  }
  function syncPicker(id) {
    setText($('tipArtName'),nameOf(id));
    $('tipMatch').setAttribute('aria-pressed',String(!selected && id===state.scene));
    for (const button of $('tipScenes').children)
      button.setAttribute('aria-pressed',String(button.dataset.tipArt===id));
  }
  async function paint() {
    const version=++sequence, canvas=preview();
    let id=selected || state.scene;
    $('tipPrint').disabled=$('tipDownload').disabled=true;
    canvas.setAttribute('aria-busy','true');
    status('');
    syncPicker(id);
    if (id!==plain && cached?.id!==id) {
      try {
        const image=await cardArt.loadImage(id);
        if(version!==sequence) return;
        cached={id,image};
      } catch {
        if(version!==sequence) return;
        id=plain;
        syncPicker(id);
        status(tr('插畫暫時無法載入，已改用省墨版。'));
      }
    }
    const include=$('tipInclude').checked;
    drawFront(canvas.getContext('2d'),tip,id,cached?.image,include);
    canvas.setAttribute('aria-label',[tr('錦囊小卡預覽'),tip.number,tip.topic,nameOf(id),tip.quote,include?tip.action:'',tip.source?tr('觀念改寫 · {0}',tr(tip.source.title)):''].join(' '));
    canvas.setAttribute('aria-busy','false');
    $('tipPrint').disabled=$('tipDownload').disabled=false;
  }
  function download() {
    if($('tipDownload').disabled) return;
    try {
      const link=document.createElement('a');
      link.download='money-fountain-tip-'+tip.number+'.png';
      link.href=preview().toDataURL('image/png');
      link.click();
    } catch { status(tr('無法下載，請長按預覽圖片儲存。')); }
  }

  // Optimize breaks for a small number of balanced lines. Keep closing punctuation
  // attached to the preceding word and short numeric expressions together.
  function wrap(ctx,text,width) {
    const tokens=[];
    let prefix='';
    for (const unit of text.match(/[A-Za-zÀ-ž0-9]+(?:[.,’'%-][A-Za-zÀ-ž0-9]+)*%?|[가-힣]+|./gu) || []) {
      if (tokens.length && /^[。…、，！：；？）％」』,.!?;:%’”)\s]$/u.test(unit)) tokens[tokens.length-1]+=unit;
      else if (/^[「『（“(]$/u.test(unit)) prefix+=unit;
      else { tokens.push(prefix+unit); prefix=''; }
    }
    const best=[{cost:0,lines:[]}];
    for (let end=1;end<=tokens.length;end++) {
      let row='';
      for (let i=end-1;i>=0;i--) {
        row=tokens[i]+row;
        const line=row.trim(), w=ctx.measureText(line).width;
        if (w>width) break;
        if (!best[i]) continue;
        const cost=best[i].cost+1+(1-w/width)**2-(/[，。！？,;.]$/u.test(line) ? .22 : 0);
        if (!best[end] || cost<best[end].cost) best[end]={cost,lines:[...best[i].lines,line]};
      }
    }
    return best[tokens.length]?.lines;
  }
  function block(ctx,text,cx,cy,width,height,maxSize,color,heading) {
    const family=heading ? serif : sans;
    let lines, spacing;
    for (let size=maxSize;size>=10;size--) {
      ctx.font=(heading?'bold ':'500 ')+size+'px '+family;
      spacing=size*(heading?1.34:1.48);
      // Prefer a natural pause in a short Chinese or Japanese saying, even
      // when that needs a slightly smaller font than a mid-phrase break.
      if (heading && size===maxSize && ctx.measureText(text).width>width) {
        const split=text.search(/[，、]/u)+1;
        const parts=[text.slice(0,split),text.slice(split)];
        if (split && parts.every(part=>part.length>=4)) {
          const widest=Math.max(...parts.map(part=>ctx.measureText(part).width));
          const fit=Math.min(size,Math.floor(size*width/widest));
          if (fit>=size*.84 && fit*2.68<=height) {
            ctx.font='bold '+fit+'px '+family;
            lines=parts;
            spacing=fit*1.34;
            break;
          }
        }
      }
      lines=wrap(ctx,text,width);
      if (lines && lines.length*spacing<=height) break;
    }
    ctx.fillStyle=color;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    lines ||= [text];
    lines.forEach((line,i)=>ctx.fillText(line,cx,cy+(i-(lines.length-1)/2)*spacing,width));
  }
  function textLabel(ctx,text,x,y,size,color,max,weight=600) {
    ctx.font=weight+' '+size+'px '+sans;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle=color;
    ctx.fillText(text,x,y,max);
  }
  function star(ctx,x,y,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(x,y-r);
    ctx.quadraticCurveTo(x+r*.1,y-r*.1,x+r,y);
    ctx.quadraticCurveTo(x+r*.1,y+r*.1,x,y+r);
    ctx.quadraticCurveTo(x-r*.1,y+r*.1,x-r,y);
    ctx.quadraticCurveTo(x-r*.1,y-r*.1,x,y-r);
    ctx.fill();
  }
  function divider(ctx,x,y,w,color) {
    ctx.save();ctx.fillStyle=color;
    ctx.fillRect(x-w/2,y,w/2-20,1);ctx.fillRect(x+20,y,w/2-20,1);
    star(ctx,x,y,10,color);ctx.restore();
  }
  function drawFront(ctx,card,id,image,include) {
    const ink=id===plain;
    const theme=['pig','caishen','cat','volcano','pusher'].includes(id)?'ember':
      ['galaxy','crystal'].includes(id)?'plum':['whale','dragon','vault'].includes(id)?'night':'lake';
    const [main,muted,gold,paper]=ink ? ['#172534','#394858','#635749','#fff'] : palettes[theme];
    ctx.save();ctx.setTransform(2,0,0,2,0,0);
    ctx.fillStyle=paper;ctx.fillRect(0,0,900,600);
    ctx.strokeStyle=gold;ctx.lineWidth=1.2;ctx.strokeRect(15,15,870,570);
    ctx.globalAlpha=.45;ctx.lineWidth=.6;ctx.strokeRect(21,21,858,558);ctx.globalAlpha=1;
    for(const x of [18,882])for(const y of [18,582])star(ctx,x,y,10,gold);
    const cx=ink?450:611, width=ink?730:462;
    if (!ink) {
      // Keep the heart of each panoramic illustration inside the arched frame.
      ctx.save();
      ctx.beginPath();ctx.moveTo(46,451);ctx.lineTo(46,212);
      ctx.arc(199,212,153,Math.PI,2*Math.PI);
      ctx.lineTo(352,451);ctx.closePath();
      ctx.strokeStyle=gold;ctx.lineWidth=8;ctx.stroke();
      ctx.strokeStyle=paper;ctx.lineWidth=5;ctx.stroke();
      ctx.clip();
      const h=398,w=h*1672/941;
      ctx.translate(199-w/2,55);cardArt.draw(ctx,image,id,w,h);
      ctx.restore();
      textLabel(ctx,tr('今日錦囊'),199,491,24,main,282,700);
      textLabel(ctx,tr('金錢噴泉')+'   /   N° '+card.number,199,531,17,muted,286,500);
    } else {
      textLabel(ctx,tr('金錢噴泉')+'   /   '+tr('今日錦囊')+'   /   N° '+card.number,cx,536,17,muted,740,500);
    }
    const titleY=include ? (ink?76:88) : 120;
    const band=Math.min(390,width*.85);
    const topic=card.topic;
    ctx.font='bold 21px '+sans;
    const spread=Math.min(band-42,ctx.measureText(topic).width+38);
    ctx.fillStyle=gold;
    ctx.fillRect(cx-band/2,titleY,(band-spread)/2,1);
    ctx.fillRect(cx+spread/2,titleY,(band-spread)/2,1);
    textLabel(ctx,topic,cx,titleY,21,gold,spread-17,700);
    const ruleY=include ? (ink?314:338) : 457;
    const top=titleY+27;
    block(ctx,card.quote,cx,(top+ruleY-12)/2,width,ruleY-top-22,ink?52:44,main,true);
    divider(ctx,cx,ruleY,band*.66,gold);
    if(include) block(ctx,card.action,cx,ink?398:432,width-12,ink?120:146,ink?29:26,muted,false);
    if(card.source) {
      const credit=tr('觀念改寫 · {0}',tr(card.source.title));
      block(ctx,credit,cx,ink?489:538,width-16,54,18,muted,false);
    }
    ctx.restore();
  }

  // Six design units per mm, rendered at twice the resolution (about 305 dpi).
  function makeSheet() {
    if (!$('tipStudio').open || $('tipPrint').disabled) return;
    const sheet=$('tipSheet');
    sheet.width=2160;
    sheet.height=3240;
    const ctx=sheet.getContext('2d');
    ctx.scale(2,2);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,1620);
    const gray='#6b747b', gold='#996e36';
    function line(x,y,x2,y2,dashed=false) {
      ctx.strokeStyle=gray;
      ctx.lineWidth=.85;
      ctx.setLineDash(dashed?[10,7]:[]);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
    }
    if (!isTent()) {
      ctx.drawImage(preview(),90,510,900,600);
      textLabel(ctx,tr('沿四角裁切線剪下')+'   /   15 × 10 cm',540,445,19,gray,900);
      for (const x of [90,990]) for (const y of [510,1110]) {
        const dx=x===90?-1:1,dy=y===510?-1:1;
        line(x+dx*6,y,x+dx*32,y);
        line(x,y+dy*6,x,y+dy*32);
      }
      return;
    }

    // The two faces meet at the ridge, with a 42 mm base and a 12 mm glue tab.
    textLabel(ctx,tr('沿實線剪下，沿虛線向後折'),540,25,18,gray,900);
    ctx.save();
    ctx.translate(990,654); ctx.rotate(Math.PI);
    textLabel(ctx,tr('給自己的話'),450,83,28,gold,780);
    divider(ctx,450,130,250,gold);
    ctx.fillStyle='#c8c6bf';
    for (const y of [222,301,380,459]) ctx.fillRect(94,y,712,1);
    textLabel(ctx,tr('金錢噴泉')+'   /   N° '+tip.number,450,539,17,gray,780,500);
    ctx.restore();
    ctx.drawImage(preview(),90,654,900,600);
    textLabel(ctx,tr('底座'),540,1380,18,gray,790);
    textLabel(ctx,tr('黏貼處・貼在背面內側'),540,1542,18,gray,790);
    ctx.strokeStyle=gray;ctx.lineWidth=.85;ctx.strokeRect(90,54,900,1524);
    for (const y of [654,1254,1506]) line(64,y,1016,y,true);
  }
  function releaseSheet() {
    $('tipSheet').width=$('tipSheet').height=1;
  }
  return { bind };
})();
