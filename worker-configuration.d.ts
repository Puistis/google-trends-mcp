declare namespace Cloudflare {
	interface Env {
		MCP_OBJECT: DurableObjectNamespace<import("./src/index").GoogleTrendsMCP>;
		GOOGLE_TRENDS_API_KEY: string;
		MCP_AUTH_TOKEN: string;
	}
}
interface Env extends Cloudflare.Env {}
