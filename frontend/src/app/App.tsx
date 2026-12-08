import { OrderContextProvider } from '@/features/orders/context/OrderContext.tsx';
import Router from './Router.tsx';

const App = () => (
	<OrderContextProvider>
		<Router />
	</OrderContextProvider>
);

export default App;
