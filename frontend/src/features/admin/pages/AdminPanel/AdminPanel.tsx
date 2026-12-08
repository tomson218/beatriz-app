import { useState } from 'react';
import AddEvent from '@/features/events/components/AddEvent/AddEvent';
import PendingOrders from '@/features/orders/components/PendingOrders/PendingOrders';
import { Button } from '@/shared/components/ui/Button/Button';
import classes from './AdminPanel.module.css';

const TABS = [
	{ id: 'addEvent', label: 'Dodaj wydarzenie', content: <AddEvent /> },
	{ id: 'pendingOrders', label: 'Wpłaty offline', content: <PendingOrders /> },
] as const;

type TabId = (typeof TABS)[number]['id'];

const AdminPanel = () => {
	const [activeTab, setActiveTab] = useState<TabId>('addEvent');

	return (
		<main>
			<nav className={classes['btn-group']}>
				{TABS.map(({ id, label }) => (
					<Button key={id} aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>
						{label}
					</Button>
				))}
			</nav>

			{TABS.find(({ id }) => id === activeTab)?.content}
		</main>
	);
};

export default AdminPanel;
