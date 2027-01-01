import { Check, LocateFixed, MapPin, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface DistrictPoint {
  name: string;
  lat: number;
  lon: number;
}

export const UZ_LOCATION_MAP: Record<string, DistrictPoint[]> = {
  'Toshkent shahri': [
    { name: 'Chilonzor tumani', lat: 41.2856, lon: 69.2044 },
    { name: 'Yunusobod tumani', lat: 41.3653, lon: 69.2886 },
    { name: 'Mirzo Ulug‘bek tumani', lat: 41.3375, lon: 69.3358 },
    { name: 'Mirobod tumani', lat: 41.2925, lon: 69.2797 },
    { name: 'Shayxontohur tumani', lat: 41.3219, lon: 69.2392 },
    { name: 'Yakkasaroy tumani', lat: 41.2812, lon: 69.2475 },
    { name: 'Sergeli tumani', lat: 41.2248, lon: 69.2225 },
    { name: 'Uchtepa tumani', lat: 41.2941, lon: 69.1704 },
    { name: 'Olmazor tumani', lat: 41.3514, lon: 69.2211 },
    { name: 'Yashnobod tumani', lat: 41.2922, lon: 69.3322 },
    { name: 'Bektemir tumani', lat: 41.2111, lon: 69.3347 },
    { name: 'Yangihayot tumani', lat: 41.1965, lon: 69.2301 },
  ],
  'Toshkent viloyati': [
    { name: 'Nurafshon shahri', lat: 41.0422, lon: 69.3578 },
    { name: 'Chirchiq shahri', lat: 41.4689, lon: 69.5822 },
    { name: 'Olmaliq shahri', lat: 40.8447, lon: 69.5983 },
    { name: 'Bekobod shahri', lat: 40.2208, lon: 69.2697 },
    { name: 'Angren shahri', lat: 41.0167, lon: 70.1436 },
    { name: 'Zangiota tumani', lat: 41.1986, lon: 69.1494 },
    { name: 'Qibray tumani', lat: 41.3894, lon: 69.4650 },
  ],
  Samarqand: [
    { name: 'Samarqand shahri', lat: 39.6542, lon: 66.9597 },
    { name: 'Kattaqo‘rg‘on shahri', lat: 39.8989, lon: 66.2561 },
    { name: 'Urgut tumani', lat: 39.4022, lon: 67.2431 },
    { name: 'Pastdarg‘om tumani', lat: 39.5614, lon: 66.7536 },
  ],
  Buxoro: [
    { name: 'Buxoro shahri', lat: 39.7747, lon: 64.4286 },
    { name: 'Kogon shahri', lat: 39.7228, lon: 64.5517 },
    { name: 'G‘ijduvon tumani', lat: 40.1000, lon: 64.6833 },
  ],
  'Farg‘ona': [
    { name: 'Farg‘ona shahri', lat: 40.3842, lon: 71.7843 },
    { name: 'Qo‘qon shahri', lat: 40.5286, lon: 70.9425 },
    { name: 'Marg‘ilon shahri', lat: 40.4711, lon: 71.7247 },
  ],
  Andijon: [
    { name: 'Andijon shahri', lat: 40.7821, lon: 72.3442 },
    { name: 'Asaka tumani', lat: 40.6415, lon: 72.2387 },
    { name: 'Shahrixon tumani', lat: 40.7133, lon: 72.0572 },
  ],
  Namangan: [
    { name: 'Namangan shahri', lat: 41.0011, lon: 71.6673 },
    { name: 'Chust tumani', lat: 41.0033, lon: 71.2378 },
  ],
  Qashqadaryo: [
    { name: 'Qarshi shahri', lat: 38.8606, lon: 65.7891 },
    { name: 'Shahrisabz shahri', lat: 39.0578, lon: 66.8342 },
  ],
  Surxondaryo: [
    { name: 'Termiz shahri', lat: 37.2242, lon: 67.2783 },
    { name: 'Denov tumani', lat: 38.2672, lon: 67.8989 },
  ],
  Xorazm: [
    { name: 'Urganch shahri', lat: 41.5500, lon: 60.6333 },
    { name: 'Xiva shahri', lat: 41.3783, lon: 60.3639 },
  ],
  Navoiy: [
    { name: 'Navoiy shahri', lat: 40.0844, lon: 65.3792 },
    { name: 'Zarafshon shahri', lat: 41.5722, lon: 64.2056 },
  ],
  Jizzax: [{ name: 'Jizzax shahri', lat: 40.1158, lon: 67.8422 }],
  Sirdaryo: [{ name: 'Guliston shahri', lat: 40.4897, lon: 68.7842 }],
  'Qoraqalpog‘iston': [{ name: 'Nukus shahri', lat: 42.4619, lon: 59.6166 }],
};

const UZ_MAP_REGIONS = Object.keys(UZ_LOCATION_MAP);

interface UzMapPickerProps {
  open: boolean;
  initialRegion: string;
  initialDistrict?: string;
  initialMahalla?: string;
  onClose: () => void;
  onConfirm: (result: { region: string; district: string; mahalla: string; lat: number; lon: number }) => void;
}

export function UzMapPicker({
  open,
  initialRegion,
  initialDistrict = '',
  initialMahalla = '',
  onClose,
  onConfirm,
}: UzMapPickerProps) {
  const regions = UZ_MAP_REGIONS;
  const startRegion = UZ_LOCATION_MAP[initialRegion] ? initialRegion : UZ_MAP_REGIONS[0];

  const [region, setRegion] = useState(startRegion);
  const [districtIdx, setDistrictIdx] = useState(() => {
    const districts = UZ_LOCATION_MAP[startRegion];
    const matchingIndex = districts.findIndex((district) => district.name === initialDistrict);
    return matchingIndex >= 0 ? matchingIndex : 0;
  });
  const [mahalla, setMahalla] = useState(initialMahalla);
  const [customCoords, setCustomCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!open) return;
    const nextRegion = UZ_LOCATION_MAP[initialRegion] ? initialRegion : UZ_MAP_REGIONS[0];
    const nextDistricts = UZ_LOCATION_MAP[nextRegion];
    const matchingIndex = nextDistricts.findIndex((district) => district.name === initialDistrict);
    setRegion(nextRegion);
    setDistrictIdx(matchingIndex >= 0 ? matchingIndex : 0);
    setMahalla(initialMahalla);
    setCustomCoords(null);
  }, [open, initialRegion, initialDistrict, initialMahalla]);

  if (!open) return null;

  const districts = UZ_LOCATION_MAP[region] || UZ_LOCATION_MAP['Toshkent shahri'];
  const activeDistrict = districts[districtIdx] || districts[0];
  const lat = customCoords?.lat ?? activeDistrict.lat;
  const lon = customCoords?.lon ?? activeDistrict.lon;

  const delta = 0.035;
  const bbox = `${(lon - delta).toFixed(4)},${(lat - delta).toFixed(4)},${(lon + delta).toFixed(4)},${(lat + delta).toFixed(4)}`;
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)},${lon.toFixed(5)}`;

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-charcoal/70 p-3 backdrop-blur-sm sm:p-5">
      <div className="anim-modal-in flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-charcoal/10">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-charcoal/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-500 text-white">
              <MapPin className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="font-display text-sm font-bold text-charcoal sm:text-base">
                Xaritadan shahar / tumanni tanlang
              </h3>
              <p className="text-[11px] text-ink/60">
                OLX uslubida viloyat, tuman yoki GPS orqali manzilni tasdiqlang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink/50 hover:bg-cream hover:text-charcoal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Region / District Selectors */}
        <div className="grid gap-3 border-b border-charcoal/10 bg-cream/60 px-5 py-3.5 sm:grid-cols-[1fr_1fr_auto]">
          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setDistrictIdx(0);
              setMahalla('');
              setCustomCoords(null);
            }}
            className="rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-charcoal outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={districtIdx}
            onChange={(e) => {
              setDistrictIdx(Number(e.target.value));
              setMahalla('');
              setCustomCoords(null);
            }}
            className="rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-charcoal outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
          >
            {districts.map((d, idx) => (
              <option key={d.name} value={idx}>
                {d.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-charcoal px-4 py-2.5 text-xs font-bold text-cream transition-colors hover:bg-primary-600 disabled:opacity-60"
          >
            <LocateFixed className="h-4 w-4" />
            {locating ? '...' : 'GPS'}
          </button>
            <label className="text-xs font-bold uppercase tracking-wide text-ink/60 sm:col-span-2">
              Mahalla nomini kiriting *
              <input
                required
                maxLength={100}
                value={mahalla}
                onChange={(event) => setMahalla(event.target.value)}
                placeholder="Masalan, Navro‘z mahallasi"
                className="mt-1.5 w-full rounded-xl bg-white px-3 py-2.5 text-sm font-medium normal-case text-charcoal outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
            </label>
        </div>

        {/* OpenStreetMap Live Preview */}
        <div className="relative h-72 w-full bg-cream sm:h-80">
          <iframe
            key={mapUrl}
            title="Delivery Location Map"
            src={mapUrl}
            className="h-full w-full border-0"
            loading="lazy"
          />
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-charcoal/90 px-3 py-1.5 font-mono text-[11px] font-bold text-cream shadow-card">
            {region}, {activeDistrict.name} ({lat.toFixed(4)}, {lon.toFixed(4)})
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
          <p className="text-xs font-medium text-ink/70">
            Tanlangan manzil: <b className="text-charcoal">{region}, {activeDistrict.name}{mahalla.trim() ? `, ${mahalla.trim()}` : ''}</b>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-cream px-5 py-2.5 text-xs font-bold text-charcoal"
            >
              Bekor qilish
            </button>
            <button
              type="button"
              disabled={!mahalla.trim()}
              onClick={() =>
                onConfirm({
                  region,
                  district: activeDistrict.name,
                  mahalla: mahalla.trim(),
                  lat,
                  lon,
                })
              }
              className="flex items-center gap-1.5 rounded-full bg-primary-500 px-6 py-2.5 text-xs font-bold text-white shadow-card hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              Manzilni tasdiqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
