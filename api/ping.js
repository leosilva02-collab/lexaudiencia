module.exports = function (req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.status(200).json({
    status: "ok",
    hasApiKey: !!process.env.ANTHROPIC_API_KEY,
    node: process.version,
  });
};
