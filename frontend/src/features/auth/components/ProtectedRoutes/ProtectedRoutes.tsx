import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import { getUserId, isLoggedIn } from '@/features/auth/utils/session';

interface ProtectedRoutesProps {
	children: ReactNode;
	isRequiredAdmin?: boolean;
}

/** Renders `children` only for a logged-in user (and only for an admin when `isRequiredAdmin`). */
const ProtectedRoutes = ({ children, isRequiredAdmin = false }: ProtectedRoutesProps) => {
	const { data: userDetails, isLoading: isUserDetailsLoading } = useGetUserByIdQuery(getUserId());

	if (!isLoggedIn()) {
		return <Navigate to='/' replace />;
	}

	if (isUserDetailsLoading) {
		return <div>Ładowanie...</div>;
	}

	if (isRequiredAdmin && userDetails?.role !== 'admin') {
		return <Navigate to='/home' replace />;
	}

	return children;
};

export default ProtectedRoutes;
