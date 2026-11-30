# Data States and Remote Data

## States

- **Loading**: until its first response, a remote table shows placeholder rows, one per row of the page (at most five; five without pages), including in server-rendered markup. They are hidden from assistive technology, which hears the table's name, "Loading" and that it is busy; they pulse unless the reader prefers reduced motion. Later loads keep the shown rows, mark the table busy, and dim rows from the previous query until the new ones arrive.
- **Error**: a failed first load shows an error view with the error's message and Retry (or the `error` snippet); a failed later load keeps the rows and shows a short error with Retry. Failures are announced assertively. A source that refuses a query part with `UnsupportedQueryError` is reported in the catalogue's words (see [Localization](../foundations/localization.md)), in the error view and in the short error over kept rows, without Retry: reloading fails again until the query changes, which a controlled query's owner does. Any other error shows its own message.
- **No resources**: an empty, unfiltered collection shows the `empty` snippet or a default empty view.
- **No matches**: when search text or filters leave nothing, an empty view says so and offers Clear filters.
- **An empty later page** (a remote count that turned out short, or a source without counts whose next page was empty) says "No resources on this page" and offers the previous page, keeping the search and filters, even while filtering.

A remote table has a Refresh button that reloads it; a user-initiated refresh, retry or page change announces "Loading". The [tree](../tree/overview.md#whole-tree-states) shows the same states.

## Remote sources

A source declares what it does authoritatively (ADR-004), and the table offers only that: the search box needs text search, chips need filtering, sortable headers need sorting, and the page kind is offset when declared, else cursor, else none. Rows are shown in the order the source returns them, counts only when the source reports them. Superseded requests are cancelled, and a stale response never replaces a newer one.

The playground's remote showcase simulates such a store: latency, failures, held requests, and a switch between numbered and cursor pages.
