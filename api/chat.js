const https = require("https");

function httpsPost(options, bodyStr) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, body: data }));
    });
    req.on("error", reject);
    req.setTimeout(30000, () => { req.destroy(new Error("Timeout")); });
    req.write(bodyStr);
    req.end();
  });
}

module.exports = async function (req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if (req.method === "OPTIONS") { res.status(200).end(); return; }
  if (req.method !== "POST")    { res.status(405).json({ error: { message: "Método não permitido" } }); return; }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: { message: "ANTHROPIC_API_KEY não configurada. Vá em Vercel → Settings → Environment Variables." } });
    return;
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch (e) {
    res.status(400).json({ error: { message: "JSON inválido: " + e.message } });
    return;
  }

  body.max_tokens = 4000;
  const bodyStr = JSON.stringify(body);

  try {
    const result = await httpsPost({
      hostname: "api.anthropic.com",
      path: "/v1/messages",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(bodyStr),
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
    }, bodyStr);

    let data;
    try {
      data = JSON.parse(result.body);
    } catch(e) {
      res.status(502).json({ error: { message: "Resposta inválida da API: " + result.body.substring(0, 200) } });
      return;
    }

    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: { message: "Erro de conexão: " + err.message } });
  }
};
