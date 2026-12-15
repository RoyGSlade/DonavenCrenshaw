// The Ko-fi monthly goal bar. The hub counts Ko-fi payments from its webhook and the
// snapshot service writes { month, goalUSD, raisedUSD, payments } into
// data/hub-snapshot.json as `kofi`. This turns that into what the bar prints.
// Anything missing or odd means no bar, never a made-up number.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const money = (value) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : null;
};

export function formatUSD(value) {
    return Number.isInteger(value) ? `$${value}` : `$${value.toFixed(2)}`;
}

export function cleanKofiGoal(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const match = /^(\d{4})-(\d{2})$/.exec(String(raw.month || ''));
    const goalUSD = money(raw.goalUSD);
    const raisedUSD = money(raw.raisedUSD);
    if (!match || !goalUSD || raisedUSD === null) return null;
    const monthIndex = Number(match[2]) - 1;
    if (monthIndex < 0 || monthIndex > 11) return null;
    const payments = Math.max(0, Math.trunc(Number(raw.payments) || 0));
    return {
        month: raw.month,
        monthLabel: `${MONTHS[monthIndex]} ${match[1]}`,
        goalUSD,
        raisedUSD,
        goalText: formatUSD(goalUSD),
        raisedText: formatUSD(raisedUSD),
        percent: Math.min(100, Math.round((raisedUSD / goalUSD) * 100)),
        payments,
    };
}
