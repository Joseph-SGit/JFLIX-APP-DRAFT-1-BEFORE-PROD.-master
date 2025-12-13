
// --- CONTINUE WATCHING UTILS ---

const STORAGE_KEY = 'jflix_continue_watching';

export const getContinueWatching = (profileId) => {
    try {
        const allData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        return allData[profileId] || [];
    } catch (e) {
        console.error("Error loading continue watching:", e);
        return [];
    }
};

export const saveToContinueWatching = (profileId, item) => {
    try {
        const allData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        let userList = allData[profileId] || [];

        // Remove if already exists (to move to top)
        userList = userList.filter(i => i.id !== item.id);

        // Add to front
        userList.unshift(item);

        // Limit to 15
        if (userList.length > 15) {
            userList = userList.slice(0, 15);
        }

        allData[profileId] = userList;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));

        // Dispatch event for UI updates
        window.dispatchEvent(new Event('continue-watching-updated'));
    } catch (e) {
        console.error("Error saving continue watching:", e);
    }
};

export const removeFromContinueWatching = (profileId, movieId) => {
    try {
        const allData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        let userList = allData[profileId] || [];

        const initialLength = userList.length;
        userList = userList.filter(i => i.id !== movieId);

        if (userList.length !== initialLength) {
            allData[profileId] = userList;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));
            window.dispatchEvent(new Event('continue-watching-updated'));
        }
    } catch (e) {
        console.error("Error removing from continue watching:", e);
    }
};

