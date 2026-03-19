exports.handler = async function () {
  const hasKey = !!process.env.ANTHROPIC_API_KEY;
  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({
      status: "ok",
      hasApiKey: hasKey,
      keyPreview: hasKey ? process.env.ANTHROPIC_API_KEY.substring(0, 12) + "..." : "NÃO CONFIGURADA"
    }),
  };
};
