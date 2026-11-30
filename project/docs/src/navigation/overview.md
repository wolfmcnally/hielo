# Navigation and Detail Views

Views for finding your place and reading a resource's details: [BreadcrumbGroup](breadcrumb_group.md), [SplitPanel](split_panel.md), [Drawer](drawer.md), [Tabs](tabs.md), [ExpandableSection](expandable_section.md) and [KeyValuePairs](key_value_pairs.md).

Live example: the playground page `#/details` (start the playground with `./bin/pnpm run dev`).

## How they share the page

None of these views imports another, and none needs an application shell. Each one measures the region it sits in. Breadcrumbs collapse to fit their own width. A split panel divides its own region between the main content and the panel, and it alone resizes that division. A drawer overlays the page's inline end and reserves no width (on a narrow screen it joins the page's flow instead). Dialog remains Hielo's only modal surface: a drawer and a split panel never make the page inert and never trap focus.
