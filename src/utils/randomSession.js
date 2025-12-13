export const getStableRandomPage = (key, maxPage = 5) => {
    const sessionKey = `jflix_stable_rand_${key}`;
    const stored = sessionStorage.getItem(sessionKey);

    if (stored) {
        return parseInt(stored, 10);
    }

    const newPage = Math.floor(Math.random() * maxPage) + 1;
    sessionStorage.setItem(sessionKey, newPage.toString());
    return newPage;
};
