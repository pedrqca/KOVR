import { useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

export function SearchableSelect({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = 'Buscar...',
  emptyMessage = 'Nenhum resultado encontrado.',
  className = '',
}: {
  id: string;
  label: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  className?: string;
}) {
  const generatedId = useId();
  const listId = `${generatedId}-options`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [opensUp, setOpensUp] = useState(false);
  const selected = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
    if (!normalizedQuery) return options;
    return options.filter((option) =>
      `${option.label} ${option.description ?? ''} ${option.badge ?? ''}`
        .toLocaleLowerCase('pt-BR')
        .includes(normalizedQuery),
    );
  }, [options, query]);

  function choose(option: SearchableSelectOption) {
    onChange(option.value);
    setOpen(false);
    setQuery('');
  }

  function updateMenuDirection() {
    const bounds = inputRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const maxMenuHeight = Math.min(window.innerHeight * 0.6, 320);
    const estimatedMenuHeight = filteredOptions.length
      ? filteredOptions.length * 44 + 8
      : 48;
    const menuHeight = Math.min(maxMenuHeight, estimatedMenuHeight);
    const mobileNav = document.querySelector<HTMLElement>('.mobile-nav');
    const navTop = mobileNav && getComputedStyle(mobileNav).display !== 'none'
      ? mobileNav.getBoundingClientRect().top
      : window.innerHeight;
    const availableBelow = Math.max(0, navTop - bounds.bottom);
    setOpensUp(availableBelow < menuHeight && bounds.top > availableBelow);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateMenuDirection();
      setOpen(true);
      setActiveIndex((index) => filteredOptions.length ? Math.min(index + 1, filteredOptions.length - 1) : 0);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateMenuDirection();
      setOpen(true);
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && open && filteredOptions[activeIndex]) {
      event.preventDefault();
      choose(filteredOptions[activeIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  }

  return (
    <div
      className={`search-select ${className}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setQuery('');
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className={`search-select-control ${open ? 'search-select-open' : ''}`}>
        <Search className="search-select-icon" size={14} aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && filteredOptions[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          autoComplete="off"
          value={open ? query : selected?.label ?? ''}
          placeholder={placeholder}
          onFocus={() => {
            updateMenuDirection();
            setOpen(true);
            setQuery('');
            setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
            if (value) onChange('');
          }}
          onKeyDown={handleKeyDown}
        />
        <ChevronDown className="search-select-chevron" size={14} aria-hidden="true" />
        {open && (
          <div className={`search-select-menu ${opensUp ? 'search-select-menu-up' : ''}`} id={listId} role="listbox" aria-label={`${label} opções`}>
            {filteredOptions.length ? filteredOptions.map((option, index) => (
              <button
                type="button"
                id={`${listId}-${index}`}
                className={`search-select-option ${option.value === value ? 'search-select-selected' : ''} ${index === activeIndex ? 'search-select-active' : ''}`}
                role="option"
                aria-selected={option.value === value}
                key={option.value}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option)}
              >
                <span className="search-select-option-copy">
                  <strong>{option.label}</strong>
                  {option.description && <small>{option.description}</small>}
                </span>
                {option.badge && <span className="search-select-badge">{option.badge}</span>}
              </button>
            )) : <p className="search-select-empty">{emptyMessage}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
