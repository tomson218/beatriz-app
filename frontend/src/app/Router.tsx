import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { routes } from './routes.tsx';

const router = createBrowserRouter(routes);

const Router = () => {
	return <RouterProvider router={router} />;
};

export default Router;
