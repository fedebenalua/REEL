#!/usr/bin/env node
// clave.mjs: abre una página en este ordenador para pegar la clave. La guarda en .env.local y se
// cierra. La clave nunca pasa por el chat ni sale del ordenador.
// Uso: node motor/clave.mjs | --zernio | --whop
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { RAIZ } from "./lib/comun.mjs";

const ENV = join(RAIZ, ".env.local");
const ZERNIO = process.argv.includes("--zernio");
const WHOP = process.argv.includes("--whop");
const modo = WHOP
  ? {
      nombre: "Whop",
      var: "WHOP_API_KEY",
      donde: "whop.com → Dashboard → Developer → Account API Keys",
      placeholder: "apik_...",
      prueba: (k) => /^apik_[A-Za-z0-9_]{20,}$/.test(k) || /^[A-Za-z0-9_-]{32,}$/.test(k),
      pista: "Empieza por <code>apik_</code> (o es una clave larga de Whop).",
      fallo: "Esa no parece la clave de Whop: empieza por apik_ o es una cadena larga.",
    }
  : ZERNIO
    ? {
        nombre: "Zernio",
        var: "ZERNIO_API_KEY",
        donde: "zernio.com → API keys",
        placeholder: "sk_...",
        prueba: (k) => /^sk_[A-Za-z0-9]{20,}$/.test(k),
        pista: "Empieza por <code>sk_</code>.",
        fallo: "Esa no parece la clave: empieza por sk_ y es larga.",
      }
    : {
        nombre: "ElevenLabs",
        var: "ELEVENLABS_API_KEY",
        donde: "elevenlabs.io → tu perfil → API Keys",
        placeholder: "sk_...",
        prueba: (k) => /^sk_[A-Za-z0-9]{20,}$/.test(k),
        pista: "Empieza por <code>sk_</code>.",
        fallo: "Esa no parece la clave: empieza por sk_ y es larga.",
      };

const pagina = (msg = "") => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Tu clave de ${modo.nombre}</title><style>body{font:18px/1.5 system-ui;max-width:560px;margin:60px auto;padding:0 16px;color:#111}
input{width:100%;font:16px monospace;padding:12px;border:1px solid #bbb;border-radius:8px;box-sizing:border-box}button{margin-top:14px;font:600 16px system-ui;padding:12px 20px;border:0;border-radius:8px;background:#111;color:#fff}
.ok{color:#127a3a}</style><h1>Tu clave de ${modo.nombre}</h1><p>Pégala aquí, no en el chat. ${modo.pista} Se guarda solo en este ordenador.
La sacas en ${modo.donde}.</p>
<form method="post"><input name="k" placeholder="${modo.placeholder}" autocomplete="off" spellcheck="false" autofocus><button>Guardar</button></form><p>${msg}</p></html>`;

const srv = createServer((req, res) => {
  if (req.method !== "POST") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(pagina()); }
  let b = "";
  req.on("data", (c) => (b += c));
  req.on("end", () => {
    const k = new URLSearchParams(b).get("k")?.trim() || "";
    if (!modo.prueba(k)) { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(pagina(modo.fallo)); }
    const antes = existsSync(ENV) ? readFileSync(ENV, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith(modo.var + "=")) : [];
    writeFileSync(ENV, [...antes, `${modo.var}=${k}`].join("\n") + "\n");
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(pagina('<span class="ok">Guardada. Ya puedes cerrar esta pestaña y volver al chat.</span>'));
    console.log("clave guardada en .env.local");
    setTimeout(() => process.exit(0), 300);
  });

});
srv.listen(0, "127.0.0.1", () => {
  const url = `http://127.0.0.1:${srv.address().port}/`;
  console.log(`página de la clave: ${url}`);
  const abrir = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(abrir[0], abrir[1], { detached: true, stdio: "ignore" }).unref();
});
setTimeout(() => { console.log("la página se cerró sin clave (10 min)"); process.exit(1); }, 10 * 60 * 1000);
