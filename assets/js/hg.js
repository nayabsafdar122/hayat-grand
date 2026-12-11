/* Shared Hayat Grand data and helpers for the concept pages. */
window.HG = (() => {
  const ROOMS = [
    {id: 'single', no: '101', name: 'Single Room', price: 7500, img: 'room-single', guests: '1 guest', bed: 'Queen bed', size: '25 m²',
     desc: 'Refined comfort for the solo traveller. Streamlined design and a warm, inviting feel make for an effortless stay, for business or a weekend away.',
     feat: ['Ergonomic desk and complimentary high-speed Wi-Fi', 'Plush bedding with luxury linens', 'Flat-screen TV, minibar and climate control', 'Spa-inspired shower with premium bath products']},
    {id: 'double', no: '102', name: 'Double Room', price: 10000, img: 'room-double', guests: '2 guests', bed: 'King bed', size: '32 m²',
     desc: 'Spacious and elegant, designed for couples, with deluxe amenities and a calm atmosphere that makes it easy to unwind.',
     feat: ['Heating and air-conditioning', 'Room service and laundry', '24/7 room service', 'Private garden view']},
    {id: 'twin', no: '103', name: 'Twin Double Bed', price: 12000, img: 'room-twin', guests: 'Families & groups', bed: 'Two double beds', size: 'Generous',
     desc: 'Double the comfort: two beds in a roomy, stylish space, ideal for families, friends or colleagues travelling together.',
     feat: ['Two double beds', 'Fridge and in-room entertainment', 'Generous, stylish space', 'Full access to hotel facilities and dining']},
    {id: 'family', no: '104', name: 'Family Room', price: 14000, img: 'room-family', guests: 'Up to 4 guests', bed: '1 king + 2 singles', size: '48 m²',
     desc: 'Crafted for families, with space to be together without giving up privacy.',
     feat: ['Multiple beds and a living area', 'TV, minibar and climate control', 'Balcony with city view', 'Priority services for families']},
    {id: 'interconnected', no: '105', name: 'Interconnected', price: 16000, img: 'room-interconnected', guests: 'Up to 6 guests', bed: 'Flexible beds', size: '64 m² combined',
     desc: 'Two linked rooms with an internal connecting door, ideal for large parties or several generations travelling together.',
     feat: ['Internal connecting door', 'Two en-suite bathrooms', 'Shared amenities for group comfort', 'Full access to hotel services']}
  ];
  const PHOTOS = [['g1', 'Twin room with emerald velvet headboard'], ['g6', 'Twin room with marble and ivory panels'], ['g8', 'Twin room with quilted ivory wall'], ['g4', 'Double room with sculpted black headboard'], ['g3', 'Twin room in blush tones'], ['g5', 'Twin room with leather headboards'], ['g9', 'Double room with striped wall'], ['g7', 'Twin room with stone feature wall'], ['g12', 'Suite seating area'], ['g2', 'Twin room with teal headboards'], ['g10', 'Seating area with TV wall'], ['g11', 'Room with lounge chairs']];
  const WA = '923138016777';
  const fmt = n => n.toLocaleString('en-US');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}); };
  const nights = (a, b) => { const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number); return Math.max(1, Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 864e5)); };
  // wires a check-in/check-out pair: sensible defaults, check-out always after check-in
  const dates = (inEl, outEl) => {
    const t = new Date(), tom = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1);
    inEl.value = iso(t); inEl.min = iso(t); outEl.value = iso(tom); outEl.min = iso(tom);
    inEl.addEventListener('change', () => { const [y, m, d] = inEl.value.split('-').map(Number); const n = iso(new Date(y, m - 1, d + 1)); outEl.min = n; if (outEl.value <= inEl.value) outEl.value = n; });
  };
  // builds the summary line and the WhatsApp link for a booking request
  const booking = ({checkIn, checkOut, guests, roomId, name}) => {
    const r = ROOMS.find(x => x.id === roomId), n = nights(checkIn, checkOut);
    const summary = `${r ? r.name : 'Any room'} · ${nice(checkIn)} → ${nice(checkOut)} · ${n} night${n > 1 ? 's' : ''} · ${guests}${r ? ` · est. PKR ${fmt(r.price * n)} + GST` : ''}`;
    const text = `Hello Hayat Grand, I would like to check availability.${name ? `\nName: ${name}` : ''}\nRoom: ${r ? r.name : 'Any room'}\nCheck-in: ${nice(checkIn)}\nCheck-out: ${nice(checkOut)} (${n} night${n > 1 ? 's' : ''})\nGuests: ${guests}`;
    return {summary, url: `https://wa.me/${WA}?text=${encodeURIComponent(text)}`};
  };
  // emails a booking request to the hotel through FormSubmit (formsubmit.co).
  // The first request sends an activation email to HOTEL_EMAIL; after it is confirmed, every request arrives as an email.
  const HOTEL_EMAIL = 'info@hayatgrand.com';
  const WEB3FORMS_KEY = '41998f40-650d-4b22-963c-596be0b6edbf';
  const sendRequest = async ({checkIn, checkOut, guests, roomId, name, phone, email, notes, source}) => {
    const r = ROOMS.find(x => x.id === roomId), n = nights(checkIn, checkOut);
    const body = {
      _subject: `New booking request: ${name || 'Guest'} · ${nice(checkIn)} → ${nice(checkOut)}`,
      _template: 'table', _captcha: 'false', ...(email ? {_replyto: email} : {}),
      'Guest name': name || '(not given)', 'Phone / WhatsApp': phone || '(not given)', 'Email': email || '(not given)',
      'Room': r ? `${r.name} (Room ${r.no})` : 'Any room', 'Check-in': nice(checkIn), 'Check-out': nice(checkOut),
      'Nights': String(n), 'Guests': guests, 'Estimated total': r ? `PKR ${fmt(r.price * n)} + GST` : '—',
      'Notes': notes || '—', 'Sent from': source || 'Website', 'Sent at': new Date().toLocaleString('en-GB', {timeZone: 'Asia/Karachi'}) + ' (PKT)'
    };
    const fields = Object.fromEntries(Object.entries(body).filter(([k]) => !k.startsWith('_')));
    const timed = (url, opts, ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return fetch(url, {...opts, signal: c.signal}).finally(() => clearTimeout(t)); };
    // 0) Web3Forms: emails the request to the inbox linked to this access key (the key is public by design)
    try {
      const r0 = await timed('https://api.web3forms.com/submit', {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'}, body: JSON.stringify({access_key: WEB3FORMS_KEY, subject: body._subject, from_name: 'Hayat Grand Website', ...(email ? {replyto: email} : {}), ...fields})}, 15000);
      const j0 = await r0.json().catch(() => ({}));
      if (r0.ok && j0.success) return true;
    } catch (e) {}
    // 1) the site's own sender (Gmail, set up in Vercel)
    try {
      const r1 = await timed('/api/book', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({subject: body._subject, fields})}, 15000);
      if (r1.ok) return true;
    } catch (e) {}
    // 2) backup: FormSubmit
    const res = await timed(`https://formsubmit.co/ajax/${HOTEL_EMAIL}`, {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'}, body: JSON.stringify(body)}, 15000);
    const j = await res.json().catch(() => ({}));
    if (!res.ok || String(j.success) !== 'true') throw new Error(j.message || 'Could not send');
    return true;
  };
  return {ROOMS, PHOTOS, WA, HOTEL_EMAIL, fmt, esc, iso, nice, dates, booking, sendRequest};
})();
