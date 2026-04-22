import type { Country, Platform } from '../../../types';

const platforms: Array<Platform | 'all'> = ['all', 'Spotify', 'Apple Music', 'YouTube'];
const countries: Array<Country | 'all'> = ['all', 'GLOBAL', 'KR', 'US', 'JP', 'ID', 'PH', 'TH'];

interface FilterPanelProps {
  query: string;
  platform: Platform | 'all';
  country: Country | 'all';
  onQueryChange: (query: string) => void;
  onPlatformChange: (platform: Platform | 'all') => void;
  onCountryChange: (country: Country | 'all') => void;
}

export function FilterPanel({
  query,
  platform,
  country,
  onQueryChange,
  onPlatformChange,
  onCountryChange,
}: FilterPanelProps) {
  return (
    <aside className="filter-panel" aria-label="Track filters">
      <div className="panel-title">
        <h2>Filters</h2>
        <span>Catalog slice</span>
      </div>

      <label className="field-group">
        Search
        <input
          type="search"
          value={query}
          placeholder="Track, artist, composer"
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </label>

      <label className="field-group">
        Platform
        <select value={platform} onChange={(event) => onPlatformChange(event.target.value as Platform | 'all')}>
          {platforms.map((item) => (
            <option key={item} value={item}>
              {item === 'all' ? 'All platforms' : item}
            </option>
          ))}
        </select>
      </label>

      <label className="field-group">
        Country
        <select value={country} onChange={(event) => onCountryChange(event.target.value as Country | 'all')}>
          {countries.map((item) => (
            <option key={item} value={item}>
              {item === 'all' ? 'All countries' : item}
            </option>
          ))}
        </select>
      </label>

      <div className="assumption-box">
        <span>Royalty assumptions</span>
        <p>Spotify $0.004, Apple Music $0.008, YouTube $0.0015 per stream.</p>
      </div>
    </aside>
  );
}
