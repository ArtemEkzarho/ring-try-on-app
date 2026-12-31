# Keep the settings in the link

Everything a visitor can set is kept in the address of the page and nowhere else: no accounts, no cookies, no local storage. A reload or a link sent to a friend opens the same look, and nothing about the visitor is stored.

## Consequences

- Every new setting needs a parameter. Defaults are left out to keep links short, so changing a default changes the look of links that are already shared.
- People keep links and send them on. Old forms, like one `metal` for all pieces, are still read, and broken parts are replaced by defaults instead of failing.
- The address is updated only after a pause of 300 ms, as Safari throws an error when it changes too often.
