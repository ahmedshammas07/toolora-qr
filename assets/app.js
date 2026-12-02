(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });

  const type = document.getElementById('qr-type');
  const fields = document.getElementById('dynamic-fields');
  const output = document.getElementById('qr-output');
  const generate = document.getElementById('generate-btn');
  const download = document.getElementById('download-btn');
  const copy = document.getElementById('copy-btn');
  const status = document.getElementById('form-status');
  const dark = document.getElementById('dark-color');
  const light = document.getElementById('light-color');
  let currentContent = '';
  let qrInstance = null;

  if (!type || !fields || !output || !generate) return;

  const configs = {
    url: [{id:'url-value',label:'Website URL',placeholder:'https://example.com',type:'url',required:true,help:'Include https:// for the best compatibility.'}],
    text: [{id:'text-value',label:'Your text',placeholder:'Type a message...',area:true,required:true}],
    wifi: [
      {id:'wifi-name',label:'Network name (SSID)',placeholder:'Your Wi-Fi name',required:true},
      {id:'wifi-password',label:'Password',placeholder:'Your Wi-Fi password',type:'text'},
      {id:'wifi-security',label:'Security',select:[['WPA','WPA / WPA2'],['WEP','WEP'],['nopass','No password']]},
      {id:'wifi-hidden',label:'Hidden network',check:true}
    ],
    email: [
      {id:'email-address',label:'Email address',placeholder:'hello@example.com',type:'email',required:true},
      {id:'email-subject',label:'Subject (optional)',placeholder:'Hello'},
      {id:'email-body',label:'Message (optional)',placeholder:'Write a message...',area:true}
    ],
    phone: [{id:'phone-number',label:'Phone number',placeholder:'+1 555 123 4567',type:'tel',required:true}],
    whatsapp: [
      {id:'wa-number',label:'WhatsApp number',placeholder:'15551234567',required:true,help:'Enter country code and number, digits only. Do not include + or spaces.'},
      {id:'wa-message',label:'Pre-filled message (optional)',placeholder:'Hello!'}
    ],
    vcard: [
      {id:'vc-name',label:'Full name',placeholder:'Alex Morgan',required:true},
      {id:'vc-phone',label:'Phone (optional)',placeholder:'+1 555 123 4567',type:'tel'},
      {id:'vc-email',label:'Email (optional)',placeholder:'alex@example.com',type:'email'},
      {id:'vc-org',label:'Organization (optional)',placeholder:'Company name'},
      {id:'vc-url',label:'Website (optional)',placeholder:'https://example.com'}
    ]
  };

  function renderFields() {
    const config = configs[type.value] || configs.url;
    fields.innerHTML = config.map(f => {
      if (f.select) return `<div class="field"><label for="${f.id}">${f.label}</label><select id="${f.id}">${f.select.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select></div>`;
      if (f.check) return `<div class="field"><label><input id="${f.id}" type="checkbox"> ${f.label}</label></div>`;
      const input = f.area ? `<textarea id="${f.id}" ${f.required?'required':''} placeholder="${f.placeholder}"></textarea>` : `<input id="${f.id}" type="${f.type||'text'}" ${f.required?'required':''} placeholder="${f.placeholder}">`;
      return `<div class="field"><label for="${f.id}">${f.label}</label>${input}${f.help?`<small>${f.help}</small>`:''}</div>`;
    }).join('');
    status.textContent = 'Enter your information to get started.';
    status.classList.remove('error');
  }

  function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function escapeWifi(s) { return s.replace(/([\\;,:"])/g, '\\$1'); }
  function makeContent() {
    switch(type.value) {
      case 'url': {
        const v=val('url-value');
        if(!v) throw new Error('Please enter a website URL.');
        let u; try { u=new URL(v); } catch { throw new Error('Please enter a valid URL, such as https://example.com.'); }
        if(!['http:','https:'].includes(u.protocol)) throw new Error('Only http and https website links are supported.');
        return u.href;
      }
      case 'text': if(!val('text-value')) throw new Error('Please enter some text.'); return val('text-value');
      case 'wifi': {
        const ssid=val('wifi-name'); if(!ssid) throw new Error('Please enter your Wi-Fi network name.');
        const security=val('wifi-security'); const pass=val('wifi-password');
        if(security!=='nopass' && !pass) throw new Error('Please enter your Wi-Fi password or choose No password.');
        const hidden=document.getElementById('wifi-hidden').checked;
        return `WIFI:T:${security};S:${escapeWifi(ssid)};P:${escapeWifi(pass)};H:${hidden?'true':'false'};;`;
      }
      case 'email': {
        const address=val('email-address'); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error('Please enter a valid email address.');
        return `mailto:${address}?subject=${encodeURIComponent(val('email-subject'))}&body=${encodeURIComponent(val('email-body'))}`;
      }
      case 'phone': {
        const p=val('phone-number'); if(!/^\+?[0-9\s().-]{5,25}$/.test(p)) throw new Error('Please enter a valid phone number.');
        return `tel:${p.replace(/[\s().-]/g,'')}`;
      }
      case 'whatsapp': {
        const n=val('wa-number'); if(!/^[0-9]{7,15}$/.test(n)) throw new Error('Enter a valid WhatsApp number with country code, digits only.');
        return `https://wa.me/${n}${val('wa-message')?'?text='+encodeURIComponent(val('wa-message')):''}`;
      }
      case 'vcard': {
        const name=val('vc-name'); if(!name) throw new Error('Please enter a contact name.');
        const clean=s=>s.replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
        return ['BEGIN:VCARD','VERSION:3.0',`FN:${clean(name)}`,val('vc-phone')?`TEL:${clean(val('vc-phone'))}`:'',val('vc-email')?`EMAIL:${clean(val('vc-email'))}`:'',val('vc-org')?`ORG:${clean(val('vc-org'))}`:'',val('vc-url')?`URL:${clean(val('vc-url'))}`:'','END:VCARD'].filter(Boolean).join('\n');
      }
      default: throw new Error('Please choose a QR code type.');
    }
  }

  function setStatus(message, error=false) {
    status.textContent=message; status.classList.toggle('error',error);
  }
  function makeQr() {
    if (typeof QRCode === 'undefined') { setStatus('QR library could not load. Check your internet connection and refresh.',true); return; }
    let content;
    try { content=makeContent(); } catch(e) { setStatus(e.message,true); return; }
    output.innerHTML='';
    const holder=document.createElement('div');
    output.appendChild(holder);
    try {
      qrInstance = new QRCode(holder,{text:content,width:220,height:220,colorDark:dark.value,colorLight:light.value,correctLevel:QRCode.CorrectLevel.H});
      currentContent=content;
      download.disabled=false; copy.disabled=false;
      setStatus('Your QR code is ready. Scan it to test before sharing.');
    } catch(e) {
      output.innerHTML='<div class="empty-qr"><b>Could not create this QR code.</b><small>Try shorter content.</small></div>';
      download.disabled=true; copy.disabled=true;
      setStatus('This content may be too long for a QR code. Try a shorter version.',true);
    }
  }
  type.addEventListener('change',renderFields);
  generate.addEventListener('click',makeQr);
  [dark,light].forEach(el=>el.addEventListener('input',()=> {
    const label=el.parentElement.querySelector('span'); if(label) label.textContent=el.value.toUpperCase();
    if(currentContent) makeQr();
  }));
  download.addEventListener('click',()=>{
    const canvas=output.querySelector('canvas');
    const img=output.querySelector('img');
    let url='';
    if(canvas) url=canvas.toDataURL('image/png');
    else if(img) url=img.src;
    if(!url) { setStatus('Generate a QR code first.',true); return; }
    const a=document.createElement('a'); a.href=url; a.download='toolora-qr-code.png'; document.body.appendChild(a); a.click(); a.remove();
  });
  copy.addEventListener('click',async()=>{
    if(!currentContent) return;
    try { await navigator.clipboard.writeText(currentContent); setStatus('QR content copied to clipboard.'); }
    catch { setStatus('Clipboard access is unavailable in this browser.',true); }
  });
  renderFields();
})();