// Servidor de respaldo de PONG 魂 en Cloudflare Workers + Durable Objects.
// Solo se usa cuando la conexión directa entre navegadores falla. Cada sala (código de 4 caracteres)
// vive en su propio Durable Object, ubicado en Sudamérica para que el lag sea bajo.
//
// Protocolo:  wss://<worker>/sala/ABCD?rol=host     → el anfitrión
//             wss://<worker>/sala/ABCD?rol=cliente  → cada jugador
//  - El anfitrión recibe {t:'relay-entra'|'relay-msg'|'relay-sale', id, d} y envía {to: id, d} o {to: id, cerrar: true}.
//  - Los jugadores envían y reciben los mensajes del juego tal cual.

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/sala\/([A-Za-z0-9]{4})$/);
    if (!m) return new Response('PONG 魂 · servidor de respaldo activo', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se esperaba WebSocket', { status: 426 });
    const id = env.SALAS.idFromName(m[1].toUpperCase());
    return env.SALAS.get(id, { locationHint: 'sam' }).fetch(req);
  },
};

const MAX_JUGADORES = 3;      // además del anfitrión
const MAX_MENSAJE = 64 * 1024;

export class Sala {
  constructor(state) {
    this.state = state;
    this.host = null;
    this.miembros = new Map();
    this.sig = 1;
  }

  async fetch(req) {
    const rol = new URL(req.url).searchParams.get('rol');
    const [cliente, servidor] = Object.values(new WebSocketPair());
    servidor.accept();

    if (rol === 'host') {
      if (this.host) { try { this.host.close(4001, 'Otro anfitrión tomó la sala'); } catch (e) {} }
      this.host = servidor;
      servidor.addEventListener('message', e => {
        if (typeof e.data !== 'string' || e.data.length > MAX_MENSAJE) return;
        let m;
        try { m = JSON.parse(e.data); } catch (err) { return; }
        const ws = this.miembros.get(String(m.to));
        if (!ws) return;
        try { if (m.cerrar) ws.close(4002, 'Sala llena'); else if (typeof m.d === 'string') ws.send(m.d); } catch (err) {}
      });
      servidor.addEventListener('close', () => {
        if (this.host !== servidor) return;
        this.host = null;
        for (const ws of this.miembros.values()) { try { ws.close(4003, 'El anfitrión salió'); } catch (e) {} }
        this.miembros.clear();
      });
    } else {
      if (!this.host || this.miembros.size >= MAX_JUGADORES) {
        servidor.close(this.host ? 4002 : 4004, this.host ? 'Sala llena' : 'Sala no encontrada');
        return new Response(null, { status: 101, webSocket: cliente });
      }
      const id = String(this.sig++);
      this.miembros.set(id, servidor);
      this.aHost({ t: 'relay-entra', id });
      servidor.addEventListener('message', e => {
        if (typeof e.data === 'string' && e.data.length <= MAX_MENSAJE) this.aHost({ t: 'relay-msg', id, d: e.data });
      });
      servidor.addEventListener('close', () => {
        if (this.miembros.delete(id)) this.aHost({ t: 'relay-sale', id });
      });
    }
    return new Response(null, { status: 101, webSocket: cliente });
  }

  aHost(m) { try { if (this.host) this.host.send(JSON.stringify(m)); } catch (e) {} }
}
