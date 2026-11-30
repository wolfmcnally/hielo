# State views

What a view shows instead of its content while loading, when empty and after a failure. The three share one chapter because they share one layout; each has its own section.

Live example: the playground page `#/primitives/status` (start the playground with `./bin/pnpm run dev`).

```ts
import { EmptyState, ErrorState, LoadingState } from '@wolfmcnally/hielo';
```

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Grid>
  <LoadingState text={copy('loadingStations', 'Loading stations')} />
  <EmptyState
    icon="info"
    labelledByHeading
    heading={copy('noStations', 'No stations')}
    description={copy('addToRecord', 'Add a station to collect weather readings.')}
  >
    {copy('seeReadings', 'See sample readings in the')}
    <Link href="#/files">{copy('fileExamples', 'file examples')}</Link>.
    {#snippet action()}
      <Button
        onclick={() =>
          announcer.announce(
            copy('creationUnavailable', 'Station creation is not part of this example'),
          )}
      >
        {copy('addStation', 'Add station')}
      </Button>
    {/snippet}
  </EmptyState>
  <ErrorState
    message={copy('noResponse', 'The service did not respond.')}
    onRetry={() => {
      retries += 1;
      announcer.announce(
        copy('failedRetry', 'Retry {number} failed').replace('{number}', String(retries)),
      );
    }}
  />
</Grid>
```

The complete example is `project/apps/playground/src/primitives/StatusExample.svelte`.

## LoadingState

See [LoadingState](loading_state.md).

## EmptyState

See [EmptyState](empty_state.md).

## ErrorState

See [ErrorState](error_state.md).

## Accessibility

- None of the three uses a live role: a view that switches to one of them announces the change itself, through an [announcer](live_region.md), so it is announced once and in words that fit the context.
- The retry button is an ordinary [Button](button.md).
