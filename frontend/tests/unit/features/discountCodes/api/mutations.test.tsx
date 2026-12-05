import { act, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import useApplyDiscountCodeMutation from '@/features/discountCodes/api/mutations/useApplyDiscountCodeMutation';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

describe('discount codes API mutations', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	describe('useApplyDiscountCodeMutation', () => {
		it('sends the code with the order total and returns the discount', async () => {
			const requests = mockEndpoint('post', '/discount-codes/apply', {
				body: { status: 'success', data: { discount: 0.2 } },
			});
			const { result: hook } = renderQueryHook(() => useApplyDiscountCodeMutation());

			let response: unknown;
			await act(async () => {
				response = await hook.current.mutateAsync({ enteredCode: 'PROMO20', totalPrice: 180 });
			});
			const result = {
				body: requests[0].body,
				response,
				toast: vi.mocked(toast.success).mock.calls[0][0],
			};
			const expected = {
				body: { enteredCode: 'PROMO20', totalPrice: 180 },
				response: { status: 'success', data: { discount: 0.2 } },
				toast: 'Pomyślnie zastosowany rabat',
			};

			expect(result).toEqual(expected);
		});

		it.each([400, 404, 409])('rejects with the HTTP %i error so the form can show its message', async status => {
			mockEndpoint('post', '/discount-codes/apply', { body: { status: 'fail' }, status });
			const { result: hook } = renderQueryHook(() => useApplyDiscountCodeMutation());

			let error: { response?: { status: number } } | undefined;
			await act(async () => {
				error = await hook.current.mutateAsync({ enteredCode: 'BADCODE', totalPrice: 180 }).catch(e => e);
			});
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = { status: error?.response?.status, toast: vi.mocked(toast.error).mock.calls[0][0] };
			const expected = { status, toast: 'Nie udało się zastosować rabatu' };

			expect(result).toEqual(expected);
		});
	});
});
