const PATHS = {
  close: 'M6 6l12 12M18 6L6 18',
  flip: 'M4 11a8 8 0 0 1 14-4.5L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.5L4 15M4 20v-5h5',
  ring: 'M12 21a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM9 3h6l1.500 2.500L12 8 7.500 5.500z',
  points:
    'M12 20L6 11M12 20V8M12 20l6-9M6 9.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM12 6.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM18 9.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z',
}

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
