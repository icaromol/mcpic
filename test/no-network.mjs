// Preloaded into the server under test: any attempt to use the network throws
// and leaves a mark on stderr, even if the caller swallows the error.
import dgram from "node:dgram";
import dns from "node:dns";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";

function deny() {
  process.stderr.write("NETWORK ACCESS\n");
  throw new Error("network access is not allowed");
}

net.Socket.prototype.connect = deny;
net.Server.prototype.listen = deny;
dgram.Socket.prototype.bind = deny;
dgram.Socket.prototype.send = deny;
dns.lookup = deny;
dns.promises.lookup = deny;
globalThis.fetch = deny;
syncBuiltinESMExports();
