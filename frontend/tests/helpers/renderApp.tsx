import { render, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { QueryClient } from '@tanstack/react-query';
import { BrowserRouter, useRoutes } from 'react-router-dom';
import { routes } from '@/app/routes';
import { createTestQueryClient, TestProviders } from './render';

export interface RenderAppResult extends RenderResult {
	user: UserEvent;
	queryClient: QueryClient;
}

const AppRoutes = () => useRoutes(routes);

/**
 * Renders the whole app (real routes, layout, `ProtectedRoutes`) at `route`, like `main.tsx` does.
 * It uses a browser router, as in production, because several pages read their params from `window.location`.
 * (`BrowserRouter` + `useRoutes` rather than `createBrowserRouter`: the data router builds `Request`s with
 * jsdom's `AbortSignal`, which Node's `fetch` rejects.)
 */
export const renderApp = (route = '/'): RenderAppResult => {
	window.history.replaceState({}, '', route);
	const queryClient = createTestQueryClient();

	const result = render(
		<TestProviders queryClient={queryClient}>
			<BrowserRouter>
				<AppRoutes />
			</BrowserRouter>
		</TestProviders>,
	);

	return { ...result, user: userEvent.setup(), queryClient };
};

/** Current URL of the app (path + query), e.g. `/hall?eventId=event-1`. */
export const currentUrl = (): string => `${window.location.pathname}${window.location.search}`;
