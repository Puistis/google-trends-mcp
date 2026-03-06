import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpAgent } from "agents/mcp";
import { z } from "zod";

const API_HOST = "google-trends-scraper1.p.rapidapi.com";

async function makeApiRequest(
	endpoint: string,
	apiKey: string,
	params?: Record<string, string>
): Promise<any> {
	const url = new URL(`https://${API_HOST}/${endpoint}`);
	if (params) {
		for (const [key, value] of Object.entries(params)) {
			url.searchParams.set(key, value);
		}
	}

	const response = await fetch(url.toString(), {
		headers: {
			"x-rapidapi-key": apiKey,
			"x-rapidapi-host": API_HOST,
		},
	});

	if (!response.ok) {
		throw new Error(`API request failed: ${response.status} ${response.statusText}`);
	}

	return response.json();
}

export class GoogleTrendsMCP extends McpAgent {
	server = new McpServer({
		name: "google-trends-mcp",
		version: "1.0.0",
	});

	async init() {
		this.server.tool(
			"google_trends_status",
			"Check the status of the Google Trends API",
			{
				language: z.string().optional().default("en").describe('Language code (e.g., "en")'),
				country: z.string().optional().default("US").describe('Country code (e.g., "US")'),
			},
			async ({ language, country }) => {
				const apiKey = (this.env as Env).GOOGLE_TRENDS_API_KEY;
				const data = await makeApiRequest("status", apiKey, { language, country });
				return {
					content: [
						{
							type: "text" as const,
							text: JSON.stringify({ status: data || { status: "unknown" } }, null, 2),
						},
					],
				};
			}
		);

		this.server.tool(
			"google_trends_questions",
			"Get trending questions from Google Trends",
			{
				language: z.string().optional().default("en").describe('Language code (e.g., "en")'),
				country: z.string().optional().default("US").describe('Country code (e.g., "US")'),
			},
			async ({ language, country }) => {
				const apiKey = (this.env as Env).GOOGLE_TRENDS_API_KEY;
				const data = await makeApiRequest("questions", apiKey, { language, country });
				return {
					content: [
						{
							type: "text" as const,
							text: JSON.stringify({ questions: data.questions || data || [] }, null, 2),
						},
					],
				};
			}
		);

		this.server.tool(
			"google_trends_trending",
			"Get currently trending topics from Google Trends",
			{
				language: z.string().optional().default("en").describe('Language code (e.g., "en")'),
				country: z.string().optional().default("US").describe('Country code (e.g., "US")'),
			},
			async ({ language, country }) => {
				const apiKey = (this.env as Env).GOOGLE_TRENDS_API_KEY;
				const data = await makeApiRequest("trending", apiKey, { language, country });
				return {
					content: [
						{
							type: "text" as const,
							text: JSON.stringify({ trending: data.trending || data || [] }, null, 2),
						},
					],
				};
			}
		);
	}
}

export default {
	fetch(request: Request, env: Env, ctx: ExecutionContext) {
		const url = new URL(request.url);

		// Token-based authentication: require ?token= query parameter
		const token = url.searchParams.get("token");
		if (!token || token !== env.MCP_AUTH_TOKEN) {
			return new Response("Unauthorized", { status: 401 });
		}

		// Remove token from URL before passing to MCP handler so it doesn't interfere
		url.searchParams.delete("token");

		if (url.pathname === "/mcp") {
			// Reconstruct the request without the token param
			const cleanUrl = url.toString();
			const cleanRequest = new Request(cleanUrl, {
				method: request.method,
				headers: request.headers,
				body: request.body,
			});
			return GoogleTrendsMCP.serve("/mcp").fetch(cleanRequest, env, ctx);
		}

		return new Response("Not found", { status: 404 });
	},
};
