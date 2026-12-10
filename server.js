
const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>ESP32 LED Control</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body {
          font-family: Arial;
          text-align: center;
          background: #eef2f5;
          padding: 25px;
        }
        button {
          padding: 16px 25px;
          margin: 10px;
          font-size: 18px;
          border: 0;
          border-radius: 8px;
          cursor: pointer;
          color: white;
          background: #1685d8;
        }
        h1 { color: #173b59; }
      </style>
    </head>
    <body>
      <h1>ESP32 WebSocket LED Control</h1>
      <p id="status">Connecting...</p>
      <div id="controls"></div>

      <script>
        const ws = new WebSocket(
          (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host
        );

        ws.onopen = () => {
          document.getElementById("status").textContent =
            "Connected to WebSocket server";
        };

        ws.onclose = () => {
          document.getElementById("status").textContent =
            "Disconnected";
        };

        for (let i = 1; i <= 4; i++) {
          const div = document.createElement("div");          
          div.innerHTML =
    "<h3>LED " + i + "</h3>" +
    "<button onclick=\"sendCommand(" + i + ", 'ON')\">LED " + i + " ON</button>" +
    "<button onclick=\"sendCommand(" + i + ", 'OFF')\">LED " + i + " OFF</button>";
          document.getElementById("controls").appendChild(div);
        }

        function sendCommand(id, state) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send("LED" + id + "_" + state);
          }
        }
      </script>
    </body>
    </html>
  `);
});

wss.on("connection", (socket) => {
  console.log("A device or browser connected");

  socket.on("message", (message) => {
    console.log("Received:", message.toString());

    wss.clients.forEach((client) => {
      if (client !== socket && client.readyState === WebSocket.OPEN) {
        client.send(message.toString());
      }
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
