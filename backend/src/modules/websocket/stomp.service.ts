import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import * as http from 'http';
import * as WebSocket from 'ws';

interface Subscription {
  id: string;
  destination: string;
  ws: WebSocket;
}

@Injectable()
export class StompService implements OnModuleDestroy {
  private readonly logger = new Logger(StompService.name);
  private wss: WebSocket.Server;
  private subscriptions: Map<string, Subscription[]> = new Map();
  private subscribeCallbacks: Map<string, (ws: WebSocket) => void> = new Map();

  onSubscribe(destination: string, cb: (ws: WebSocket) => void) {
    this.subscribeCallbacks.set(destination, cb);
  }

  sendToClient(ws: WebSocket, destination: string, subId: string, data: object) {
    if (ws.readyState !== WebSocket.OPEN) return;
    try {
      const body = JSON.stringify(data);
      ws.send(this.buildFrame('MESSAGE', {
        destination,
        'content-type': 'application/json',
        'message-id': `${Date.now()}`,
        subscription: subId,
      }, body));
    } catch { /* ignore */ }
  }

  attach(httpServer: http.Server, path = '/ws/websocket') {
    this.wss = new WebSocket.Server({ noServer: true });

    // Intercept HTTP upgrade requests for our WebSocket path
    httpServer.on('upgrade', (request, socket, head) => {
      const url = request.url?.split('?')[0];
      if (url === path) {
        this.wss.handleUpgrade(request, socket as any, head, (ws) => {
          this.wss.emit('connection', ws, request);
        });
      }
    });

    this.wss.on('connection', (ws: WebSocket) => {
      this.logger.debug('WebSocket client connected');

      ws.on('message', (data: WebSocket.RawData) => {
        try {
          const raw = data.toString();
          const frame = this.parseFrame(raw);
          if (frame) this.handleFrame(frame, ws);
        } catch (e) {
          this.logger.error(`Frame error: ${e.message}`);
        }
      });

      ws.on('close', () => {
        this.logger.debug('WebSocket client disconnected');
        this.removeClient(ws);
      });

      ws.on('error', (err: any) => {
        if (['ECONNRESET', 'EPIPE'].includes(err?.code)) return;
        this.logger.error(`WS error: ${err.message}`);
      });
    });

    this.logger.log(`Native WebSocket STOMP attached at ${path}`);
  }

  private handleFrame(frame: { command: string; headers: Record<string, string>; body: string }, ws: WebSocket) {
    switch (frame.command) {
      case 'CONNECT':
      case 'STOMP':
        this.send(ws, this.buildFrame('CONNECTED', { version: '1.2', 'heart-beat': '0,0' }));
        break;

      case 'SUBSCRIBE': {
        const destination = frame.headers['destination'];
        const subId = frame.headers['id'];
        if (!destination || !subId) break;
        if (!this.subscriptions.has(destination)) this.subscriptions.set(destination, []);
        const exists = this.subscriptions.get(destination)!.some(s => s.id === subId && s.ws === ws);
        if (!exists) {
          this.subscriptions.get(destination)!.push({ id: subId, destination, ws });
          // Notify registered callback so simulator can send initial data to this client
          const cb = this.subscribeCallbacks.get(destination);
          if (cb) cb(ws);
        }
        this.logger.debug(`SUBSCRIBE ${destination} [${subId}]`);
        break;
      }

      case 'UNSUBSCRIBE': {
        const subId = frame.headers['id'];
        this.subscriptions.forEach((subs, dest) => {
          this.subscriptions.set(dest, subs.filter(s => !(s.id === subId && s.ws === ws)));
        });
        break;
      }

      case 'SEND':
        // client → server messages (not needed for now)
        break;

      case 'DISCONNECT':
        this.removeClient(ws);
        if (frame.headers['receipt']) {
          this.send(ws, this.buildFrame('RECEIPT', { 'receipt-id': frame.headers['receipt'] }));
        }
        ws.close();
        break;

      case 'PING':
      case '\n':
        // heart-beat
        break;
    }
  }

  broadcast(destination: string, data: object) {
    const subs = this.subscriptions.get(destination);
    if (!subs || subs.length === 0) return;

    const body = JSON.stringify(data);
    const dead: WebSocket[] = [];

    subs.forEach((sub) => {
      if (sub.ws.readyState !== WebSocket.OPEN) {
        dead.push(sub.ws);
        return;
      }
      try {
        const frame = this.buildFrame('MESSAGE', {
          destination,
          'content-type': 'application/json',
          'message-id': `${Date.now()}`,
          subscription: sub.id,
        }, body);
        sub.ws.send(frame);
      } catch {
        dead.push(sub.ws);
      }
    });

    if (dead.length) dead.forEach(ws => this.removeClient(ws));
  }

  private removeClient(ws: WebSocket) {
    this.subscriptions.forEach((subs, dest) => {
      this.subscriptions.set(dest, subs.filter(s => s.ws !== ws));
    });
  }

  private send(ws: WebSocket, frame: string) {
    if (ws.readyState === WebSocket.OPEN) {
      try { ws.send(frame); } catch { /* ignore */ }
    }
  }

  private parseFrame(raw: string): { command: string; headers: Record<string, string>; body: string } | null {
    // Handle heart-beat frames (just a newline)
    if (raw.trim() === '' || raw === '\n' || raw === '\r\n') return { command: 'PING', headers: {}, body: '' };

    const nullIdx = raw.indexOf('\0');
    const frameStr = nullIdx >= 0 ? raw.slice(0, nullIdx) : raw;
    const lines = frameStr.split('\n').map(l => l.replace(/\r$/, ''));

    let i = 0;
    // skip leading empty lines
    while (i < lines.length && lines[i].trim() === '') i++;
    if (i >= lines.length) return null;

    const command = lines[i].trim();
    i++;

    const headers: Record<string, string> = {};
    while (i < lines.length && lines[i].trim() !== '') {
      const sep = lines[i].indexOf(':');
      if (sep > 0) {
        headers[lines[i].slice(0, sep).trim()] = lines[i].slice(sep + 1).trim();
      }
      i++;
    }

    const body = lines.slice(i + 1).join('\n').replace(/\0$/, '').trim();
    return { command, headers, body };
  }

  private buildFrame(command: string, headers: Record<string, string>, body = ''): string {
    let frame = command + '\n';
    for (const [k, v] of Object.entries(headers)) {
      frame += `${k}:${v}\n`;
    }
    frame += '\n' + body + '\0';
    return frame;
  }

  onModuleDestroy() {
    this.subscriptions.clear();
    this.wss?.close();
  }
}
