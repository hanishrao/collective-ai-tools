import { createMcpHandler } from '../ssr/mcp.mjs';

// Stateless MCP endpoint (https://collectiveai.tools/mcp via rewrite to
// /api/mcp-server). Named mcp-server, not mcp, so the filesystem function
// does not shadow the /api/mcp backend MCP-list proxy rewrite.
// Runs on Vercel over cached public APIs — deliberately no backend/DB load.
export default createMcpHandler();
