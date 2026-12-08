import { MantineProvider } from '@mantine/core';
import { OrderContextProvider } from '@/features/orders/context/OrderContext.tsx';
import Router from './Router.tsx';

const App = () => (
	<OrderContextProvider>
		<MantineProvider>
			<Router />
		</MantineProvider>
	</OrderContextProvider>
);

export default App;
