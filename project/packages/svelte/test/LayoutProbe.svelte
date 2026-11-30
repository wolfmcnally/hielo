<script lang="ts">
  import { Box, Grid, SpaceBetween, type BoxElement, type BoxProps } from '../src/lib/index';

  let {
    probe,
    element = 'div',
    fontWeight,
    float,
  }: {
    probe: 'div' | 'ul' | 'dl' | 'box' | 'forward' | 'flush' | 'twelve';
    element?: BoxElement;
    fontWeight?: BoxProps['fontWeight'];
    float?: BoxProps['float'];
  } = $props();
</script>

{#if probe === 'div'}
  <SpaceBetween direction="horizontal" size={2}>
    <span>a</span>
    {#if false}<span>hidden</span>{/if}
    <span>b</span><span>c</span>
  </SpaceBetween>
{:else if probe === 'ul'}
  <SpaceBetween as="ul">
    <li>a</li>
    <li>b</li>
  </SpaceBetween>
{:else if probe === 'dl'}
  <SpaceBetween as="dl">
    <dt>Region</dt>
    <dd>eu-north-1</dd>
  </SpaceBetween>
{:else if probe === 'box'}
  <Box
    as={element}
    {fontWeight}
    {float}
    role="note"
    padding={{ block: 2 }}
    margin={{ inlineStart: 3 }}
  >
    text
  </Box>
{:else if probe === 'flush'}
  <Grid size={6} gap="none">x</Grid>
{:else if probe === 'twelve'}
  <Grid twelveColumns size={2}>x</Grid>
{:else}
  <SpaceBetween id="s" class="mine" style="color: red" data-probe="s">x</SpaceBetween>
  <Box id="b" class="mine" style="color: red" data-probe="b">x</Box>
  <Grid id="g" class="mine" style="color: red" data-probe="g" minColumnWidth="9rem">x</Grid>
{/if}
