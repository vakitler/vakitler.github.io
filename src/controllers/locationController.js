import { DISTRICT_COORDS } from '../constants/districtCoords';
import { formatLocationName } from '../utils/text';

export function createLocationController({
    apiBase,
    fetchJson,
    formatDateKey,
    getEl,
    getCurrentLang,
    prepareSearchIndex,
    showMessage,
    t,
    toggleSettings,
    updateLocationUI,
    onPrayerDataLoading,
    onPrayerDataReady
}) {
    let countriesData = [];
    let regionsData = [];
    let citiesData = [];

    let selectedCountryData = null;
    let selectedRegionData = null;
    let selectedCityData = null;
    let countriesLoadFailed = false;

    function getDisplayName(name) {
        return formatLocationName(name, getCurrentLang ? getCurrentLang() : 'tr');
    }

    function getSavedLocation() {
        const savedLocation = localStorage.getItem('selectedCity');
        if (!savedLocation) return null;

        try {
            const parsed = JSON.parse(savedLocation);
            if (!parsed || typeof parsed !== 'object' || !parsed.id || !parsed.cityName) {
                localStorage.removeItem('selectedCity');
                return null;
            }
            return parsed;
        } catch (err) {
            console.error('Kaydedilen konum verisi bozuk:', err);
            localStorage.removeItem('selectedCity');
            return null;
        }
    }

    function getSelectedState() {
        return {
            selectedCountryData,
            selectedRegionData,
            selectedCityData
        };
    }

    function normalizeName(s) {
        if (!s) return '';
        let str = s.toString().trim();
        str = str.replace(/İ/g, 'i').replace(/I/g, 'ı');
        str = str.toLowerCase();
        return str
            .replace(/ç/g, 'c')
            .replace(/ğ/g, 'g')
            .replace(/ı/g, 'i')
            .replace(/ö/g, 'o')
            .replace(/ş/g, 's')
            .replace(/ü/g, 'u')
            .replace(/[^a-z0-9]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function sortCountries(list) {
        if (!Array.isArray(list)) return [];
        const priority = (name) => {
            const norm = normalizeName(name);
            if (norm === 'turkiye') return 0;
            if (norm === 'kuzey kibris') return 1;
            return 2;
        };

        return [...list].sort((a, b) => {
            const pa = priority(a.UlkeAdi);
            const pb = priority(b.UlkeAdi);
            if (pa !== pb) return pa - pb;
            return (a.UlkeAdi || '').localeCompare(b.UlkeAdi || '', 'tr-TR');
        });
    }

    function sortByKey(list, key) {
        if (!Array.isArray(list)) return [];
        return [...list].sort((a, b) => (a[key] || '').localeCompare(b[key] || '', 'tr-TR'));
    }

    function getCountriesData() {
        return countriesData;
    }

    function getRegionsData() {
        return regionsData;
    }

    function getCitiesData() {
        return citiesData;
    }

    function setSelectedFromSaved(city) {
        if (!city?.country || !city?.region || !city?.city) return;

        selectedCountryData = city.country;
        selectedRegionData = city.region;
        selectedCityData = city.city;

        getEl('text-country').innerText = getDisplayName(city.country.name);
        getEl('text-region').innerText = getDisplayName(city.region.name);
        getEl('text-city').innerText = getDisplayName(city.city.displayName || city.city.name);

        getEl('btn-region').disabled = false;
        getEl('btn-city').disabled = false;
    }

    function refreshSelectedDropdownTexts() {
        if (selectedCountryData) {
            getEl('text-country').innerText = getDisplayName(selectedCountryData.name);
        } else if (countriesLoadFailed) {
            getEl('text-country').innerText = t('retryLoad');
        }
        if (selectedRegionData) {
            getEl('text-region').innerText = getDisplayName(selectedRegionData.name);
        }
        if (selectedCityData) {
            getEl('text-city').innerText = getDisplayName(selectedCityData.displayName || selectedCityData.name);
        }
    }

    function prefetchSavedHierarchy(city) {
        if (!city?.country?.id || !city?.region?.id) return;

        fetchJson(`${apiBase}/sehirler/${city.country.id}`).then((data) => {
            regionsData = sortByKey(data, 'SehirAdi');
            prepareSearchIndex(regionsData, 'SehirAdi');
        }).catch(() => {});

        fetchJson(`${apiBase}/ilceler/${city.region.id}`).then((data) => {
            citiesData = sortByKey(data, 'IlceAdi');
            prepareSearchIndex(citiesData, 'IlceAdi');
        }).catch(() => {});
    }

    async function loadCountries() {
        countriesLoadFailed = false;
        const btnCountry = getEl('btn-country');
        if (btnCountry) btnCountry.disabled = true;
        if (!selectedCountryData) {
            getEl('text-country').innerText = t('loading');
        }

        try {
            const rawCountries = await fetchJson(`${apiBase}/ulkeler`);
            countriesData = sortCountries(rawCountries);
            prepareSearchIndex(countriesData, 'UlkeAdi');

            if (btnCountry) btnCountry.disabled = false;
            if (!selectedCountryData) {
                getEl('text-country').innerText = t('selectCountry');
            }
        } catch (err) {
            countriesLoadFailed = true;
            if (btnCountry) btnCountry.disabled = false;
            if (!selectedCountryData) {
                getEl('text-country').innerText = t('retryLoad');
            }
            showMessage(t('errLoadCountries'));
            console.error(err);
        }
    }

    function retryLoadCountriesIfNeeded() {
        if (!countriesLoadFailed) return false;
        loadCountries();
        return true;
    }

    async function loadRegions(countryId) {
        selectedRegionData = null;
        selectedCityData = null;

        const btnRegion = getEl('btn-region');
        const btnCity = getEl('btn-city');

        btnRegion.disabled = true;
        btnCity.disabled = true;
        getEl('text-region').innerText = t('loading');
        getEl('text-city').innerText = t('selectCityFirst');

        try {
            const rawRegions = await fetchJson(`${apiBase}/sehirler/${countryId}`);
            regionsData = sortByKey(rawRegions, 'SehirAdi');
            prepareSearchIndex(regionsData, 'SehirAdi');

            btnRegion.disabled = false;
            getEl('text-region').innerText = t('selectCity');
        } catch (err) {
            getEl('text-region').innerText = t('errLoadRegions');
            showMessage(t('errLoadRegions'));
            console.error(err);
        }
    }

    async function loadCities(regionId) {
        selectedCityData = null;

        const btnCity = getEl('btn-city');
        btnCity.disabled = true;
        getEl('text-city').innerText = t('loading');

        try {
            const rawCities = await fetchJson(`${apiBase}/ilceler/${regionId}`);
            citiesData = sortByKey(rawCities, 'IlceAdi');
            prepareSearchIndex(citiesData, 'IlceAdi');

            btnCity.disabled = false;
            getEl('text-city').innerText = t('selectDistrict');
        } catch (err) {
            getEl('text-city').innerText = t('errLoadCities');
            showMessage(t('errLoadCities'));
            console.error(err);
        }
    }

    function calculateDistanceKm(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    function getDistrictCoords(districtName, regionName) {
        const key = `${districtName}_${regionName}`;
        if (DISTRICT_COORDS[key]) return DISTRICT_COORDS[key];

        const normKey = normalizeName(key);
        for (const [k, coords] of Object.entries(DISTRICT_COORDS)) {
            if (normalizeName(k) === normKey) return coords;
        }
        return null;
    }

    async function getReverseGeocode(lat, lon) {
        try {
            const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=tr`;
            const bdcRes = await fetchJson(bdcUrl, false);
            if (bdcRes && bdcRes.countryCode) {
                const adminNames = (bdcRes.localityInfo?.administrative || []).map((a) => a.name);
                return {
                    address: {
                        country: bdcRes.countryName,
                        country_code: bdcRes.countryCode,
                        province: bdcRes.principalSubdivision,
                        state: bdcRes.principalSubdivision,
                        city: bdcRes.city,
                        county: bdcRes.locality,
                        town: bdcRes.locality,
                        locality: bdcRes.locality,
                        admin_names: adminNames
                    },
                    display_name: [bdcRes.locality, bdcRes.city, bdcRes.principalSubdivision, bdcRes.countryName].filter(Boolean).join(', ')
                };
            }
        } catch (err) {
            console.warn('BigDataCloud reverse geocode failed, trying Nominatim fallback', err);
        }

        try {
            const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=tr`;
            const res = await fetchJson(url, false);
            if (res && res.address) {
                return res;
            }
        } catch (err) {
            console.warn('Nominatim reverse geocode failed', err);
        }

        return null;
    }

    async function findNearestDistrictByCoords(lat, lon, regionName, countryName, cities) {
        if (!cities || cities.length === 0) return null;
        if (cities.length === 1) return cities[0];

        let minDistance = Infinity;
        let nearestCity = null;

        for (const cityItem of cities) {
            const coords = getDistrictCoords(cityItem.IlceAdi, regionName);
            if (coords) {
                const dist = calculateDistanceKm(lat, lon, coords[0], coords[1]);
                if (dist < minDistance) {
                    minDistance = dist;
                    nearestCity = cityItem;
                }
            }
        }

        if (nearestCity) {
            return nearestCity;
        }

        return cities[0];
    }

    async function autoDetectLocation() {
        if (!navigator || !navigator.geolocation) {
            showMessage(t('errGeoUnavailable'));
            return;
        }

        const autoLocateBtn = getEl('btn-auto-locate');
        if (autoLocateBtn) {
            if (autoLocateBtn.disabled) return false;
            autoLocateBtn.disabled = true;
            autoLocateBtn.innerText = t('locDetecting');
        }
        const resetAutoLocateBtn = () => {
            if (autoLocateBtn) {
                autoLocateBtn.disabled = false;
                autoLocateBtn.innerText = t('autoLocate');
            }
        };

        return new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(async (pos) => {
                try {
                    const lat = pos.coords.latitude;
                    const lon = pos.coords.longitude;

                    const geo = await getReverseGeocode(lat, lon);

                    if (!geo) {
                        showMessage(t('errGeoFailed'));
                        resetAutoLocateBtn();
                        resolve(false);
                        return;
                    }

                    const address = (geo && geo.address) || {};
                    const countryCode = (address['country_code'] || '').toLowerCase();
                    const countryName = address.country || countryCode || '';

                    if (!countriesData || countriesData.length === 0) {
                        await loadCountries();
                    }

                    const normCountry = normalizeName(countryName);
                    let foundCountry = countriesData.find((c) => {
                        const normUlke = normalizeName(c.UlkeAdi);
                        return normUlke.includes(normCountry) || normCountry.includes(normUlke);
                    });

                    if (!foundCountry && (countryCode === 'tr' || normCountry.includes('turk'))) {
                        foundCountry = countriesData.find((c) => normalizeName(c.UlkeAdi).includes('turk')) || countriesData[0];
                    }

                    if (!foundCountry && countriesData.length > 0) {
                        foundCountry = countriesData[0];
                    }

                    if (!foundCountry) {
                        showMessage(t('errGeoNoMatch'));
                        resetAutoLocateBtn();
                        resolve(false);
                        return;
                    }

                    const fullGeoText = normalizeName(
                        `${geo.display_name || ''} ${Object.values(address).flat().join(' ')}`
                    );

                    await loadRegions(foundCountry.UlkeID);

                    const IGNORED_GEO_TERMS = ['marmara', 'ege', 'akdeniz', 'karadeniz', 'anadolu', 'region', 'bolgesi'];

                    const regionCandidates = [
                        address.province,
                        address.state,
                        address.admin_level_4,
                        address.city,
                        address.county,
                        address.district,
                        address.state_district,
                        address.town,
                        ...(address.admin_names || [])
                    ].filter(Boolean).filter((cand) => {
                        const norm = normalizeName(cand);
                        return !IGNORED_GEO_TERMS.some((term) => norm.includes(term) && norm !== 'marmara ereglisi');
                    });

                    let foundRegion = null;

                    for (const rCand of regionCandidates) {
                        const normRCand = normalizeName(rCand);
                        if (!normRCand) continue;
                        foundRegion = regionsData.find((r) => normalizeName(r.SehirAdi) === normRCand);
                        if (foundRegion) break;
                    }

                    if (!foundRegion) {
                        for (const rCand of regionCandidates) {
                            const normRCand = normalizeName(rCand);
                            if (!normRCand) continue;
                            foundRegion = regionsData.find((r) => {
                                const normSehir = normalizeName(r.SehirAdi);
                                return normSehir.includes(normRCand) || normRCand.includes(normSehir);
                            });
                            if (foundRegion) break;
                        }
                    }

                    if (!foundRegion) {
                        foundRegion = regionsData.find((r) => {
                            const normSehir = normalizeName(r.SehirAdi);
                            return normSehir && normSehir.length > 2 && fullGeoText.includes(normSehir);
                        });
                    }

                    if (!foundRegion && regionsData.length > 0) {
                        foundRegion = regionsData[0];
                    }

                    if (!foundRegion) {
                        showMessage(t('errGeoNoMatch'));
                        resetAutoLocateBtn();
                        resolve(false);
                        return;
                    }

                    await loadCities(foundRegion.SehirID);

                    const normRegionName = normalizeName(foundRegion.SehirAdi);

                    const rawDistrictCandidates = [
                        address.county,
                        address.district,
                        address.town,
                        address.city_district,
                        address.municipality,
                        address.suburb,
                        address.village,
                        address.neighbourhood,
                        address.state_district,
                        address.locality,
                        ...(address.admin_names || [])
                    ].filter(Boolean);

                    let foundCity = null;

                    for (const cand of rawDistrictCandidates) {
                        const normCand = normalizeName(cand);
                        if (!normCand || normCand === normRegionName) continue;
                        foundCity = citiesData.find((c) => normalizeName(c.IlceAdi) === normCand);
                        if (foundCity) break;
                    }

                    if (!foundCity) {
                        for (const cand of rawDistrictCandidates) {
                            const normCand = normalizeName(cand);
                            if (!normCand || normCand === normRegionName) continue;
                            foundCity = citiesData.find((c) => {
                                const normIlce = normalizeName(c.IlceAdi);
                                return normIlce !== normRegionName && (normIlce.includes(normCand) || normCand.includes(normIlce));
                            });
                            if (foundCity) break;
                        }
                    }

                    if (!foundCity) {
                        foundCity = citiesData.find((c) => {
                            const normIlce = normalizeName(c.IlceAdi);
                            return normIlce && normIlce !== normRegionName && fullGeoText.includes(normIlce);
                        });
                    }

                    if (!foundCity && citiesData.length > 1) {
                        foundCity = await findNearestDistrictByCoords(
                            lat,
                            lon,
                            foundRegion.SehirAdi,
                            foundCountry.UlkeAdi,
                            citiesData
                        );
                    }

                    if (!foundCity) {
                        foundCity = citiesData.find((c) => normalizeName(c.IlceAdi) === normRegionName) ||
                                    citiesData.find((c) => normalizeName(c.IlceAdi).includes('merkez'));
                    }

                    if (!foundCity && citiesData.length > 0) {
                        foundCity = citiesData[0];
                    }

                    if (!foundCity) {
                        showMessage(t('errGeoNoMatch'));
                        resetAutoLocateBtn();
                        resolve(false);
                        return;
                    }

                    selectedCountryData = { id: foundCountry.UlkeID, name: foundCountry.UlkeAdi };
                    selectedRegionData = { id: foundRegion.SehirID, name: foundRegion.SehirAdi };
                    selectedCityData = { id: foundCity.IlceID, name: foundCity.IlceAdi };

                    getEl('text-country').innerText = getDisplayName(selectedCountryData.name);
                    getEl('text-region').innerText = getDisplayName(selectedRegionData.name);
                    getEl('text-city').innerText = getDisplayName(selectedCityData.name);

                    await saveLocation();
                    resetAutoLocateBtn();
                    resolve(true);
                } catch (err) {
                    console.error('Auto detect error', err);
                    showMessage(t('errGeoFailed'));
                    resetAutoLocateBtn();
                    resolve(false);
                }
            }, (err) => {
                console.error('Geolocation error', err);
                let msgKey = 'errGeoFailed';
                if (err?.code === 1) msgKey = 'errGeoDenied';
                else if (err?.code === 2) msgKey = 'errGeoUnavailablePos';
                else if (err?.code === 3) msgKey = 'errGeoTimeout';

                showMessage(t(msgKey));
                resetAutoLocateBtn();
                resolve(false);
            }, { enableHighAccuracy: false, timeout: 10000 });
        });
    }

    function handleSelect(type, id, name) {
        if (type === 'country') {
            selectedCountryData = { id, name };
            loadRegions(id);
            return;
        }

        if (type === 'region') {
            selectedRegionData = { id, name };
            loadCities(id);
            return;
        }

        if (type === 'city') {
            selectedCityData = { id, name };
        }
    }

    async function saveLocation() {
        if (!selectedCityData || !selectedRegionData || !selectedCountryData) {
            showMessage(t('errSelectDistrict'));
            return;
        }

        const cityName = (normalizeName(selectedRegionData.name) === normalizeName(selectedCityData.name))
            ? selectedRegionData.name
            : `${selectedRegionData.name}, ${selectedCityData.name}`;

        const cityData = {
            id: selectedCityData.id,
            cityName,
            country: selectedCountryData,
            region: selectedRegionData,
            city: selectedCityData
        };

        localStorage.setItem('selectedCity', JSON.stringify(cityData));
        updateLocationUI(cityData.cityName);
        toggleSettings(false);
        onPrayerDataLoading?.();
        await fetchPrayerTimes(cityData.id);
    }

    async function fetchPrayerTimes(cityId) {
        const cacheKey = `prayerTimes_${cityId}`;
        const cachedData = localStorage.getItem(cacheKey);
        const formattedToday = formatDateKey(new Date());

        if (cachedData) {
            try {
                const parsedData = JSON.parse(cachedData);
                const todayIndex = parsedData.findIndex((d) => d.MiladiTarihKisa === formattedToday);

                if (todayIndex !== -1) {
                    onPrayerDataReady(parsedData);
                    return;
                }
            } catch (e) {
                localStorage.removeItem(cacheKey);
            }
        }

        try {
            const data = await fetchJson(`${apiBase}/vakitler/${cityId}`, false);
            localStorage.setItem(cacheKey, JSON.stringify(data));
            onPrayerDataReady(data);
        } catch (err) {
            if (cachedData) {
                try {
                    const fallbackData = JSON.parse(cachedData);
                    if (Array.isArray(fallbackData) && fallbackData.length > 0) {
                        onPrayerDataReady(fallbackData);
                    }
                } catch (e) {}
            }
            showMessage(t('errFetchTimes'));
            console.error(err);
        }
    }

    return {
        fetchPrayerTimes,
        getCitiesData,
        getCountriesData,
        getRegionsData,
        getSavedLocation,
        getSelectedState,
        handleSelect,
        loadCountries,
        prefetchSavedHierarchy,
        refreshSelectedDropdownTexts,
        retryLoadCountriesIfNeeded,
        saveLocation,
        autoDetectLocation,
        setSelectedFromSaved
    };
}
