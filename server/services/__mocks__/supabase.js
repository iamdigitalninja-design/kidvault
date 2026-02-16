// Mock Supabase client for testing
// Simulates PostgREST query builder pattern

const MOCK_VIDEOS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    youtube_id: 'dQw4w9WgXcQ',
    title: 'Baby Shark Dance',
    channel_name: 'Pinkfong',
    channel_id: 'UC-_8dJGKq5MU4d4qYnEi8w',
    thumbnail_url: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
    duration: 136,
    view_count: 14000000000,
    category: 'nursery',
    status: 'approved',
    is_short: false,
    is_educational: false,
    is_featured: false,
    is_reward: false,
    watch_count: 0,
    last_watched: null,
    custom_thumb: null,
    custom_title: null,
    added_at: '2025-01-01T00:00:00Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    youtube_id: 'XqZsoesa55w',
    title: 'Wheels On The Bus',
    channel_name: 'CoComelon',
    channel_id: 'UCbCmjCuTUZos6Inko4u57UQ',
    thumbnail_url: 'https://img.youtube.com/vi/XqZsoesa55w/maxresdefault.jpg',
    duration: 210,
    view_count: 5000000000,
    category: 'nursery',
    status: 'approved',
    is_short: false,
    is_educational: false,
    is_featured: true,
    is_reward: false,
    watch_count: 5,
    last_watched: null,
    custom_thumb: null,
    custom_title: null,
    added_at: '2025-01-02T00:00:00Z',
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    youtube_id: 'eCJn88QDKAY',
    title: 'Phonics Song',
    channel_name: 'Kids TV',
    channel_id: 'UCzsoJyP6N3SshRn9eGvXG_g',
    thumbnail_url: 'https://img.youtube.com/vi/eCJn88QDKAY/maxresdefault.jpg',
    duration: 180,
    view_count: 800000000,
    category: 'alphabet',
    status: 'approved',
    is_short: true,
    is_educational: true,
    is_featured: false,
    is_reward: false,
    watch_count: 0,
    last_watched: null,
    custom_thumb: null,
    custom_title: null,
    added_at: '2025-01-03T00:00:00Z',
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    youtube_id: 'pendingVid01',
    title: 'Pending Video',
    channel_name: 'SomeChannel',
    channel_id: 'UCtest123',
    thumbnail_url: 'https://img.youtube.com/vi/pendingVid01/maxresdefault.jpg',
    duration: 300,
    view_count: 100000,
    category: 'general',
    status: 'pending',
    is_short: false,
    is_educational: false,
    is_featured: false,
    is_reward: false,
    watch_count: 0,
    last_watched: null,
    custom_thumb: null,
    custom_title: null,
    added_at: '2025-01-04T00:00:00Z',
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    youtube_id: 'blockedVid01',
    title: 'Blocked Video',
    channel_name: 'BadChannel',
    channel_id: 'UCbad123',
    thumbnail_url: 'https://img.youtube.com/vi/blockedVid01/maxresdefault.jpg',
    duration: 600,
    view_count: 50000,
    category: 'general',
    status: 'blocked',
    is_short: false,
    is_educational: false,
    is_featured: false,
    is_reward: false,
    watch_count: 0,
    last_watched: null,
    custom_thumb: null,
    custom_title: null,
    added_at: '2025-01-05T00:00:00Z',
  },
];

const MOCK_SETTINGS = {
  parent_pin: '1234',
  country_whitelist: ['IN', 'US', 'GB', 'AU'],
  keyword_blacklist: ['elsagate', 'scary', 'horror', 'prank', 'mukbang'],
  daily_time_budget: 120,
  schedule_windows: [{ start: '10:00', end: '12:00' }, { start: '16:00', end: '17:30' }],
  dimming_start_min: 30,
  grayscale_start_min: 60,
  break_interval_min: 20,
  current_mood: 'normal',
  now_playing: null,
  repeat_limit: 3,
  reset_timer: null,
};

const MOCK_WATCH_HISTORY = [];
const MOCK_SEARCH_QUERIES = [];

// Deep clone helper
function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Build a chainable query builder
function createQueryBuilder(tableName) {
  const s = {
    filters: [],
    selectFields: '*',
    selectOptions: null,
    isSingle: false,
    limitVal: null,
    insertData: null,
    updateData: null,
    upsertData: null,
  };

  function getTable() {
    switch (tableName) {
      case 'videos': return clone(MOCK_VIDEOS);
      case 'settings': return Object.entries(MOCK_SETTINGS).map(([key, value]) => ({ key, value }));
      case 'watch_history': return clone(MOCK_WATCH_HISTORY);
      case 'search_queries': return clone(MOCK_SEARCH_QUERIES);
      default: return [];
    }
  }

  function applyFilters(data) {
    let result = data;
    const regularFilters = s.filters.filter(f => f.type !== 'or_ilike');
    const orIlike = s.filters.find(f => f.type === 'or_ilike');

    for (const f of regularFilters) {
      if (f.type === 'eq') {
        result = result.filter(row => {
          const val = row[f.column];
          if (typeof val === 'boolean') return val === f.value;
          return val === f.value;
        });
      } else if (f.type === 'neq') {
        result = result.filter(row => row[f.column] !== f.value);
      } else if (f.type === 'ilike') {
        const re = new RegExp(f.value.replace(/%/g, '.*'), 'i');
        result = result.filter(row => re.test(String(row[f.column] || '')));
      } else if (f.type === 'in') {
        result = result.filter(row => f.value.includes(row[f.column]));
      } else if (f.type === 'gte') {
        result = result.filter(row => row[f.column] >= f.value);
      }
    }

    if (orIlike) {
      result = result.filter(row =>
        orIlike.orFilters.some(({ column, pattern }) => {
          const re = new RegExp(pattern.replace(/%/g, '.*'), 'i');
          return re.test(String(row[column] || ''));
        })
      );
    }

    return result;
  }

  function doResolve() {
    // Insert
    if (s.insertData) {
      const items = Array.isArray(s.insertData) ? s.insertData : [s.insertData];
      if (tableName === 'watch_history') MOCK_WATCH_HISTORY.push(...items);
      if (tableName === 'search_queries') MOCK_SEARCH_QUERIES.push(...items);
      return { data: items, error: null, count: null };
    }

    // Update
    if (s.updateData) {
      if (tableName === 'videos') {
        const targets = applyFilters(getTable());
        for (const t of targets) {
          const idx = MOCK_VIDEOS.findIndex(v => v.youtube_id === t.youtube_id);
          if (idx >= 0) Object.assign(MOCK_VIDEOS[idx], s.updateData);
        }
      }
      return { data: null, error: null, count: null };
    }

    // Upsert
    if (s.upsertData) {
      if (tableName === 'settings') {
        const d = Array.isArray(s.upsertData) ? s.upsertData : [s.upsertData];
        for (const item of d) MOCK_SETTINGS[item.key] = item.value;
      }
      return { data: null, error: null, count: null };
    }

    // Select
    let data = getTable();
    data = applyFilters(data);
    if (s.limitVal) data = data.slice(0, s.limitVal);

    // Count-only (head: true)
    if (s.selectOptions && s.selectOptions.head) {
      return { data: null, error: null, count: data.length };
    }

    // Single row
    if (s.isSingle) {
      if (data.length === 0) {
        return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
      }
      return { data: data[0], error: null, count: null };
    }

    return { data, error: null, count: data.length };
  }

  const builder = {
    select(fields, options) {
      s.selectFields = fields || '*';
      s.selectOptions = options || null;
      return builder;
    },
    eq(col, val) { s.filters.push({ type: 'eq', column: col, value: val }); return builder; },
    neq(col, val) { s.filters.push({ type: 'neq', column: col, value: val }); return builder; },
    ilike(col, val) { s.filters.push({ type: 'ilike', column: col, value: val }); return builder; },
    in(col, val) { s.filters.push({ type: 'in', column: col, value: val }); return builder; },
    gte(col, val) { s.filters.push({ type: 'gte', column: col, value: val }); return builder; },
    or(orStr) {
      const parts = orStr.split(',');
      const orFilters = [];
      for (const part of parts) {
        const m = part.match(/(\w+)\.ilike\.(.+)/);
        if (m) orFilters.push({ column: m[1], pattern: m[2] });
      }
      if (orFilters.length > 0) s.filters.push({ type: 'or_ilike', orFilters });
      return builder;
    },
    limit(n) { s.limitVal = n; return builder; },
    single() { s.isSingle = true; return builder; },
    order() { return builder; },
    insert(data) { s.insertData = data; return builder; },
    update(data) { s.updateData = data; return builder; },
    upsert(data) { s.upsertData = data; return builder; },
    then(onResolve, onReject) {
      try {
        const result = doResolve();
        return Promise.resolve(result).then(onResolve, onReject);
      } catch (err) {
        return Promise.reject(err).then(null, onReject);
      }
    },
  };

  return builder;
}

const mockSupabase = {
  from(tableName) {
    return createQueryBuilder(tableName);
  },
};

module.exports = mockSupabase;
