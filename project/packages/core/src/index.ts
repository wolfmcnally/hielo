export { InvalidCollectionError, projectCollection } from './collection/project.js';
export type { ProjectedRow, Projection, ProjectionInput } from './collection/project.js';
export { planExpansion } from './collection/expand.js';
export type { ExpansionNode, ExpansionPlan, ExpansionPlanOptions } from './collection/expand.js';
export { hierarchyPositions } from './collection/positions.js';
export type { HierarchyPosition, PositionedItem, PositionOptions } from './collection/positions.js';
export { evaluateFilter, filterEquals } from './filter/evaluate.js';
export type { FilterAccess } from './filter/evaluate.js';
export { replaceFilterExpressionAt } from './filter/expression.js';
export type {
  FilterExpression,
  FilterExpressionAddress,
  FilterExpressionEdit,
  FilterExpressionPath,
} from './filter/expression.js';
export { matchesTokens, normalizeText, searchTokens } from './filter/text.js';
export { validateHierarchy } from './model/hierarchy.js';
export type { HierarchyViolation } from './model/hierarchy.js';
export { createMoveIndex, validateMove, validatePlacement } from './model/move.js';
export type { MoveIndex, MoveRefusal, Placement } from './model/move.js';
export type { CollectionQuery, PageKind, PageRequest, SortRule } from './model/query.js';
export type { ResourceId, ResourceRecord } from './model/resource.js';
export type {
  AbortSignalLike,
  CollectionPage,
  GroupActionExecution,
  GroupActionRevalidation,
  GroupActionRevalidationRequest,
  GroupedResourceSource,
  GroupSelectionPreview,
  GroupSelectionPreviewRequest,
  ResourceGroup,
  ResourceGroupChildrenPage,
  ResourceGroupChildrenRequest,
  ResourceGroupChildrenResult,
  ResourceGroupItem,
  ResourceGroupKey,
  ResourceGroupPage,
  ResourceSource,
  SourceCapabilities,
} from './model/source.js';
export {
  currentCursor,
  FIRST_CURSOR_PAGE,
  nextCursorPage,
  previousCursorPage,
} from './page/cursor.js';
export type { CursorPages } from './page/cursor.js';
export { parsePreferences } from './preferences/schema.js';
export type {
  CollectionPreferences,
  ColumnPreference,
  PreferencesResult,
} from './preferences/schema.js';
export {
  classifyPageGroups,
  summarizeClassifiedPageGroup,
  toggleClassifiedPageGroup,
} from './selection/classified-page.js';
export type { ClassifiedPageSelection } from './selection/classified-page.js';
export { previewGroupSelection } from './selection/group-preview.js';
export { revalidateGroupAction } from './selection/group-revalidation.js';
export { executeGroupAction } from './selection/group-execution.js';
export type { GroupActionExecutionResult } from './selection/group-execution.js';
export type {
  GroupActionRevalidationInput,
  GroupActionRevalidationResult,
} from './selection/group-revalidation.js';
export {
  DEFAULT_SELECTION_POLICY,
  deselect,
  deselectIds,
  EMPTY_SELECTION,
  retainOnQueryChange,
  select,
  selectAll,
  selectIds,
  selectRange,
} from './selection/selection.js';
export type {
  SelectAllScope,
  SelectionContext,
  SelectionPolicy,
  SelectionState,
} from './selection/selection.js';
export {
  checkQuery,
  createRequestCoordinator,
  queriesEqual,
  scopesEqual,
  UnsupportedQueryError,
} from './remote/coordinator.js';
export type {
  AbortHandle,
  CoordinatorState,
  LoadStatus,
  RequestCoordinator,
  RequestCoordinatorOptions,
  TargetState,
} from './remote/coordinator.js';
export { cloneQuery } from './remote/clone.js';
export { projectLoaded } from './remote/loaded.js';
export { createGroupedRequestCoordinator } from './remote/grouped-coordinator.js';
export type {
  GroupedChildState,
  GroupedCoordinatorState,
  GroupedRequestCoordinator,
  GroupedRequestCoordinatorOptions,
} from './remote/grouped-coordinator.js';
export { projectLoadedGroups } from './remote/grouped.js';
export type {
  GroupedProjectionInput,
  LoadedGroupChildren,
  LoadedGroupPage,
  ProjectedGroupRow,
} from './remote/grouped.js';
export { compareValues, createComparator } from './sort/compare.js';
export type { SortColumn } from './sort/compare.js';
export { nextRovingIndex } from './keyboard/roving.js';
export type { RovingKeyOptions } from './keyboard/roving.js';
export { createTypeahead } from './keyboard/typeahead.js';
export type { Typeahead, TypeaheadOptions } from './keyboard/typeahead.js';
export { nextGridCell } from './keyboard/grid.js';
export type { GridCell, GridKeyOptions } from './keyboard/grid.js';
export { nextTreeItem } from './keyboard/tree.js';
export type { TreeKeyItem, TreeKeyOptions, TreeKeyResult } from './keyboard/tree.js';
export { pageWindow } from './page/window.js';
export type { PageControl } from './page/window.js';
export { toggleSort } from './sort/toggle.js';
export type { ToggleSortOptions } from './sort/toggle.js';
export {
  changeComparisonJoin,
  chipsToFilter,
  chipValue,
  createComparisonGroup,
  filterToChips,
  moveGroupedOperand,
  projectGroupedComparisons,
  removeComparisonGroup,
  removeGroupedComparison,
  replaceGroupedComparison,
  ungroupComparisonGroup,
} from './filter/chips.js';
export type {
  ChipValueKind,
  ComparisonGroupCreation,
  ComparisonGroupRemoval,
  ComparisonSubgroup,
  FilterChip,
  FilterJoin,
  FilterTokens,
  GroupedComparison,
  GroupedComparisonEdit,
  GroupedComparisonPath,
  GroupedComparisonProjection,
  GroupedComparisonRemoval,
} from './filter/chips.js';
