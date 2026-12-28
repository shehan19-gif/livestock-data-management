import React, { useState, useEffect, useMemo, useRef, useCallback, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { globalSearch } from '../../api/searchApi';
import './GlobalSearch.css';

const MIN_CHARS   = 1;
const DEBOUNCE_MS = 300;

const RESULT_ROUTES = {
  farm: (item) => `/farms/manage?farm=${encodeURIComponent(item.farmRegNumber)}`,
  animal: (item) => `/animals/manage?animal=${encodeURIComponent(item.id)}`,
  user: (item) => `/admin/users/${item.id}`,
};

export default function GlobalSearch() {
  const navigate = useNavigate();
  const listId   = useId();
  const rootRef  = useRef(null);

  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState([]);
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmed   = query.trim();
  const canSearch = trimmed.length >= MIN_CHARS;
  const showPanel = open && canSearch;

  // Give every result a running index so the keyboard can move across groups
  const view = useMemo(() => {
    let n = 0;
    return groups.map((g) => ({
      ...g,
      items: g.items.map((item) => ({ ...item, index: n++ })),
    }));
  }, [groups]);
  const flat = useMemo(() => view.flatMap((g) => g.items), [view]);

  // Debounced search
  useEffect(() => {
    if (!canSearch) {
      setGroups([]);
      setStatus('idle');
      setActiveIndex(-1);
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');

    const timer = setTimeout(async () => {
      try {
        const body = await globalSearch(trimmed, { signal: controller.signal });
        setGroups(body.groups || []);
        setActiveIndex(-1);
        setStatus('done');
      } catch (err) {
        if (err.name === 'AbortError') return;
        setErrorMsg(err.message || 'Search failed. Please try again.');
        setStatus('error');
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, canSearch]);

  // Close when clicking/tapping outside
  useEffect(() => {
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Keep the keyboard-selected row visible
  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`${listId}-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, listId]);

  const selectItem = useCallback(
    (item) => {
      const toPath = RESULT_ROUTES[item.type];
      if (!toPath) return;
      setOpen(false);
      setQuery('');
      navigate(toPath(item));
    },
    [navigate]
  );

  const handleChange = (e) => {
    setQuery(e.target.value);
    setOpen(true);
  };

  const handleKeyDown = (e) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setOpen(true);
        setActiveIndex((i) => (flat.length ? (i + 1) % flat.length : -1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => (flat.length ? (i <= 0 ? flat.length - 1 : i - 1) : -1));
        break;
      case 'Enter':
        if (showPanel && flat[activeIndex]) {
          e.preventDefault();
          selectItem(flat[activeIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        break;
      default:
    }
  };

  return (
    <div className="dashboard__search global-search" ref={rootRef}>
      <svg
        className="dashboard__search-icon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>

      <input
        className="dashboard__search-input"
        type="search"
        role="combobox"
        autoComplete="off"
        placeholder="Search owners, animals, ear marks…"
        aria-label="Search records across the system"
        aria-autocomplete="list"
        aria-expanded={showPanel && flat.length > 0}
        aria-controls={flat.length > 0 ? listId : undefined}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
        value={query}
        onChange={handleChange}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
      />

      {showPanel && (
        <div className="global-search__panel" aria-busy={status === 'loading'}>
          {status === 'error' && (
            <p className="global-search__message global-search__message--error" role="alert">
              {errorMsg}
            </p>
          )}

          {status === 'loading' && flat.length === 0 && (
            <p className="global-search__message" role="status">Searching…</p>
          )}

          {status === 'done' && flat.length === 0 && (
            <p className="global-search__message" role="status">
              No matches for “{trimmed}”.
            </p>
          )}

          {status !== 'error' && flat.length > 0 && (
            <div id={listId} role="listbox" aria-label="Search results">
              {view.map((group) => (
                <div
                  key={group.type}
                  role="group"
                  aria-labelledby={`${listId}-grp-${group.type}`}
                  className="global-search__group"
                >
                  <div id={`${listId}-grp-${group.type}`} className="global-search__group-label">
                    {group.label}
                  </div>

                  {group.items.map((item) => (
                    <div
                      key={`${item.type}-${item.id}`}
                      id={`${listId}-opt-${item.index}`}
                      role="option"
                      aria-selected={item.index === activeIndex}
                      className="global-search__option"
                      onClick={() => selectItem(item)}
                    >
                      <span className="global-search__title">{item.title}</span>
                      <span className="global-search__subtitle">{item.subtitle}</span>
                    </div>
                  ))}

                  {group.total > group.items.length && (
                    <div className="global-search__more">
                      Showing {group.items.length} of {group.total} - refine your search to narrow down
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}