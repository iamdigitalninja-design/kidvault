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
};

const MOCK_WATCH_HISTORY = [];
const MOCK_SEARCH_QUERIES = [];

// Deep clone helper
function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Build a chainable query builder that resolves data from mock store
function createQueryBuilder(tableName) {
  let filters = [];
  let selectFields = '*';
  let isSingle = false;
  let limitVal = null;
  let insertData = null;
  let updateData = null;
  let upsertData = null;

  function getTable() {
    switch (tableName) {
      case 'videos': return MOCK_VIDEOS;
      case 'settings': return Object.entries(MOCK_SETTINGS).map(([key, value]) => ({ key, value }));
      case 'watch_history': return MOCK_WATCH_HISTORY;
      case 'search_queries': return MOCK_SEARCH_QUERIES;
      default: return [];
    }
  }

  function applyFilters(data) {
    let result = clone(data);
    for (const f of filters) {
      if (f.type === 'eq') {
        result = result.filter(row => row[f.column] === f.value);
      } else if (f.type === 'neq') {
        result = result.filter(row => row[f.column] !== f.value);
      } else if (f.type === 'ilike') {
        const pattern = f.value.replace(/%/g, '.*');
        const re = new RegExp(pattern, 'i');
        result = result.filter(row => re.test(row[f.column]));
      } else if (f.type === 'in') {
        result = result.filter(row => f.value.includes(row[f.column]));
      } else if (f.type === 'gte') {
        result = result.filter(row => row[f.column] >= f.value);
      } else if (f.type === 'or') {
        // simplified: pass through (used for search OR logic)
        // We handle this by running the ilike across multiple columns
      }
    }
    return result;
  }

  const builder = {
    select(fields) {
      selectFields = fields || '*';
      // Return a thenable that also has chainable methods
      return builder;
    },
    eq(column, value) {
      filters.push({ type: 'eq', column, value });
      return builder;
    },
    neq(column, value) {
      filters.push({ type: 'neq', column, value });
      return builder;
    },
    ilike(column, value) {
      filters.push({ type: 'ilike', column, value });
      return builder;
    },
    in(column, value) {
      filters.push({ type: 'in', column, value });
      return builder;
    },
    gte(column, value) {
      filters.push({ type: 'gte', column, value });
      return builder;
    },
    or(orString) {
      // Parse simplified OR: "title.ilike.%baby%,channel_name.ilike.%baby%"
      // We'll handle this by searching across fields
      const parts = orString.split(',');
      const orFilters = [];
      for (const part of parts) {
        const match = part.match(/(\w+)\.ilike\.(.+)/);
        if (match) {
          orFilters.push({ column: match[1], pattern: match[2] });
        }
      }
      if (orFilters.length > 0) {
        filters.push({ type: 'or_ilike', orFilters });
      }
      return builder;
    },
    limit(n) {
      limitVal = n;
      return builder;
    },
    single() {
      isSingle = true;
      return builder;
    },
    order() {
      return builder;
    },
    insert(data) {
      insertData = Array.isArray(data) ? data : [data];
      return builder;
    },
    update(data) {
      updateData = data;
      return builder;
    },
    upsert(data, options) {
      upsertData = data;
      return builder;
    },

    // Make it thenable so `await supabase.from('x').select()` works
    then(resolve, reject) {
      try {
        // Handle insert
        if (insertData) {
          if (tableName === 'watch_history') {
            MOCK_WATCH_HISTORY.push(...insertData);
          } else if (tableName === 'search_queries') {
            MOCK_SEARCH_QUERIES.push(...insertData);
          }
          return resolve({ data: insertData, error: null });
        }

        // Handle update
        if (updateData) {
          if (tableName === 'videos') {
            const results = applyFilters(MOCK_VIDEOS);
            for (const r of results) {
              const idx = MOCK_VIDEOS.findIndex(v => v.youtube_id === r.youtube_id);
              if (idx >= 0) Object.assign(MOCK_VIDEOS[idx], updateData);
            }
          }
          return resolve({ data: null, error: null });
        }

        // Handle upsert
        if (upsertData) {
          if (tableName === 'settings') {
            const d = Array.isArray(upsertData) ? upsertData : [upsertData];
            for (const item of d) {
              MOCK_SETTINGS[item.key] = item.value;
            }
          }
          return resolve({ data: null, error: null });
        }

        // Handle select
        let data = getTable();

        // Apply or_ilike filters specially
        const regularFilters = [];
        let orIlikeFilter = null;
        for (const f of filters) {
          if (f.type === 'or_ilike') {
            orIlikeFilter = f;
          } else {
            regularFilters.push(f);
          }
        }

        // Temporarily set filters to regular only
        const origFilters = filters;
        filters = regularFilters;
        data = applyFilters(data);
        filters = origFilters;

        // Apply or_ilike
        if (orIlikeFilter) {
          data = data.filter(row => {
            return orIlikeFilter.orFilters.some(({ column, pattern }) => {
              const re = new RegExp(pattern.replace(/%/g, '.*'), 'i');
              return re.test(row[column]);
            });
          });
        }

        if (limitVal) data = data.slice(0, limitVal);

        if (isSingle) {
          if (data.length === 0) {
            return resolve({ data: null, error: { code: 'PGRST116', message: 'Not found' } });
          }
          return resolve({ data: data[0], error: null });
        }

        return resolve({ data, error: null });
      } catch (err) {
        if (reject) return reject(err);
        return resolve({ data: null, error: { message: err.message } });
      }
    },
  };

  return builder;
}

// The mock supabase client
const mockSupabase = {
  from(tableName) {
    return createQueryBuilder(tableName);
  },
};

module.exports = mockSupabase;
