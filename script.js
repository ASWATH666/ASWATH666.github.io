const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Start the diagrams when they scroll into view.
const onView = (el, run, threshold = 0.15) => {
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); run(el); }
  }, { threshold });
  io.observe(el);
};

const links = [...document.querySelectorAll('nav a')];
const sections = links.map(a => document.querySelector(a.hash));
let queued = false;
const onScroll = () => {
  queued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  $('progress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  let current = sections.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * 0.4);
  if (max > 0 && scrollY >= max - 2) current = sections.length - 1;
  links.forEach((a, i) => i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  // Background colours follow the section being read.
  document.documentElement.dataset.tone = current < 0 ? 'top' : sections[current].id;
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();

// Energy meter: before and after calibration.
const phasor = $('phasor');
const readings = { before: ['0.975', '145 var'], after: ['1.000', 'under 1 var'] };
let touched = false;
const calibrate = state => {
  phasor.classList.toggle('after', state === 'after');
  phasor.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.state === state)));
  [$('pf').textContent, $('var').textContent] = readings[state];
};
phasor.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { touched = true; calibrate(b.dataset.state); }));
if (!calm) onView(phasor, () => setTimeout(() => { if (!touched) calibrate('after'); }, 1200), 0.6);

// Gateway: send a packet along the path, and switch uplink on request.
const path = $('path');
const send = () => { path.classList.remove('send'); void path.offsetWidth; path.classList.add('send'); };
onView(path, send, 0.6);
let onLte = false;
$('drop').addEventListener('click', () => {
  onLte = !onLte;
  path.classList.toggle('lte', onLte);
  $('uplink').querySelector('b').textContent = onLte ? 'LTE' : 'Wi-Fi';
  $('uplink').querySelector('span').textContent = onLte ? 'Wi-Fi is down' : 'LTE on standby';
  $('drop').textContent = onLte ? 'Restore the Wi-Fi' : 'Drop the Wi-Fi';
  $('status').textContent = onLte ? 'Wi-Fi lost. Telemetry has moved to LTE.' : 'Telemetry is going out over Wi-Fi.';
  send();
});

// Protocols. Set `used` to a sentence about your own work; leave it empty to hide that line.
const protocols = {
  wifi: { about: 'Fast local link for devices near a router.', used: 'provisioning and failover on the solar gateway, and the NAT range extender.' },
  ble: { about: 'Low-power link for wearables, sensors and phones, organised as GATT services.', used: 'connecting medical wearables to ESP32-S3 gateways, decoding health profiles into JSON, and my LE Audio scanner.' },
  zwave: { about: 'Low-power sub-GHz mesh for smart home devices. Mains-powered nodes relay messages for the others.', used: 'integrating a third-party thermostat with the Rently smart home hub, filtering out wrong readings, and cutting battery drain with node ID randomization.' },
  lora: { about: 'Long-range, low-power sub-GHz radio for small messages, such as readings from remote sensors.', used: '' },
  lte: { about: 'Cellular uplink for sites without dependable Wi-Fi.', used: 'the solar gateway, with a modem over PPP, automatic APN selection and link health checks.' },
  modbus: { about: 'Wired industrial bus where one controller polls many devices.', used: 'reading solar inverters from the ESP32-S3 gateway.' }
};
const buttons = [...$('protos').querySelectorAll('button')];
buttons.forEach(btn => btn.addEventListener('click', () => {
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  const p = protocols[btn.dataset.proto];
  const title = document.createElement('h3');
  title.textContent = btn.querySelector('b').textContent;
  const about = document.createElement('p');
  about.textContent = p.about;
  $('detail').replaceChildren(title, about);
  if (p.used) {
    const used = document.createElement('p');
    const label = document.createElement('b');
    label.textContent = "Where I've used it: ";
    used.append(label, p.used);
    $('detail').append(used);
  }
}));

// Light and dark theme. A visitor's choice is remembered; otherwise the device setting is followed.
const root = document.documentElement;
const themeButton = $('theme');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const showTheme = theme => {
  root.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
};
let saved = null;
try { saved = localStorage.getItem('theme'); } catch {}
showTheme(saved || (systemDark.matches ? 'dark' : 'light'));
themeButton.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  showTheme(theme);
  try { localStorage.setItem('theme', theme); } catch {}
});
systemDark.addEventListener('change', e => {
  let chosen = null;
  try { chosen = localStorage.getItem('theme'); } catch {}
  if (!chosen) showTheme(e.matches ? 'dark' : 'light');
});
