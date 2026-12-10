import type { ReactNode } from 'react';
import { renderHook, type RenderHookResult } from '@testing-library/react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import { createTestQueryClient, LocationDisplay } from './render';
import { apiUrl, server } from './server';

export interface RenderQueryHookResult<Result, Props> extends RenderHookResult<Result, Props> {
	queryClient: QueryClient;
}

/**
 * Renders a TanStack Query hook (query or mutation) in its own `QueryClient` (no retries), as the TanStack Query
 * testing guide recommends. A `MemoryRouter` is added for hooks that navigate; the URL is in `getByTestId('location')`.
 */
export const renderQueryHook = <Result, Props>(
	hook: (props: Props) => Result,
	{
		route = '/',
		queryClient = createTestQueryClient(),
		initialProps,
	}: { route?: string; queryClient?: QueryClient; initialProps?: Props } = {},
): RenderQueryHookResult<Result, Props> => {
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={[route]}>
				{children}
				<LocationDisplay />
			</MemoryRouter>
		</QueryClientProvider>
	);

	return { ...renderHook(hook, { wrapper, initialProps }), queryClient };
};

type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface RecordedRequest {
	/** Path after the API base URL, e.g. `/orders`. */
	path: string;
	query: Record<string, string>;
	/** JSON body (raw text if it is not JSON). */
	body: unknown;
	authorization: string | null;
}

/** JSON body, raw text otherwise. (jsdom's `FormData` reaches MSW as the text `[object FormData]`.) */
const readBody = async (request: Request): Promise<unknown> => {
	const text = await request.text();

	try {
		return text ? JSON.parse(text) : undefined;
	} catch {
		return text;
	}
};

/**
 * Registers an MSW handler that answers `body` with `status` and records every request it gets,
 * so a test can assert what the hook sent. `status: 204` answers with no body.
 */
export const mockEndpoint = (
	method: HttpMethod,
	path: string,
	{ body, status = 200 }: { body?: unknown; status?: number } = {},
): RecordedRequest[] => {
	const requests: RecordedRequest[] = [];

	server.use(
		http[method](apiUrl(path), async ({ request }) => {
			const url = new URL(request.url);
			requests.push({
				path: url.pathname.replace(/^\/api\/v2/, ''),
				query: Object.fromEntries(url.searchParams),
				body: await readBody(request),
				authorization: request.headers.get('Authorization'),
			});

			return status === 204
				? new HttpResponse(null, { status })
				: HttpResponse.json(body as JsonBodyType, { status });
		}),
	);

	return requests;
};
