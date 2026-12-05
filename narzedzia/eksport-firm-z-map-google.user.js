// ==UserScript==
// @name         Google Maps / Miejsca - Eksport firm do CSV (Excel)
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Zbiera nazwę, adres, telefon, stronę www, ocenę i liczbę opinii z wyników Google i zapisuje do CSV dla Excela (średnik + polskie znaki).
// @match        https://www.google.com/maps/*
// @match        https://www.google.pl/maps/*
// @match        https://maps.google.com/*
// @match        https://maps.google.pl/*
// @match        https://www.google.com/search*
// @match        https://www.google.pl/search*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const PANEL_ID = 'gm-csv-scraper-panel';
    let isRunning = false;
    let shouldStop = false;

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const randomDelay = (min = 1000, max = 2000) =>
        sleep(Math.floor(Math.random() * (max - min + 1)) + min);

    function normalizeText(str) {
        return (str || '').replace(/\s+/g, ' ').trim();
    }

    function cleanAriaValue(label, prefixes) {
        if (!label) return '';
        let val = label.trim();
        for (const p of prefixes) {
            if (val.toLowerCase().startsWith(p.toLowerCase())) {
                val = val.slice(p.length).trim();
                break;
            }
        }
        return normalizeText(val);
    }

    function isMapsPage() {
        return window.location.pathname.startsWith('/maps');
    }

    // Sprawdza, czy na stronie jest lista wyników (Mapy lub Miejsca w wyszukiwarce)
    function findResultsContainer() {
        if (isMapsPage()) {
            return document.querySelector('[role="feed"]');
        }
        // Widok "Miejsca" w google.com/search (np. udm=1 / tbm=lcl)
        const cards = document.querySelectorAll('[data-cid], [role="listitem"], a[href*="/maps/place/"]');
        if (cards.length >= 2) {
            return cards[0].closest('[role="list"], [role="main"], #search, #center_col') || document.body;
        }
        return null;
    }

    // --- EKSTRAKCJA DANYCH Z OTWARTEJ KARTY (GOOGLE MAPS) ---
    function extractFromMapsCard() {
        const main =
            document.querySelector('[role="main"][aria-label]') ||
            Array.from(document.querySelectorAll('[role="main"]')).pop() ||
            document.body;

        // 1. Nazwa
        let nazwa = '';
        const h1 = main.querySelector('h1');
        if (h1) {
            nazwa = normalizeText(h1.textContent);
        } else if (main.getAttribute('aria-label')) {
            nazwa = normalizeText(main.getAttribute('aria-label'));
        }

        // 2. Adres
        let adres = '';
        const addrEl =
            main.querySelector('[data-item-id="address"]') ||
            main.querySelector('button[aria-label^="Adres:"], button[aria-label^="Address:"]') ||
            main.querySelector('[data-tooltip*="Kopiuj adres"], [data-tooltip*="Copy address"]');
        if (addrEl) {
            adres =
                cleanAriaValue(addrEl.getAttribute('aria-label'), ['Adres:', 'Address:']) ||
                normalizeText(addrEl.textContent);
        }

        // 3. Telefon
        let telefon = '';
        const phoneEl =
            main.querySelector('[data-item-id^="phone:"]') ||
            main.querySelector('button[aria-label^="Telefon:"], button[aria-label^="Phone:"]') ||
            main.querySelector('a[href^="tel:"]') ||
            main.querySelector('[data-tooltip*="Kopiuj numer telefonu"], [data-tooltip*="Copy phone number"]');
        if (phoneEl) {
            if (phoneEl.tagName === 'A' && phoneEl.getAttribute('href')?.startsWith('tel:')) {
                telefon = normalizeText(phoneEl.getAttribute('href').replace(/^tel:/i, ''));
            } else {
                telefon =
                    cleanAriaValue(phoneEl.getAttribute('aria-label'), ['Telefon:', 'Phone:']) ||
                    normalizeText(phoneEl.textContent);
            }
        }

        // 4. Strona WWW
        let www = '';
        const webEl =
            main.querySelector('a[data-item-id="authority"]') ||
            main.querySelector('[data-item-id="authority"]') ||
            main.querySelector('a[aria-label^="Witryna:"], a[aria-label^="Website:"]') ||
            main.querySelector('[data-tooltip*="Otwórz witrynę"], [data-tooltip*="Open website"]');
        if (webEl) {
            if (webEl.tagName === 'A' && webEl.href) {
                www = webEl.href;
            } else {
                const nestedLink = webEl.querySelector('a[href]');
                www = nestedLink
                    ? nestedLink.href
                    : cleanAriaValue(webEl.getAttribute('aria-label'), ['Witryna:', 'Website:']) ||
                      normalizeText(webEl.textContent);
            }
        }

        // 5. Ocena i 6. Liczba opinii
        let ocena = '';
        let opinie = '';

        const starsEl = main.querySelector('[role="img"][aria-label*="gwiazd"], [role="img"][aria-label*="star"]');
        if (starsEl) {
            const label = starsEl.getAttribute('aria-label') || '';
            const ratingMatch = label.match(/(\d+[,.]\d+)/);
            if (ratingMatch) ocena = ratingMatch[1].replace('.', ',');
        }

        const reviewBtn =
            main.querySelector('button[aria-label*="opinii"], button[aria-label*="opinie"], button[aria-label*="reviews"]') ||
            main.querySelector('[aria-label*="opinii"], [aria-label*="opinie"], [aria-label*="reviews"]');
        if (reviewBtn) {
            const label = reviewBtn.getAttribute('aria-label') || reviewBtn.textContent || '';
            const revMatch = label.match(/(\d[\d\s\u00A0]*)\s*(opin|review)/i) || label.match(/\((\d[\d\s\u00A0]*)\)/);
            if (revMatch) {
                opinie = revMatch[1].replace(/\s|\u00A0/g, '');
            }
        }

        // Fallback tekstowy dla oceny i opinii w nagłówku karty
        if (!ocena || !opinie) {
            const headerBlock = h1 ? h1.parentElement?.parentElement : main;
            const headerText = normalizeText(headerBlock?.innerText || '');
            if (!ocena) {
                const m = headerText.match(/\b([1-5][,.]\d)\b/);
                if (m) ocena = m[1].replace('.', ',');
            }
            if (!opinie) {
                const m = headerText.match(/\((\d[\d\s\u00A0]*)\)/);
                if (m) opinie = m[1].replace(/\s|\u00A0/g, '');
            }
        }

        return { nazwa, adres, telefon, www, ocena, opinie };
    }

    // --- EKSTRAKCJA DANYCH Z WIDOKU "MIEJSCA" (GOOGLE SEARCH) ---
    function extractFromSearchPlacesCard(clickedItem) {
        const panel =
            document.querySelector('[data-attrid="title"]')?.closest('[jscontroller], [role="dialog"], div[data-ved]')?.parentElement ||
            document.querySelector('[role="dialog"]') ||
            document.querySelector('#rhs') ||
            document.body;

        let nazwa = '';
        const titleEl =
            panel.querySelector('[data-attrid="title"]') ||
            panel.querySelector('h2[data-attrid]') ||
            panel.querySelector('h2') ||
            clickedItem?.querySelector('[role="heading"]');
        if (titleEl) {
            nazwa = normalizeText(titleEl.textContent);
        }

        const panelText = panel.innerText || '';
        const lines = panelText.split('\n').map(normalizeText).filter(Boolean);

        // Adres: szukamy linii z polskim kodem pocztowym (XX-XXX) lub etykietą "Adres:"
        let adres = '';
        const addrLink = panel.querySelector('a[href*="/maps/place/"], a[data-url*="/maps/place/"]');
        for (const line of lines) {
            if (/^Adres:/i.test(line)) {
                adres = line.replace(/^Adres:\s*/i, '');
                break;
            }
            if (/\b\d{2}-\d{3}\b/.test(line) && line.length < 120) {
                adres = line;
                break;
            }
        }
        if (!adres && addrLink) {
            const txt = normalizeText(addrLink.textContent);
            if (/\d/.test(txt) && txt.length > 5 && txt.length < 120) adres = txt;
        }

        // Telefon
        let telefon = '';
        const telLink = panel.querySelector('a[href^="tel:"]');
        if (telLink) {
            telefon = normalizeText(telLink.getAttribute('href').replace(/^tel:/i, ''));
        } else {
            for (const line of lines) {
                if (/^Telefon:/i.test(line)) {
                    telefon = line.replace(/^Telefon:\s*/i, '');
                    break;
                }
                if (/^(?:\+?48[\s-]?)?(?:\d{3}[\s-]?\d{3}[\s-]?\d{3}|\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2})$/.test(line)) {
                    telefon = line;
                    break;
                }
            }
        }

        // Strona WWW (przycisk "Witryna" / "Strona" lub link zewnętrzny)
        let www = '';
        const links = Array.from(panel.querySelectorAll('a[href]'));
        for (const a of links) {
            const txt = normalizeText(a.textContent).toLowerCase();
            const aria = (a.getAttribute('aria-label') || '').toLowerCase();
            const href = a.href || '';
            if (!href.startsWith('http')) continue;
            if (href.includes('google.com') || href.includes('google.pl')) continue;
            if (txt === 'witryna' || txt === 'strona' || txt === 'website' || aria.includes('witryn') || aria.includes('website') || aria.includes('usług')) {
                www = href;
                break;
            }
        }
        if (!www) {
            const firstExt = links.find(
                (a) => a.href?.startsWith('http') && !a.href.includes('google.') && !a.href.includes('gstatic.')
            );
            if (firstExt) www = firstExt.href;
        }

        // Ocena i liczba opinii
        let ocena = '';
        let opinie = '';
        for (const line of lines) {
            const m = line.match(/^([1-5][,.]\d)\b.*?\(?(\d[\d\s]*)\)?\s*(Opin|review)?/i);
            if (m) {
                ocena = m[1].replace('.', ',');
                opinie = m[2].replace(/\s/g, '');
                break;
            }
        }
        if (!ocena) {
            const m = panelText.match(/\b([1-5][,.]\d)\b/);
            if (m) ocena = m[1].replace('.', ',');
        }
        if (!opinie) {
            const m = panelText.match(/(\d[\d\s\u00A0]*)\s*(?:Opinie|Opinii|Opinia|reviews?)/i);
            if (m) opinie = m[1].replace(/\s|\u00A0/g, '');
        }

        return { nazwa, adres, telefon, www, ocena, opinie };
    }

    // --- ZBIERANIE LISTY ELEMENTÓW DO KLIKNIĘCIA ---
    function getListItems(skipSponsored) {
        if (isMapsPage()) {
            const feed = document.querySelector('[role="feed"]');
            if (!feed) return [];
            const links = Array.from(feed.querySelectorAll('a[href*="/maps/place/"]'));
            const seen = new Set();
            const result = [];
            for (const link of links) {
                const href = link.getAttribute('href');
                if (!href || seen.has(href)) continue;
                const card = link.closest('[role="article"]') || link.parentElement;
                if (skipSponsored && card && /\b(Sponsorowane|Sponsored|Reklama)\b/i.test(card.innerText)) {
                    continue;
                }
                seen.add(href);
                result.push(link);
            }
            return result;
        } else {
            const cards = Array.from(document.querySelectorAll('[data-cid]'));
            return cards.filter((card) => {
                if (skipSponsored && /\b(Sponsorowane|Sponsored|Reklama)\b/i.test(card.innerText)) {
                    return false;
                }
                return true;
            });
        }
    }

    async function scrollListToLimit(limit, skipSponsored, updateStatus) {
        const feed = isMapsPage() ? document.querySelector('[role="feed"]') : null;
        let lastCount = 0;
        let stagnantRounds = 0;

        while (!shouldStop) {
            const items = getListItems(skipSponsored);
            updateStatus(`Ładowanie listy: znaleziono ${items.length} firm (cel: ${limit})...`);

            if (items.length >= limit) {
                return items.slice(0, limit);
            }

            if (items.length === lastCount) {
                stagnantRounds++;
            } else {
                stagnantRounds = 0;
                lastCount = items.length;
            }

            if (feed) {
                const endReached = /Osiągnięto koniec listy|You've reached the end of the list/i.test(feed.innerText);
                if (endReached || stagnantRounds >= 4) {
                    return items;
                }
                feed.scrollTop = feed.scrollHeight;
            } else {
                if (items.length > 0) {
                    items[items.length - 1].scrollIntoView({ behavior: 'smooth', block: 'end' });
                }
                if (stagnantRounds >= 3) {
                    return items;
                }
            }

            await sleep(1200);
        }
        return getListItems(skipSponsored).slice(0, limit);
    }

    function getCurrentCardTitle() {
        if (isMapsPage()) {
            const main =
                document.querySelector('[role="main"][aria-label]') ||
                Array.from(document.querySelectorAll('[role="main"]')).pop();
            return normalizeText(main?.querySelector('h1')?.textContent || main?.getAttribute('aria-label') || '');
        } else {
            const t = document.querySelector('[data-attrid="title"]') || document.querySelector('[role="dialog"] h2');
            return normalizeText(t?.textContent || '');
        }
    }

    async function waitForCardChange(prevTitle, expectedHint) {
        const start = Date.now();
        while (Date.now() - start < 4000) {
            const current = getCurrentCardTitle();
            if (current && current !== prevTitle) {
                return;
            }
            if (expectedHint && current && current.toLowerCase().includes(expectedHint.slice(0, 12).toLowerCase())) {
                return;
            }
            await sleep(200);
        }
    }

    // --- EKSPORT CSV DLA EXCELA ---
    function escapeCsvField(value) {
        const str = (value ?? '').toString().replace(/\r?\n/g, ' ').trim();
        if (str.includes(';') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    }

    function downloadCsv(rows) {
        const headers = ['Nazwa', 'Adres', 'Telefon', 'Strona WWW', 'Ocena', 'Liczba opinii'];
        const csvLines = [
            headers.join(';'),
            ...rows.map((r) =>
                [r.nazwa, r.adres, r.telefon, r.www, r.ocena, r.opinie].map(escapeCsvField).join(';')
            )
        ];

        const csvContent = '\uFEFF' + csvLines.join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const dateStr = new Date().toISOString().slice(0, 10);
        const queryInput = document.querySelector('input[name="q"], input#searchboxinput');
        const querySlug = (queryInput?.value || 'firmy')
            .trim()
            .replace(/[^\p{L}\p{N}]+/gu, '_')
            .slice(0, 30);

        const a = document.createElement('a');
        a.href = url;
        a.download = `google_firmy_${querySlug}_${dateStr}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // --- GŁÓWNA PĘTLA ZBIERANIA ---
    async function startScraping(limit, skipSponsored, updateStatus, onFinish) {
        isRunning = true;
        shouldStop = false;
        const collected = [];

        try {
            const items = await scrollListToLimit(limit, skipSponsored, updateStatus);
            const total = Math.min(items.length, limit);

            if (total === 0) {
                updateStatus('Nie znaleziono żadnych firm na liście.');
                onFinish(collected);
                return;
            }

            for (let i = 0; i < total; i++) {
                if (shouldStop) break;

                const item = items[i];
                const hint = normalizeText(item.getAttribute('aria-label') || item.textContent || '');
                updateStatus(`Postęp: ${i + 1}/${total} — otwieram...`);

                try {
                    const prevTitle = getCurrentCardTitle();
                    item.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    await sleep(250);
                    item.click();

                    await waitForCardChange(prevTitle, hint);
                    await randomDelay(1000, 2000);

                    const data = isMapsPage()
                        ? extractFromMapsCard()
                        : extractFromSearchPlacesCard(item);

                    if (!data.nazwa && hint) {
                        data.nazwa = hint.split('·')[0].trim();
                    }

                    collected.push(data);
                    updateStatus(`Postęp: ${i + 1}/${total} (${data.nazwa.slice(0, 28)}...)`);
                } catch (err) {
                    console.warn('[CSV Scraper] Błąd przy firmie nr', i + 1, err);
                    collected.push({ nazwa: hint || '', adres: '', telefon: '', www: '', ocena: '', opinie: '' });
                }
            }

            if (collected.length > 0) {
                downloadCsv(collected);
                updateStatus(`Gotowe! Pobrano ${collected.length}/${total} firm do CSV.`);
            } else {
                updateStatus('Brak danych do zapisania.');
            }
        } finally {
            isRunning = false;
            onFinish(collected);
        }
    }

    // --- INTERFEJS UŻYTKOWNIKA (PRZYCISK I PANEL) ---
    function injectPanel() {
        if (document.getElementById(PANEL_ID)) return;

        const panel = document.createElement('div');
        panel.id = PANEL_ID;
        Object.assign(panel.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: '999999',
            background: '#ffffff',
            color: '#202124',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
            padding: '12px 14px',
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            width: '260px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
        });

        const title = document.createElement('div');
        title.textContent = 'Eksport firm do Excela (CSV)';
        title.style.fontWeight = 'bold';
        title.style.fontSize = '14px';

        const limitRow = document.createElement('label');
        limitRow.style.display = 'flex';
        limitRow.style.alignItems = 'center';
        limitRow.style.justifyContent = 'space-between';
        limitRow.textContent = 'Limit firm: ';

        const limitInput = document.createElement('input');
        limitInput.type = 'number';
        limitInput.min = '1';
        limitInput.max = '500';
        limitInput.value = '40';
        Object.assign(limitInput.style, {
            width: '70px',
            padding: '4px 6px',
            border: '1px solid #dadce0',
            borderRadius: '6px'
        });
        limitRow.appendChild(limitInput);

        const adsRow = document.createElement('label');
        adsRow.style.display = 'flex';
        adsRow.style.alignItems = 'center';
        adsRow.style.gap = '6px';
        adsRow.style.cursor = 'pointer';

        const adsCheckbox = document.createElement('input');
        adsCheckbox.type = 'checkbox';
        adsCheckbox.checked = true;
        adsRow.appendChild(adsCheckbox);
        adsRow.appendChild(document.createTextNode('Pomiń sponsorowane'));

        const btn = document.createElement('button');
        btn.textContent = 'Zbierz firmy do CSV';
        Object.assign(btn.style, {
            background: '#1a73e8',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '8px 12px',
            fontWeight: 'bold',
            cursor: 'pointer'
        });

        const status = document.createElement('div');
        status.textContent = 'Gotowy do pracy.';
        status.style.fontSize = '12px';
        status.style.color = '#5f6368';
        status.style.wordBreak = 'break-word';

        btn.addEventListener('click', () => {
            if (isRunning) {
                shouldStop = true;
                btn.textContent = 'Zatrzymywanie...';
                btn.disabled = true;
                return;
            }
            const limit = Math.max(1, parseInt(limitInput.value, 10) || 40);
            btn.textContent = 'Zatrzymaj (zapisze zebrane)';
            btn.style.background = '#d93025';
            limitInput.disabled = true;

            startScraping(
                limit,
                adsCheckbox.checked,
                (msg) => {
                    status.textContent = msg;
                },
                () => {
                    btn.textContent = 'Zbierz firmy do CSV';
                    btn.style.background = '#1a73e8';
                    btn.disabled = false;
                    limitInput.disabled = false;
                }
            );
        });

        panel.append(title, limitRow, adsRow, btn, status);
        document.body.appendChild(panel);
    }

    function checkAndTogglePanel() {
        const hasResults = !!findResultsContainer();
        const existing = document.getElementById(PANEL_ID);
        if (hasResults && !existing) {
            injectPanel();
        } else if (!hasResults && existing && !isRunning) {
            existing.remove();
        }
    }

    setInterval(checkAndTogglePanel, 1500);
})();
