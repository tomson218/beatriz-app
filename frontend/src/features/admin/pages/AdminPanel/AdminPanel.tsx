import { useState } from 'react';
import AddEvent from '@/features/events/components/AddEvent/AddEvent';
import PendingOrders from '@/features/orders/components/PendingOrders/PendingOrders';
import { Button } from '@/shared/components/ui/Button/Button';
import classes from './AdminPanel.module.css';

type AdminTab = 'addEvent' | 'pendingOrders';

const AdminPanel = () => {
	const [activeTab, setActiveTab] = useState<AdminTab>('addEvent');

	return (
		<main>
			<nav className={classes['btn-group']}>
				<Button aria-pressed={activeTab === 'addEvent'} onClick={() => setActiveTab('addEvent')}>
					Dodaj wydarzenie
				</Button>
				<Button aria-pressed={activeTab === 'pendingOrders'} onClick={() => setActiveTab('pendingOrders')}>
					Wpłaty offline
				</Button>
			</nav>

			{activeTab === 'addEvent' && <AddEvent />}
			{activeTab === 'pendingOrders' && <PendingOrders />}
		</main>
	);
};

export default AdminPanel;
