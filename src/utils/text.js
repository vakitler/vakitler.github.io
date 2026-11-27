const TR_TO_EN_CHAR_MAP = {
    'ı': 'i',
    'ğ': 'g',
    'ü': 'u',
    'ş': 's',
    'ö': 'o',
    'ç': 'c',
    'İ': 'I',
    'Ğ': 'G',
    'Ü': 'U',
    'Ş': 'S',
    'Ö': 'O',
    'Ç': 'C'
};

export function formatLocationName(str, lang = 'tr') {
    if (!str) return '';

    const raw = String(str).trim();
    const titleCased = raw
        .split(/\s+/)
        .map((word) =>
            word
                .split('-')
                .map((part) => {
                    if (!part) return '';
                    const lower = part.toLocaleLowerCase('tr-TR');
                    const first = lower.slice(0, 1).toLocaleUpperCase('tr-TR');
                    return first + lower.slice(1);
                })
                .join('-')
        )
        .join(' ');

    if (lang === 'en') {
        if (titleCased === 'Türkiye') return 'Turkey';
        return titleCased.replace(/[ığüşöçİĞÜŞÖÇ]/g, (ch) => TR_TO_EN_CHAR_MAP[ch] || ch);
    }

    return titleCased;
}
