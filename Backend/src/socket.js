import { Server } from 'socket.io';
import { verificar } from './utils/jwt.js';
import Usuario from './models/seguridad/Usuario.js';

let io = null;

function iniciarSocket(httpServer, corsOrigin) {
  io = new Server(httpServer, {
    cors: { origin: corsOrigin === '*' ? true : corsOrigin },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const payload = verificar(token);
      const usuario = await Usuario.findById(payload.sub).select('activo');
      if (!usuario?.activo) throw new Error('Usuario inválido');
      socket.usuario = { id: String(usuario._id), rol: payload.rol };
      next();
    } catch {
      next(new Error('No autorizado'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`usuario:${socket.usuario.id}`);
    socket.join(`rol:${socket.usuario.rol}`);
  });

  return io;
}

function emitirNotificacion(notificacion) {
  if (!io) return;
  io.to(`usuario:${String(notificacion.destinatario)}`).emit(
    'notificacion:nueva',
    notificacion
  );
}

export { iniciarSocket, emitirNotificacion };
