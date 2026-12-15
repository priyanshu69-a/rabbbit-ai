function authenticateAgent(requiredScope) {
  return (req, res, next) => {
    const bearer = (req.get('authorization') || '').match(/^Bearer (.+)$/i);
    const suppliedKey = req.get('x-agent-api-key') || (bearer && bearer[1]);
    const expectedKey = process.env.API_KEY || 'sk_agent_demo_key';
    if (!suppliedKey || suppliedKey !== expectedKey) {
      return res.status(401).json({ error: 'Invalid agent API key' });
    }
    const configuredScopes = (process.env.AGENT_SCOPES || 'inventory:read,inventory:write')
      .split(',').map((scope) => scope.trim()).filter(Boolean);
    if (!configuredScopes.includes(requiredScope)) {
      return res.status(403).json({ error: `Agent token lacks ${requiredScope} scope` });
    }
    req.agent = { scopes: configuredScopes };
    return next();
  };
}

module.exports = { authenticateAgent };
