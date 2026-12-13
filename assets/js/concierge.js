/* Hayat Grand concierge: a rule-based assistant that answers common questions
   from the hotel's own facts and hands bookings to the team on WhatsApp. */
(() => {
  const {ROOMS, WA, fmt, esc, dates, booking} = window.HG;
  const $ = s => document.querySelector(s);
  const chat = $('#chat'), log = $('#log'), chipsEl = $('#chips'), fab = $('#fab'), go = $('#chatGo'), teaser = $('#teaser');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TEL = '+92 313 8016777';
  const waLink = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
  const BEST = {single: 'Solo and business travellers', double: 'Couples', twin: 'Friends, colleagues or small families', family: 'Families of up to 4', interconnected: 'Large families and groups of up to 6'};
  const store = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }};

  // ---------- rendering ----------
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const add = (who, html) => { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; log.appendChild(d); scroll(); return d; };
  const chips = list => { chipsEl.innerHTML = list.map(c => `<button type="button" data-q="${esc(c)}">${esc(c)}</button>`).join(''); };
  let busy = false;
  const say = (html, next) => new Promise(res => {
    const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(t); scroll();
    setTimeout(() => { t.remove(); const d = add('bot', html); if (next) chips(next); res(d); }, reduce ? 0 : 450 + Math.min(900, html.length * 4));
  });

  // ---------- knowledge ----------
  const roomList = () => `Here are our five room types. Every rate includes breakfast (per night, plus GST):<div class="rm">${ROOMS.map(r => `<button type="button" data-room="${r.id}"><img src="assets/img/${r.img}.webp" alt=""><span>${esc(r.name)} · PKR ${fmt(r.price)}<small>${esc(r.guests)} · ${esc(r.bed)}</small></span></button>`).join('')}</div>`;
  const roomCard = r => `<div class="card"><img src="assets/img/${r.img}.webp" alt="${esc(r.name)}"><div><b>${esc(r.name)}</b>PKR ${fmt(r.price)} per night + GST · breakfast included<br>${esc(r.guests)} · ${esc(r.bed)} · ${esc(r.size)}<br><span style="color:#7C7166">Best for: ${esc(BEST[r.id])}</span></div></div>${esc(r.desc)}`;
  const bookForm = (roomId = '') => {
    const id = 'bf' + Math.random().toString(36).slice(2, 7);
    return `Let’s check availability. Fill this in and I’ll send your request to the hotel:<form class="bf" id="${id}" data-bf><label>Check in<input type="date" name="in" required></label><label>Check out<input type="date" name="out" required></label><label>Guests<select name="g"><option>1 adult</option><option selected>2 adults</option><option>2 adults, 1 child</option><option>2 adults, 2 children</option><option>3 adults</option><option>4 adults</option><option>5–6 guests</option></select></label><label>Room<select name="r"><option value="">Any room</option>${ROOMS.map(r => `<option value="${r.id}"${r.id === roomId ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label><label>Your name<input name="n" autocomplete="name" required></label><label>Phone / WhatsApp<input name="p" type="tel" autocomplete="tel" required pattern="[0-9+ ()-]{7,}" placeholder="03xx xxxxxxx"></label><button>Send my request</button></form>`;
  };
  const MAIN = ['Rooms & prices', 'Book a room', 'Marriage hall', 'Rent a car', 'Location', 'Family rooms', 'Talk to the team'];

  const intents = [
    {k: /\b(hi|hello|hey|salam|salaam|aoa|assalam|asalam|good (morning|evening|afternoon))\b/, r: () => say('Wa alaikum assalam, and welcome to Hayat Grand! 😊 I can tell you about our rooms and prices, our location in F-7/2, or help you check dates. What would you like to know?', MAIN)},
    {k: /\b(marriage|wedding|shadi|shaadi|mehndi|mehendi|valima|walima|barat|baraat|nikah|engagement|function|marquee|banquet)\b/, r: () => say('Yes, Hayat Grand has a marriage hall for weddings and family functions: mehndi, nikah, valima, engagements and more. Your out-of-town guests can stay in our rooms under the same roof, and our kitchen cooks seven cuisines for the menu. Hall availability, guest numbers and packages are confirmed by our team.<a class="wa-go" href="' + waLink('Hello Hayat Grand, I would like to ask about the marriage hall for an event.') + '" target="_blank" rel="noopener">Ask about the marriage hall</a>', ['Rooms & prices', 'Rent a car', 'Talk to the team'])},
    {k: /\b(book|booking|reserve|reservation|availability|available|vacant|khali|check in|checkin|stay on|dates?)\b/, r: () => book()},
    {k: /\b(single)\b/, r: () => room('single')}, {k: /\b(double room|king)\b/, r: () => room('double')}, {k: /\b(twin)\b/, r: () => room('twin')},
    {k: /\b(interconnect|connecting|connected|6 (people|guests|persons)|six)\b/, r: () => room('interconnected')},
    {k: /\b(family|families|kids|children|bachay|bachon|4 (people|guests|persons))\b/, r: () => say(`For families we suggest:\n• Family Room: up to 4 guests, 1 king + 2 single beds, PKR ${fmt(14000)}\n• Interconnected: two linked rooms with a connecting door, up to 6 guests, PKR ${fmt(16000)}\n• Twin Double Bed: two double beds, PKR ${fmt(12000)}\nAll rates per night + GST, breakfast included.`, ['Family Room', 'Interconnected', 'Book a room', 'Talk to the team'])},
    {k: /\b(food|dinner|lunch|restaurant|cuisine|menu|khana|room service|eat)\b/, r: () => say('Our kitchen cooks seven cuisines: Pakistani, Continental, Italian, Turkish, Afghani, Thai and Chinese. Room service runs 24 hours, and breakfast is included in your rate.', ['Rooms & prices', 'Book a room'])},
    {k: /\b(rooms?|price|prices|rate|rates|rent|tariff|cost|charges|kiraya|kiraaya|kitna|kitne|paise|pkr|rupees|cheap|cheapest|budget)\b/, r: () => say(roomList(), ['Book a room', 'Family rooms', 'Is breakfast included?', 'Location'])},
    {k: /\b(breakfast|nashta|nashtay|morning meal)\b/, r: () => say('Yes! Breakfast is included in every room rate, every morning. 🍳', ['Rooms & prices', 'Food & room service', 'Book a room'])},
    {k: /\b(where|location|address|located|kahan|kidhar|map|direction|directions|f-?7|near|nearby|distance)\b/, r: () => say(`We’re at House No. 10, Street No. 20, F-7/2, Islamabad, a few minutes from Jinnah Super Market (F-7 Markaz) and about 5 minutes’ drive from Blue Area.\n<a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('House 10, Street 20, F-7/2, Islamabad')}" target="_blank" rel="noopener">Get directions on Google Maps →</a>`, ['Airport transfer', 'Rooms & prices', 'Book a room'])},
    {k: /\b(airport|pick ?up|drop|transport|car|rent a car|rent|taxi|driver|tour|murree|travel|gari|gaari)\b/, r: () => say('We arrange car hire with drivers, plus tours around Islamabad and to Murree, on request. Islamabad International Airport is about 40 minutes’ drive away. Message our team with your flight time and they’ll arrange it.', ['Talk to the team', 'Book a room'])},
    {k: /\b(wifi|wi-fi|internet|ac|air ?condition|heating|heater|tv|minibar|hot water|amenit|facilit|power|backup|ups|generator|light)\b/, r: () => say('Every room has heating and air-conditioning, satellite TV, a minibar and hot water around the clock. Wi-Fi is free throughout the house, and UPS plus a generator keep the power on.', ['Rooms & prices', 'Other services', 'Book a room'])},
    {k: /\b(laundry|dry ?clean|iron|clothes|kapray)\b/, r: () => say('Laundry and dry cleaning come back the same day if you hand them in before 10:00 a.m.', ['Other services', 'Book a room'])},
    {k: /\b(doctor|medical|sick|emergency|clinic)\b/, r: () => say('A doctor is on call 24/7 for our guests. Just tell reception.', ['Other services', 'Talk to the team'])},
    {k: /\b(conference|meeting|seminar|hall|corporate|business)\b/, r: () => say('Our conference room seats 35 to 45 guests and can be catered from our kitchen. Message the team with your date and group size for a quote.', ['Talk to the team', 'Rooms & prices'])},
    {k: /\b(services?|other)\b/, r: () => say('Our services:\n• Breakfast included\n• 24-hour room service, seven cuisines\n• Same-day laundry (before 10 a.m.)\n• Doctor on call 24/7\n• Car hire & Murree tours\n• Marriage hall for weddings & events\n• Conference room for 35–45\n• Free Wi-Fi, UPS & generator', ['Rooms & prices', 'Book a room'])},
    {k: /\b(open|24|night|late|midnight|reception|timing|time)\b/, r: () => say('Our reception is open 24 hours, so you can arrive at any time, day or night. For exact check-in and check-out times on your dates, our team will confirm when you book.', ['Book a room', 'Talk to the team'])},
    {k: /\b(discount|offer|deal|long stay|weekly|monthly|less|kam|negotiat)\b/, r: () => say('For long stays or group bookings, our team can tell you about the best rate for your dates. Message them on WhatsApp and mention how many nights you need.', ['Talk to the team', 'Rooms & prices'])},
    {k: /\b(review|rating|recommend|good|safe)\b/, r: () => say('Every guest who has reviewed us on Facebook recommends Hayat Grand (100%, 20 reviews). <a href="https://www.facebook.com/HGrandGuestHouse/reviews" target="_blank" rel="noopener">Read the reviews →</a>', ['Rooms & prices', 'Book a room'])},
    {k: /\b(parking|park)\b/, r: () => say('Please check parking with our team. They’ll let you know what’s available for your dates.', ['Talk to the team'])},
    {k: /\b(pay|payment|card|cash|advance|deposit|cancel|refund)\b/, r: () => say('Payment and cancellation terms are confirmed by our team at the time of booking. Message them on WhatsApp and they’ll explain.', ['Talk to the team', 'Book a room'])},
    {k: /\b(contact|call|phone|number|whatsapp|human|person|team|agent|staff|talk)\b/, r: () => say(`You can reach our team any time:\n📞 <a href="tel:+923138016777">${TEL}</a>\n✉️ <a href="mailto:info@hayatgrand.com">info@hayatgrand.com</a><a class="wa-go" href="${waLink('Hello Hayat Grand, I have a question.')}" target="_blank" rel="noopener">Chat with the team on WhatsApp</a>`, ['Book a room', 'Rooms & prices'])},
    {k: /\b(thanks?|thank you|shukriya|shukria|jazak|ok|okay|great|nice)\b/, r: () => say('You’re welcome! Anything else I can help with?', MAIN)},
  ];

  const room = id => { const r = ROOMS.find(x => x.id === id); return say(roomCard(r), [`Book the ${r.name}`, 'Rooms & prices', 'Family rooms']).then(() => { pendingRoom = id; }); };
  let pendingRoom = '';
  const book = (id = pendingRoom) => say(bookForm(id), ['Rooms & prices', 'Location', 'Talk to the team']).then(d => {
    const f = d.querySelector('[data-bf]'); dates(f.elements.in, f.elements.out);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const d = {checkIn: f.elements.in.value, checkOut: f.elements.out.value, guests: f.elements.g.value, roomId: f.elements.r.value, name: f.elements.n.value.trim(), phone: f.elements.p.value.trim(), source: 'Website chat assistant'};
      const b = booking(d);
      [...f.elements].forEach(x => x.disabled = true);
      add('me', esc(b.summary));
      try {
        await HG.sendRequest(d);
        say(`Done! ✅ Your request has been sent to the hotel:\n<b>${esc(b.summary)}</b>\nOur team will contact you on ${esc(d.phone)} to confirm availability and the final rate. If you’d like a faster reply, you can also send it on WhatsApp.<a class="wa-go" href="${b.url}" target="_blank" rel="noopener">Also send on WhatsApp</a>`, ['Rooms & prices', 'Location', 'Talk to the team']);
      } catch (err) {
        say(`Sorry, I couldn’t send that to the hotel just now. Please send it on WhatsApp instead, it only takes a tap:<a class="wa-go" href="${b.url}" target="_blank" rel="noopener">Send on WhatsApp</a>`, ['Talk to the team', 'Book a room']);
      }
    });
  });

  const answer = q => {
    const t = q.toLowerCase().replace(/[’']/g, '').trim();
    const bookRoom = t.match(/^book the (.+)$/);
    if (bookRoom) { const r = ROOMS.find(x => x.name.toLowerCase() === bookRoom[1]); return book(r ? r.id : ''); }
    const exact = ROOMS.find(x => x.name.toLowerCase() === t); if (exact) return room(exact.id);
    if (/^(talk to the team)$/.test(t)) return intents.find(i => i.k.test('team')).r();
    const hit = intents.find(i => i.k.test(t));
    if (hit) return hit.r();
    return say(`I’m not sure about that one. Our team can answer it on WhatsApp:<a class="wa-go" href="${waLink('Hello Hayat Grand, ' + q)}" target="_blank" rel="noopener">Ask the team on WhatsApp</a>`, MAIN);
  };
  const ask = q => { if (!q || busy) return; busy = true; add('me', esc(q)); chipsEl.innerHTML = ''; Promise.resolve(answer(q)).finally(() => { busy = false; }); };

  // ---------- open / close ----------
  let started = false;
  const open = () => {
    document.getElementById('drawer')?.classList.remove('open');
    chat.classList.add('open'); fab.classList.add('open'); fab.classList.remove('away'); go.setAttribute('aria-expanded', 'true'); teaser.classList.remove('show'); store.set('hg-teaser', '1');
    if (!started) { started = true; say('Assalam-o-Alaikum, and welcome to Hayat Grand! 👋\nI’m the guest house’s automated assistant. I can tell you about rooms and prices, our location in F-7/2, our services, or help you check dates.', MAIN); }
    setTimeout(() => $('#chatText').focus({preventScroll: true}), 350);
  };
  const close = () => { chat.classList.remove('open'); fab.classList.remove('open'); go.setAttribute('aria-expanded', 'false'); go.focus({preventScroll: true}); fab.classList.toggle('away', scrollY <= innerHeight * .55); };
  go.addEventListener('click', () => chat.classList.contains('open') ? close() : open());
  $('#chatX').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' && chat.classList.contains('open')) close(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-open-chat]'); if (b) { e.preventDefault(); open(); if (b.dataset.q) setTimeout(() => ask(b.dataset.q), 300); } });
  chipsEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.dataset.q); });
  log.addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) { add('me', esc(ROOMS.find(r => r.id === b.dataset.room).name)); room(b.dataset.room); } });
  $('#chatIn').addEventListener('submit', e => { e.preventDefault(); const i = $('#chatText'); const q = i.value.trim(); i.value = ''; ask(q); });
  // floating buttons appear once the visitor scrolls past the hero (the hero has its own booking bar)
  let past = false;
  const onScroll = () => { past = scrollY > innerHeight * .55; fab.classList.toggle('away', !past && !chat.classList.contains('open')); if (!past) teaser.classList.remove('show'); };
  addEventListener('scroll', onScroll, {passive: true}); onScroll();
  // teaser: once per visitor, after they start looking around; hides itself after a while
  if (!store.get('hg-teaser')) {
    const tryTeaser = () => { if (past && !chat.classList.contains('open')) { teaser.classList.add('show'); setTimeout(() => teaser.classList.remove('show'), 14000); removeEventListener('scroll', waitT); clearInterval(iv); } };
    const waitT = () => tryTeaser(); let iv = setTimeout(() => { addEventListener('scroll', waitT, {passive: true}); tryTeaser(); }, 6000);
  }
  teaser.addEventListener('click', e => { if (e.target.closest('#teaserX')) { teaser.classList.remove('show'); store.set('hg-teaser', '1'); return; } open(); });
  teaser.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  window.HGChat = {open, ask};
})();
