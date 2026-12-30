/* Donation links are optional; no payment is processed on this site. */
const SupportUI = (() => {
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const cfg=SITE.support;
  const money=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:cfg.currency,minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2}).format(n);
  function provider(v){try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}}
  const payUrl=provider(cfg.paypal),coffeeUrl=provider(cfg.coffee),monthlyUrl=provider(cfg.monthlyUrl);
  const presets=cfg.amounts.filter(n=>Number.isFinite(n)&&n>=1);
  let picked=Math.min(1,presets.length-1), amount=presets[picked]||5;
  let context=null, frequency='one-time', requested=new URLSearchParams(location.search).get('support')||'';
  const base=payUrl.replace(/\/$/,'');
  function chooseAmount(n){
    amount=n;
    const valid=Number.isFinite(n)&&n>=1&&n<=10000&&Math.abs(n*100-Math.round(n*100))<1e-6, max=Math.max(...presets,25);
    $('custom-error').textContent=valid||picked>=0?'':'Enter an amount between 1 and 10,000.';
    $('paypal').hidden=!payUrl;
    if(valid&&payUrl){
      const u=new URL(base);
      u.pathname=u.pathname.replace(/\/$/,'')+'/'+Number(n.toFixed(2))+cfg.currency;
      $('paypal').href=u.href;
      $('paypal').removeAttribute('aria-disabled');
      $('paypal').textContent='Give '+money(n)+' with PayPal ↗';
    }else{
      $('paypal').removeAttribute('href');
      $('paypal').setAttribute('aria-disabled','true');
      $('paypal').textContent='Enter a valid amount';
    }
    const ratio=valid?Math.min(1,.17+.83*n/max):0;
    $('level').style.transform='translateY('+Math.round(244*(1-ratio))+'px)';
    $('mug-preview').textContent=valid?'Contribution preview · '+money(n):'Contribution preview';
  }
  $('amounts').innerHTML=presets.map((n,i)=>'<button type="button" class="amount-option" data-amount="'+i+'" aria-pressed="false"><strong>'+esc(money(n))+'</strong><span>'+esc(cfg.amountMessages?.[i]||'Support development')+'</span></button>').join('')+'<button type="button" data-amount="custom" class="amount-option custom-option" aria-pressed="false"><strong>Custom</strong><span>Choose your amount</span></button>';
  function select(index){
    picked=index;
    const custom=index===-1;
    document.querySelectorAll('#amounts [data-amount]').forEach(b=>b.setAttribute('aria-pressed',String(custom?b.dataset.amount==='custom':Number(b.dataset.amount)===index)));
    $('custom-wrap').hidden=!custom;
    if(custom){if(!$('custom-amount').value)$('custom-amount').value=String(amount||5);chooseAmount(Number($('custom-amount').value));$('custom-amount').focus();}
    else chooseAmount(presets[index]);
  }
  $('amounts').addEventListener('click',e=>{const b=e.target.closest('[data-amount]');if(!b)return;select(b.dataset.amount==='custom'?-1:Number(b.dataset.amount));});
  $('currency').textContent=cfg.currency;
  $('custom-amount').addEventListener('input',()=>{
    const field=$('custom-amount');
    chooseAmount(field.value && field.validity.valid ? Number(field.value) : NaN);
  });
  $('coffee').hidden=!coffeeUrl;
  if(coffeeUrl)$('coffee').href=coffeeUrl;
  if(presets.length)select(picked);else select(-1);
  // Only expose a monthly payment option once the owner supplies a real URL.
  $('support-methods').hidden=!monthlyUrl;
  if(monthlyUrl){
    $('monthly-link').href=monthlyUrl;$('monthly-link').textContent=cfg.monthlyLabel||'Become a monthly supporter ↗';
  }
  function changeFrequency(next){
    if(next==='monthly'&&!monthlyUrl)return;
    frequency=next;
    $('one-time').setAttribute('aria-pressed',String(next==='one-time'));
    $('monthly').setAttribute('aria-pressed',String(next==='monthly'));
    $('one-time-panel').hidden=next!=='one-time';$('monthly-panel').hidden=next!=='monthly';
    $('mug-preview').textContent=next==='monthly'?'Monthly support · choose on the provider':('Contribution preview · '+(Number.isFinite(amount)?money(amount):''));
  }
  $('one-time').onclick=()=>changeFrequency('one-time');
  $('monthly').onclick=()=>changeFrequency('monthly');
  // Never simulate a funding total. Show this meter only when real values are configured.
  const goal=cfg.funding||{};
  $('funding-goal').hidden=true;
  if(Number.isFinite(goal.target)&&goal.target>0&&Number.isFinite(goal.received)&&goal.received>=0&&/^\d{4}-(0[1-9]|1[0-2])$/.test(goal.period)){
    const pct=goal.received/goal.target*100;
    const month=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(goal.period+'-01T00:00:00Z'));
    $('funding-period').textContent=month+' development goal';
    $('funding-total').textContent=money(goal.received)+' / '+money(goal.target);
    $('funding-percent').textContent=Math.round(pct)+'%';
    $('funding-progress').value=Math.min(100,pct);
    $('funding-updated').textContent=/^\d{4}-\d{2}-\d{2}$/.test(goal.updated||'')?'Last updated '+goal.updated+' · manually recorded donations':'Manually recorded donations';
    $('funding-goal').hidden=false;
  }
  function setContext(p){
    context=p||null;
    $('support-context').hidden=!context;
    $('support-project').textContent=context?.title||'';
    SiteTelemetry.setSupportProject(context?SiteTelemetry.key(context):'general');
  }
  function useProjects(projects){
    if(requested){
      const p=projects.find(p=>p.title===requested&&!p.sample);
      if(p){setContext(p);requested='';}
    }
  }
  $('support-general').onclick=()=>{requested='';setContext(null)};
  document.addEventListener('click',e=>{
    const action=e.target.closest?.('[data-support-project],[data-general-support]');
    if(action){requested='';setContext(action.hasAttribute('data-general-support')?null:{title:action.dataset.supportProject,repoName:action.dataset.project});}
    const download=e.target.closest?.('[data-show-support]');
    if(download){const note=document.getElementById(download.dataset.showSupport);if(note)note.hidden=false;}
  });
  async function share(url,title,status,project='general',placement='support'){
    SiteTelemetry.record('share_click',project,placement);
    try{
      if(navigator.share){await navigator.share({title,url});status.textContent='';return;}
      if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(url);status.textContent='Link copied';return;}
    }catch(error){if(error.name==='AbortError')return;}
    window.prompt('Copy this link to share',url);
  }
  $('share-site').onclick=()=>share(new URL('index.html',document.baseURI).href,'libtiff — Software and homebrew',$('share-site-status'));
  return {setContext,useProjects,share};
})();
