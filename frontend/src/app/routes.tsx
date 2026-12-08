import type { ReactNode } from 'react';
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

/** Page inside the app layout (navbar, footer). */
const page = (element: ReactNode) => <LayoutWrapper>{element}</LayoutWrapper>;

/** Page inside the app layout that needs a logged-in user. */
const protectedPage = (element: ReactNode) => <ProtectedRoutes>{page(element)}</ProtectedRoutes>;

/** App routes; `Router.tsx` mounts them in a browser router (integration tests do the same). */
export const routes: RouteObject[] = [
	{ path: '/', element: <Login /> },
	{ path: '/register', element: <Register /> },
	{ path: '/home', element: protectedPage(<Home />) },
	{ path: '/favourite', element: protectedPage(<FavouriteEvents />) },
	{ path: '/summary', element: protectedPage(<OrderSummary />) },
	{ path: '/admin-panel', element: protectedPage(<AdminPanel />) },
	{ path: '/faq', element: protectedPage(<Faq />) },
	{ path: '/user-profile', element: protectedPage(<UserProfile />) },
	{ path: '/event-details/:eventId', element: protectedPage(<EventDetails />) },
	{ path: '/forum/:eventId', element: protectedPage(<Forum />) },
	{ path: '/success', element: protectedPage(<Success />) },
	{ path: '/cancel', element: protectedPage(<Cancel />) },
	{ path: '/seats', element: protectedPage(<Seats />) },
	{ path: '/tickets', element: protectedPage(<Tickets />) },
	{ path: '/update-userdetails', element: protectedPage(<UpdateUserDetails />) },
	{ path: '/blad', element: <Error404 /> },
	{ path: '/hall', element: page(<Hall />) },
	{ path: '/user-orders', element: page(<UserOrders />) },
	{ path: '/blocks', element: page(<Blocks />) },
	{ path: '/ticket-choice', element: page(<TicketChoice />) },
	{ path: '*', element: <Navigate to='/' replace /> },
];
