import { Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from '@/app/layout/Navbar/Navbar';

/** App layout (navbar + toasts); the current page renders in place of `<Outlet />`. */
const LayoutWrapper = () => {
	return (
		<>
			<Navbar />
			<Outlet />
			<Toaster position='bottom-right' reverseOrder={false} />
		</>
	);
};

export default LayoutWrapper;
