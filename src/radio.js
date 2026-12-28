// Una sola radio para toda la app: sigue sonando aunque se cierre el modo Estar.
const st = (x) => `https://playerservices.streamtheworld.com/api/livestream-redirect/${x}`, md = (x) => `https://mdstrm.com/audio/${x}/icecast.audio`;
/** nombre, qué suena (es, en), señal en vivo abierta de cada emisora. */
export const EMISORAS = [
  ['Beethoven', 'Clásica', 'Classical', 'https://unlimited4-us.dps.live/beethovenfm/aac/icecast.audio'],
  ['Sonar', 'Rock e indie', 'Rock and indie', md('5c915724519bce27671c4d15')],
  ['Futuro', 'Rock clásico', 'Classic rock', st('FUTUROAAC.aac')],
  ['Rock & Pop', 'Rock', 'Rock', st('ROCK_AND_POPAAC_SC')],
  ['Concierto', 'Años 80 y 90', '80s and 90s', st('CONCIERTOAAC.aac')],
  ['Play', 'Pop en inglés', 'Pop', md('5c8d6406f98fbf269f57c82c')],
  ['Los 40', 'Pop actual', 'Current pop', st('LOS40_CHILEAAC.aac')],
  ['Activa', 'Pop y baile', 'Pop and dance', st('ACTIVA_SC')],
  ['Romántica', 'Baladas', 'Ballads', md('639b78f7ff35df084fa7f964')],
  ['Imagina', 'Música en español e inglés', 'Soft hits', st('IMAGINA_SC')],
  ['FM Dos', 'Baladas y clásicos', 'Soft classics', st('FMDOSAAC_SC')],
  ['Corazón', 'Tropical y popular', 'Latin popular', st('CORAZON_SC')],
  ['Pudahuel', 'Popular', 'Popular', st('PUDAHUEL_SC')],
  ['Positiva', 'Éxitos', 'Hits', 'https://unlimited4-us.dps.live/positiva/aac/icecast.audio'],
  ['Festival', 'Música y compañía', 'Music and talk', 'https://stream.festival.cl/1'],
  ['Duna', 'Conversación y música', 'Talk and music', md('67f42f96e464d19a6eda3c7d')],
  ['Infinita', 'Conversación', 'Talk', md('639b791cea22540890cd1d8b')],
  ['El Conquistador', 'Música y conversación', 'Music and talk', 'https://stream10.usastreams.com/9314/stream/'],
  ['Cooperativa', 'Noticias', 'News', 'https://unlimited3-cl.dps.live/cooperativafm/mp3/icecast.audio'],
  ['Bío-Bío', 'Noticias', 'News', 'https://unlimited3-cl.dps.live/biobiosantiago/mp3/icecast.audio'],
  ['ADN', 'Noticias y deportes', 'News and sports', st('ADNAAC.aac')],
].map(([nombre, es, en, url]) => ({ nombre, es, en, url }));

const guardado = (k, base) => { try { return JSON.parse(localStorage.getItem(k)) ?? base; } catch { return base; } };
const esEmisora = (e) => typeof e?.nombre === 'string' && /^https:\/\//.test(e.url ?? '');
class Radio extends EventTarget {
  #audio = null; #intento = 0;
  propias = [];
  estado = 'apagada'; // apagada, conectando, sonando, error
  constructor() {
    super();
    this.propias = [guardado('radios', [])].flat().filter(esEmisora);
    const u = guardado('radio', {});
    this.actual = this.todas().find((e) => e.url === u.url) ?? EMISORAS[0];
    this.volumen = u.volumen >= 0 && u.volumen <= 1 ? u.volumen : .5;
  }
  todas() { return [...this.propias, ...EMISORAS]; }
  get encendida() { return this.estado === 'sonando' || this.estado === 'conectando'; }
  #poner(e) {
    this.estado = e;
    // Windows muestra qué suena y atiende las teclas de música del teclado.
    const ms = globalThis.navigator?.mediaSession;
    if (ms) { ms.metadata = this.encendida ? new MediaMetadata({ title: this.actual.nombre, artist: 'Radio' }) : null; ms.playbackState = this.encendida ? 'playing' : 'paused'; }
    this.dispatchEvent(new Event('cambio'));
  }
  #recordar() { localStorage.setItem('radio', JSON.stringify({ url: this.actual.url, volumen: this.volumen })); }
  /** Al pausar se corta la señal; al volver se abre de nuevo, para oír lo que suena ahora. */
  pausar() { this.#intento++; const a = this.#audio; this.#audio = null; if (a) { a.pause(); a.removeAttribute('src'); a.load(); } this.#poner('apagada'); }
  async tocar(emisora = this.actual) {
    this.pausar();
    const yo = this.#intento, a = this.#audio = new Audio();
    this.actual = emisora; this.#recordar();
    a.volume = this.volumen; a.preload = 'none';
    const fallo = () => { if (yo === this.#intento) { this.pausar(); this.#poner('error'); } };
    a.addEventListener('playing', () => { if (yo === this.#intento) this.#poner('sonando'); });
    a.addEventListener('waiting', () => { if (yo === this.#intento) this.#poner('conectando'); });
    a.addEventListener('error', fallo); a.addEventListener('ended', fallo);
    a.src = emisora.url;
    this.#poner('conectando');
    const plazo = setTimeout(() => { if (yo === this.#intento && this.estado === 'conectando') fallo(); }, 15e3);
    try { await a.play(); } catch { fallo(); } finally { clearTimeout(plazo); }
  }
  alternar() { return this.encendida ? this.pausar() : this.tocar(); }
  saltar(paso) { const ts = this.todas(), i = ts.findIndex((e) => e.url === this.actual.url); return this.tocar(ts[(i + paso + ts.length) % ts.length]); }
  subir(v) { this.volumen = v; if (this.#audio) this.#audio.volume = v; this.#recordar(); }
  guardar(e) { if (!this.todas().some((x) => x.url === e.url)) { this.propias = [e, ...this.propias].slice(0, 40); this.#propias(); } }
  quitar(e) { this.propias = this.propias.filter((x) => x.url !== e.url); this.#propias(); }
  #propias() { localStorage.setItem('radios', JSON.stringify(this.propias)); this.dispatchEvent(new Event('cambio')); }
}
export const radio = new Radio();
for (const [accion, hacer] of [['play', () => radio.tocar()], ['pause', () => radio.pausar()], ['stop', () => radio.pausar()], ['previoustrack', () => radio.saltar(-1)], ['nexttrack', () => radio.saltar(1)]]) globalThis.navigator?.mediaSession?.setActionHandler(accion, hacer);
