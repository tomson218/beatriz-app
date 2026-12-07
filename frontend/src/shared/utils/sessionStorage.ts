export const setItemSessionStorage = <T>(key: string, value: T) => {
	return sessionStorage.setItem(key, JSON.stringify(value));
};

export const getItemSessionStorage = <T>(key: string): T | null => {
	const item = sessionStorage.getItem(key);
	if (!item) return null;
	try {
		return JSON.parse(item) as T;
	} catch {
		// Value saved as a raw string (not JSON) - return it as is.
		return item as unknown as T;
	}
};
