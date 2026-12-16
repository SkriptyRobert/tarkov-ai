import net from "node:net";
const socket = net.connect(9876, "127.0.0.1", () =>
  socket.write(
    JSON.stringify({
      type: "search_polyhaven_assets",
      params: {
        asset_type: "models",
        query: process.argv[2] || "industrial",
        limit: 60,
      },
    }),
  ),
);
let buf = "";
socket
  .setEncoding("utf8")
  .setTimeout(45000, () => socket.destroy(Error("MCP timeout")));
socket.on("data", (chunk) => {
  buf += chunk;
  let r;
  try {
    r = JSON.parse(buf);
  } catch {
    return;
  }
  socket.end();
  const assets = r.result?.assets;
  console.log(
    assets
      ? assets.map((a) => a.id || a.slug || a.name).join(" ")
      : buf.slice(0, 600),
  );
});
