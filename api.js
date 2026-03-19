exports.handler = async function (event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: { message: "Método não permitido" } }) };
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: { message: "ANTHROPIC_API_KEY não configurada no Netlify." } }) };
  }

  if (!event.body || event.body.trim() === "") {
    return { statusCode: 400, headers, body: JSON.stringify({ error: { message: "Corpo da requisição vazio." } }) };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch (e) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: { message: "JSON inválido: " + e.message } }) };
  }

  // Strip PDF data and replace with extracted note to avoid payload size issues
  // PDFs are passed as base64 documents - keep them but ensure max_tokens is safe
  body.max_tokens = 4000;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000); // 25s timeout

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const rawText = await response.text();

    if (!rawText || rawText.trim() === "") {
      return { statusCode: 502, headers, body: JSON.stringify({ error: { message: "API Anthropic retornou resposta vazia. HTTP status: " + response.status } }) };
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch (e) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: { message: "API retornou resposta não-JSON (HTTP " + response.status + "): " + rawText.substring(0, 300) } }) };
    }

    return { statusCode: 200, headers, body: JSON.stringify(data) };

  } catch (err) {
    clearTimeout(timeout);
    const msg = err.name === "AbortError"
      ? "Timeout: a requisição demorou mais de 25 segundos. Tente com texto colado em vez de PDF."
      : "Erro de rede: " + err.message;
    return { statusCode: 500, headers, body: JSON.stringify({ error: { message: msg } }) };
  }
};
