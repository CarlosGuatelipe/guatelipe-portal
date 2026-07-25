/**
 * Camada de tempo real (Socket.IO). Autentica o socket lendo o mesmo cookie
 * HttpOnly do JWT, coloca cada usuário numa sala (room) própria e expõe
 * emitToUser() para as rotas empurrarem eventos após mutações no CRM/portal.
 */
import { Server } from 'socket.io';
import * as cookie from 'cookie';
import { config } from './config.js';
import { verifyToken, tokenFromCookieHeader } from './lib/token.js';

let io = null;

export function initRealtime(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: config.allowedOrigins, credentials: true },
  });

  // Middleware de autenticação do socket
  io.use((socket, next) => {
    const token = tokenFromCookieHeader(socket.handshake.headers.cookie, cookie.parse);
    const payload = token && verifyToken(token);
    if (!payload) return next(new Error('unauthorized'));
    socket.userId = payload.sub;
    next();
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    socket.emit('ready', { userId: socket.userId });
  });

  return io;
}

/** Emite um evento apenas para as conexões do usuário dono do dado. */
export function emitToUser(userId, event, payload) {
  if (io) io.to(`user:${userId}`).emit(event, payload);
}

export function getIo() { return io; }
