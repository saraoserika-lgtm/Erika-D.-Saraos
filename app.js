const $ = id => document.getElementById(id);
const load = (k, d) => JSON.parse(localStorage.getItem(k)) ?? d;
const store = (k, v) => localStorage.setItem(k, JSON.stringify(v));
let me = load('me', null), savedOnly = false;

// Sample photos from picsum.photos (needs internet)
const samples = ['Morning calm', 'Weekend escape', 'Study break', 'Fresh ideas', 'Slow days', 'Wanderlust', 'Golden hour', 'Little details', 'Open road', 'Quiet corner', 'Daydream', 'New heights']
  .map((title, i) => ({ id: i + 1, title, desc: 'A sample pin to get your board started.', image: `https://picsum.photos/seed/pinboard${i}/500/${[700, 400, 600, 500][i % 4]}` }));

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}
function render() {
  $('auth').hidden = !!me;
  $('app').hidden = $('nav').hidden = !me;
  if (!me) return;
  const s = $('search').value.toLowerCase(), saves = load('saves_' + me, []);
  const pins = [...load('pins', []), ...samples].filter(p => (p.title + ' ' + p.desc).toLowerCase().includes(s) && (!savedOnly || saves.includes(p.id)));
  $('empty').hidden = pins.length > 0;
  $('grid').replaceChildren(...pins.map(p =>
    el('button', { className: 'pin', onclick: () => open_(p) }, el('img', { src: p.image, alt: '' }), el('span', { textContent: p.title }))));
}
function open_(p) {
  const saves = load('saves_' + me, []), has = saves.includes(p.id);
  const done = () => { $('view').close(); render(); };
  const box = [el('img', { src: p.image, alt: '' }), el('h2', { textContent: p.title }), el('p', { textContent: 'By ' + (p.owner || 'PinBoard') }), el('p', { textContent: p.desc }),
    el('button', { textContent: has ? 'Remove from saved' : 'Save', onclick: () => { store('saves_' + me, has ? saves.filter(i => i !== p.id) : [...saves, p.id]); done(); } })];
  if (p.owner === me) box.push(el('button', { className: 'alt', textContent: 'Delete pin', onclick: () => { store('pins', load('pins', []).filter(x => x.id !== p.id)); done(); } }));
  box.push(el('button', { className: 'alt', textContent: 'Close', onclick: done }));
  $('view').replaceChildren(...box);
  $('view').showModal();
}
$('auth').onsubmit = async e => {
  e.preventDefault();
  const name = $('user').value.trim(), users = load('users', {});
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name + $('pass').value));
  const hash = Array.from(new Uint8Array(bytes)).join('.');
  if (e.submitter.value === 'register') {
    if (Object.hasOwn(users, name)) return $('msg').textContent = 'That username is taken.';
    users[name] = hash; store('users', users);
  } else if (users[name] !== hash) return $('msg').textContent = 'Wrong username or password.';
  me = name; store('me', me); $('auth').reset(); $('msg').textContent = ''; render();
};
$('add').onsubmit = async e => {
  e.preventDefault();
  try {
    const img = await createImageBitmap($('file').files[0]);
    const scale = Math.min(1, 700 / img.width);
    const c = el('canvas', { width: img.width * scale, height: img.height * scale });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    store('pins', [{ id: Date.now(), owner: me, title: $('title').value, desc: $('desc').value, image: c.toDataURL('image/jpeg', 0.7) }, ...load('pins', [])]);
    $('add').reset(); render();
  } catch { alert('Could not add the pin. Use an image file; storage may also be full.'); }
};
$('search').oninput = render;
$('home').onclick = () => { savedOnly = false; render(); };
$('savedLink').onclick = () => { savedOnly = true; render(); };
$('logout').onclick = () => { me = null; store('me', null); render(); };
render();
