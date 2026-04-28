import { io } from "socket.io-client";

export const makeSocket = (token) =>
  io("https://graduation-backend-thyu.onrender.com", {
    transports: ["websocket"],
    autoConnect: false,
    auth: { token },
  } );


