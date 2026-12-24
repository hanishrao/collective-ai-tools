import { createMcpHandler } from '../ssr/mcp.mjs';

// Stateless MCP endpoint (https://collectiveai.tools/mcp). Runs on Vercel
// over cached public APIs — deliberately no backend/DB load.
export default createMcpHandler();
