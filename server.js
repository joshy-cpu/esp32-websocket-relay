
const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 10000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html" });

  res.end(`
<!DOCTYPE html>
<html>
<head>
  <title>ESP32 WebSocket LED Control</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body {
      font-family: Arial, sans-serif;
      text-align: center;
      background: #eef2f5;
      padding: 30px;
    }
    h1 { color: #16466b; }
    button {
      padding: 14px 22px;
      margin: 8px;
      border: 0;
      border-radius: 6px;
      color: white;
      background: #0879c9;
      cursor: pointer;
    }
    .off { background: #555; }
  </style>
</head>
<body>
  <h1>ESP32 WebSocket LED Control</h1>
  <p id="status">Connecting to relay...</p>
  <div id="controls"></div>

  <script>
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(protocol + "//" + location.host);

    const status = document.getElementById("status");

    ws.onopen = () => {
      status.textContent = "Connected to relay. Waiting for ESP32...";
      ws.send(JSON.stringify({ role: "browser" }));
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      status.textContent = message.message || "Connected";
    };

    ws.onclose = () => {
      status.textContent = "Disconnected. Refresh to reconnect.";
    };

    function sendCommand(id, state) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          role: "browser",
          command: "LED" + id + "_" + state
        }));
      }
    }

    for (let i = 1; i <= 4; i++) {
      const div = document.createElement("div");
      div.innerHTML =
        "<h3>LED " + i + "</h3>" +
        '<button onclick="sendCommand(' + i + ', \\'ON\\')">LED ' + i + ' ON</button>' +
        '<button class="off" onclick="sendCommand(' + i + ', \\'OFF\\')">LED ' + i + ' OFF</button>';
      document.getElementById("controls").appendChild(div);
    }
  </script>
</body>
</html>
  `);
});

const wss = new WebSocket.Server({ server });

let esp32 = null;
const browsers = new Set();

wss.on("connection", (socket) => {
  socket.on("message", (data) => {
    let message;

    try {
      message = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (message.role === "device") {
      esp32 = socket;
      socket.send(JSON.stringify({
        message: "ESP32 connected to relay"
      }));

      browsers.forEach((browser) => {
        if (browser.readyState === WebSocket.OPEN) {
          browser.send(JSON.stringify({
            message: "ESP32 connected successfully"
          }));
        }
      });

      return;
    }

    if (message.role === "browser") {
      browsers.add(socket);

      if (message.command && esp32 &&
          esp32.readyState === WebSocket.OPEN) {
        esp32.send(message.command);
      } else if (message.command) {
        socket.send(JSON.stringify({
          message: "ESP32 is not connected yet"
        }));
      }
    }
  });

  socket.on("close", () => {
    browsers.delete(socket);

    if (esp32 === socket) {
      esp32 = null;
    }
  });

  socket.on("error", (error) => {
    console.error("WebSocket error:", error.message);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Server running on port " + PORT);
});
