import { Navigate, type RouteObject } from 'react-router-dom';
import LayoutWrapper from './layout/LayoutWrapper/LayoutWrapper';
import Register from '@/features/auth/pages/Register/Register.tsx';
import Login from '@/features/auth/pages/Login/Login.tsx';
import OrderSummary from '@/features/orders/pages/OrderSummary/OrderSummary.tsx';
import UserProfile from '@/features/users/pages/UserProfile/UserProfile.tsx';
import Home from '@/features/events/pages/Home/Home.tsx';
import FavouriteEvents from '@/features/events/pages/FavouriteEvents/FavouriteEvents.tsx';
import EventDetails from '@/features/events/pages/EventDetails/EventDetails.tsx';
import Faq from '@/features/faq/pages/Faq/Faq.tsx';
import Cancel from '@/features/orders/pages/Cancel/Cancel.tsx';
import Success from '@/features/orders/pages/Success/Success.tsx';
import Error404 from './pages/Error404/Error404.tsx';
import RouteError from './pages/RouteError/RouteError.tsx';
import Tickets from '@/features/tickets/pages/Tickets/Tickets.tsx';
import UpdateUserDetails from '@/features/users/pages/UpdateUserDetails/UpdateUserDetails.tsx';
import Seats from '@/features/tickets/pages/Seats/Seats.tsx';
import ProtectedRoutes from '@/features/auth/components/ProtectedRoutes/ProtectedRoutes.tsx';
import Hall from '@/features/tickets/pages/Hall/Hall.tsx';
import UserOrders from '@/features/orders/pages/UserOrders/UserOrders.tsx';
import Forum from '@/features/posts/pages/Forum/Forum.tsx';
import AdminPanel from '@/features/admin/pages/AdminPanel/AdminPanel.tsx';
import Blocks from '@/features/tickets/pages/Blocks/Blocks.tsx';
import TicketChoice from '@/features/tickets/pages/TicketChoice/TicketChoice.tsx';

const pageRoutes: RouteObject[] = [
	{ path: '/', element: <Login /> },
	{ path: '/register', element: <Register /> },
	{ path: '/blad', element: <Error404 /> },

	// Pages for logged-in users, inside the app layout.
	{
		element: (
			<ProtectedRoutes>
				<LayoutWrapper />
			</ProtectedRoutes>
		),
		children: [
			{ path: '/home', element: <Home /> },
			{ path: '/favourite', element: <FavouriteEvents /> },
			{ path: '/summary', element: <OrderSummary /> },
			{ path: '/admin-panel', element: <AdminPanel /> },
			{ path: '/faq', element: <Faq /> },
			{ path: '/user-profile', element: <UserProfile /> },
			{ path: '/event-details/:eventId', element: <EventDetails /> },
			{ path: '/forum/:eventId', element: <Forum /> },
			{ path: '/success', element: <Success /> },
			{ path: '/cancel', element: <Cancel /> },
			{ path: '/seats', element: <Seats /> },
			{ path: '/tickets', element: <Tickets /> },
			{ path: '/update-userdetails', element: <UpdateUserDetails /> },
		],
	},

	// Pages inside the app layout that do not check the login.
	{
		element: <LayoutWrapper />,
		children: [
			{ path: '/hall', element: <Hall /> },
			{ path: '/user-orders', element: <UserOrders /> },
			{ path: '/blocks', element: <Blocks /> },
			{ path: '/ticket-choice', element: <TicketChoice /> },
		],
	},

	{ path: '*', element: <Navigate to='/' replace /> },
];

/** App routes; `Router.tsx` mounts them in a browser router. `RouteError` replaces any page that crashes. */
export const routes: RouteObject[] = [{ errorElement: <RouteError />, children: pageRoutes }];
