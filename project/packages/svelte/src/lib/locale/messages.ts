// Every string Hielo's components render, as one catalogue grouped by part. An entry with
// values is a function of one object of named values; a count arrives as `count` (for the
// plural choice) and `countText` (formatted for the locale). Applications replace entries
// through `HieloLocale`; English is the default.

/** A count, as a number and as locale-formatted text. */
export interface Count {
  readonly count: number;
  readonly countText: string;
}

/** A position among several, each formatted for the locale. */
export interface Position {
  readonly positionText: string;
  readonly totalText: string;
}

const items = (v: Count) => (v.count === 1 ? `${v.countText} item` : `${v.countText} items`);

const english = {
  states: {
    loading: 'Loading',
    error: 'Error',
    retry: 'Retry',
    loadFailed: "Couldn't load resources.",
    loadFailedAnnouncement: "Couldn't load. Retry is available.",
    refreshFailed: "Couldn't load the latest results.",
    noResources: 'No resources',
    noMatches: 'No matches',
    noMatchesDescription: 'No resources match the filters.',
    clearFilters: 'Clear filters',
    emptyPage: 'No resources on this page',
    previousPage: 'Previous page',
    unsupportedText: "This source can't search text.",
    unsupportedFilter: "This source can't filter.",
    unsupportedSort: "This source can't sort.",
    unsupportedPage: "This source can't show pages this way.",
    resultsUpdated: 'Results updated',
    matches: (v: Count) => (v.count === 1 ? `${v.countText} match` : `${v.countText} matches`),
    resources: (v: Count) =>
      v.count === 1 ? `${v.countText} resource` : `${v.countText} resources`,
    selected: (v: Count) => `${v.countText} selected`,
    selectionCleared: 'Selection cleared',
    /** Joins the parts of one announcement, such as a filter change and its result. */
    sentence: (v: { first: string; second: string }) => `${v.first}. ${v.second}`,
    /** Ends an announcement of several sentences. */
    sentenceEnd: (v: { text: string }) => `${v.text}.`,
    page: (v: { pageText: string }) => `Page ${v.pageText}`,
    loadedIn: (v: Count & { name: string }) => `${items(v)} loaded in ${v.name}`,
    loadFailedIn: (v: { name: string }) => `Couldn't load ${v.name}`,
    loadingIn: (v: { name: string }) => `Loading ${v.name}`,
    loadFailedInRetry: (v: { name: string }) => `Couldn't load ${v.name}, retry`,
    showMoreIn: (v: { name: string }) => `Show more in ${v.name}`,
    noItemsIn: (v: { name: string }) => `No items in ${v.name}`,
    showMore: 'Show more',
    somethingWentWrong: 'something went wrong',
  },
  cards: {
    /** The preferences legend over the cards' sections. */
    sections: 'Sections',
  },
  links: {
    /** An external link's description when it opens a new tab. */
    newTab: 'Opens in a new tab',
    /** An external link's description otherwise. */
    external: 'External link',
  },
  dialogs: {
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
  },
  fields: {
    error: 'Error',
    warning: 'Warning',
  },
  table: {
    search: (v: { label: string }) => `Search ${v.label}`,
    searchPlaceholder: 'Search',
    filter: (v: { label: string }) => `Filter ${v.label}`,
    pages: (v: { label: string }) => `${v.label} pages`,
    clearSelection: 'Clear selection',
    refresh: 'Refresh',
    selectionHeader: 'Selection',
    selectAllOnPage: 'Select all on this page',
    noSelectableOnPage: 'No selectable resources on this page',
    selectRow: (v: { name: string }) => `Select ${v.name}`,
    selectPageGroup: (v: { name: string }) => `Select group ${v.name} on this page`,
    expandListedGroup: (v: { name: string }) => `Expand ${v.name}`,
    collapseListedGroup: (v: { name: string }) => `Collapse ${v.name}`,
    matchingGroups: (v: Count) => `${v.countText} matching ${v.count === 1 ? 'group' : 'groups'}`,
    groupListingExpired: 'This group listing expired. Reload to start a new listing.',
    selectRemoteGroup: (v: { name: string }) => `Select all in ${v.name}`,
    clearGroupSelection: 'Clear group selection',
    previewGroupTargets: 'Preview group targets',
    groupTargetPreview: 'Group target preview',
    groupActionConfirmTitle: (v: { action: string }) => `Confirm ${v.action}`,
    groupActionConfirmTargets: (v: Count & { name: string }) =>
      `Confirm this action in ${v.name} on ${v.countText} ${v.count === 1 ? 'target' : 'targets'}.`,
    groupActionPending: 'Group action in progress.',
    groupActionApplied: 'Group action applied.',
    groupActionUnknown:
      'The group action outcome is unknown. Verify the result before trying again.',
    groupActionNotDispatched: 'The group action was not sent.',
    groupActionChanged: 'The group targets changed. Preview the group again.',
    groupActionExpired: 'The confirmed group snapshot expired.',
    groupActionForbidden: 'The provider refused this group action.',
    groupActionUnavailable: 'The provider could not apply this group action.',
    excludeGroupMember: (v: { row: string; group: string }) => `Exclude ${v.row} from ${v.group}`,
    partialGroupPreview: 'Partial preview',
    unknownGroupCount: 'Target count unknown',
    groupTargetCount: (v: Count) => `${v.countText} ${v.count === 1 ? 'target' : 'targets'}`,
    groupPreviewPending: 'Loading group preview',
    groupPreviewUnavailable: 'Group preview unavailable',
    groupPreviewExpired: 'Group selection expired. Clear it and select the group again.',
    groupPreviewError: 'Group preview failed',
    groupRetiredByFilter: 'Group selection cleared because the filter changed.',
    cell: (v: { column: string; name: string }) => `${v.column} of ${v.name}`,
    resize: (v: { column: string }) => `Resize ${v.column}`,
    width: (v: { widthText: string }) => `${v.widthText} pixels`,
  },
  sorting: {
    addOrReverse: 'Add or reverse a sort key',
    notSorted: 'Not sorted',
    ascending: 'ascending',
    descending: 'descending',
    rule: (v: { column: string; direction: string }) => `${v.column}, ${v.direction}`,
    then: ', then ',
    sortedBy: (v: { rules: string }) => `Sorted by ${v.rules}`,
    priority: (v: { positionText: string; direction: string }) =>
      `Sort ${v.positionText}, ${v.direction}`,
  },
  pagination: {
    label: 'Pages',
    previous: 'Previous',
    next: 'Next',
    page: (v: { pageText: string }) => `Page ${v.pageText}`,
    pageAtLeast: (v: { pageText: string; countText: string }) =>
      `Page ${v.pageText} of at least ${v.countText}`,
    morePages: 'More pages may be available',
  },
  actions: {
    actions: 'Actions',
    actionsFor: (v: { name: string }) => `Actions for ${v.name}`,
    inProgress: 'An action is in progress',
    selectFirst: 'Select resources first',
    noneApplies: 'No action applies to the selection',
    selectionChanged: 'The selection changed; open the menu again',
    unavailable: 'Not available',
    chooseItem: 'Choose an item',
    failed: 'The action failed',
    completed: (v: { label: string }) => `${v.label} completed`,
    pending: (v: { label: string }) => `${v.label} in progress`,
    failedWith: (v: { label: string; message: string }) => `${v.label} failed: ${v.message}`,
  },
  filtering: {
    search: 'Search',
    filters: 'Filters',
    customFilter: 'Custom filter',
    clearFilters: 'Clear filters',
    and: 'and',
    or: 'or',
    joinBefore: (v: { filter: string }) => `Join before ${v.filter}`,
    editFilter: 'Edit filter',
    removeFilter: (v: { filter: string }) => `Remove filter ${v.filter}`,
    cannotEdit: "This filter can't be edited here",
    keepLastComparison: 'Keep at least one filter in this group',
    createFilterGroup: 'Create filter group',
    filterGroupCreated: 'Filter group created',
    firstGroupComparison: 'Start comparison',
    lastGroupComparison: 'End comparison',
    groupJoin: 'Group join',
    groupComparisonOption: (v: { numberText: string; filter: string }) =>
      `${v.numberText}. ${v.filter}`,
    editGroupOrder: 'Edit group order and joins',
    rootJoin: 'Root join',
    filterGroupJoin: (v: { numberText: string }) => `Join for filter group ${v.numberText}`,
    filterSubgroupJoined: (v: { numberText: string; join: string }) =>
      `Filter group ${v.numberText} combined with ${v.join}`,
    earlier: 'Earlier',
    later: 'Later',
    moveFilterEarlier: (v: { filter: string }) => `Move ${v.filter} earlier`,
    moveFilterLater: (v: { filter: string }) => `Move ${v.filter} later`,
    filterMoved: (v: { filter: string }) => `Moved ${v.filter}`,
    keepLastGroup: 'Keep at least one item in the grouped filter',
    removeFilterGroup: (v: { numberText: string }) => `Remove filter group ${v.numberText}`,
    filterGroupRemoved: (v: { numberText: string }) => `Filter group ${v.numberText} removed`,
    ungroup: 'Ungroup',
    ungroupFilterGroup: (v: { numberText: string }) => `Ungroup filter group ${v.numberText}`,
    filterGroupUngrouped: (v: { numberText: string }) => `Filter group ${v.numberText} ungrouped`,
    filterAdded: (v: { filter: string }) => `Filter added: ${v.filter}`,
    filterGroup: (v: { numberText: string; join: string }) =>
      `Filter group ${v.numberText} (${v.join})`,
    filterChanged: (v: { filter: string }) => `Filter changed: ${v.filter}`,
    filterRemoved: (v: { filter: string }) => `Filter removed: ${v.filter}`,
    customFilterRemoved: 'Custom filter removed',
    filtersCleared: 'Filters cleared',
    joinedWith: (v: { join: string }) => `Filters combined with ${v.join}`,
  },
  propertyFilter: {
    label: 'Filter by property',
    properties: 'Properties',
    operators: 'Operators',
    values: 'Values',
    use: (v: { value: string }) => `Use “${v.value}”`,
    operatorOption: (v: { property: string; symbol: string; words: string }) =>
      `${v.property} ${v.symbol} (${v.words})`,
    valueCount: (v: Count) => (v.count === 1 ? `${v.countText} value` : `${v.countText} values`),
    loadingValues: 'Loading values',
    loadingMoreValues: 'Loading more values',
    loadMoreValues: 'Load more values',
    loadMoreFailed: "Couldn't load more values",
    noMatchingValues: 'No matching values',
    noPropertyMatches: 'No property matches',
    loadFailed: "Couldn't load values",
    retryLoading: 'Retry loading values',
    clearGroupsToAdd: 'Clear grouped filters to add filters',
    removeCustomToAdd: 'Remove the custom filter to add filters',
    property: 'Property',
    operator: 'Operator',
    value: 'Value',
    apply: 'Apply',
    noOperatorOrValue: 'This property offers no operator or value',
    describe: (v: { property: string; operator: string; value: string }) =>
      `${v.property} ${v.operator} ${v.value}`,
    '=': 'is',
    '!=': 'is not',
    '<': 'less than',
    '<=': 'at most',
    '>': 'more than',
    '>=': 'at least',
    contains: 'contains',
    enterNumber: 'Enter a number',
    chooseOption: 'Choose one of the options',
    enterValue: 'Enter a value',
    chooseProperty: 'Choose a property',
    chooseOperator: 'Choose an operator',
    unoffered: (v: { property: string; operator: string }) =>
      `${v.property} has no “${v.operator}”`,
  },
  preferences: {
    preferences: 'Preferences',
    pageSize: 'Page size',
    density: 'Density',
    comfortable: 'Comfortable',
    compact: 'Compact',
    wrapLines: 'Wrap lines',
    stripedRows: 'Striped rows',
    stickyColumns: 'Sticky columns',
    stickyFirst: 'Freeze from start',
    stickyLast: 'Freeze from end',
    stickyNone: 'None',
    stickyThrough: (v: { column: string; countText: string }) =>
      `${v.countText} · through ${v.column}`,
    columns: 'Columns',
    reorder: (v: { column: string }) => `Reorder ${v.column}`,
    alwaysShown: 'Always shown',
    moveUp: (v: { column: string }) => `Move ${v.column} up`,
    moveDown: (v: { column: string }) => `Move ${v.column} down`,
    alreadyFirst: 'Already first',
    alreadyLast: 'Already last',
    staysWithGroup: 'Stays with its group',
    alreadyHere: 'Already here',
    unavailable: 'Not available',
    moveBefore: (v: { column: string }) => `Move before ${v.column}`,
    moveAfter: (v: { column: string }) => `Move after ${v.column}`,
    moveBeforeGroup: (v: { column: string }) => `Move before the group of ${v.column}`,
    moveAfterGroup: (v: { column: string }) => `Move after the group of ${v.column}`,
    movedTo: (v: Position & { column: string }) =>
      `${v.column} moved to position ${v.positionText} of ${v.totalText}`,
    cantMove: (v: { column: string; reason: string }) => `Can't move ${v.column}: ${v.reason}`,
    pickedUp: (v: Position & { column: string }) =>
      `Picked up ${v.column}, position ${v.positionText} of ${v.totalText}`,
    dropped: (v: Position & { column: string }) =>
      `Dropped ${v.column} at position ${v.positionText} of ${v.totalText}`,
    droppedAt: (v: { column: string; positionText: string }) =>
      `Dropped ${v.column} at position ${v.positionText}`,
    cancelled: (v: { column: string; positionText: string }) =>
      `Cancelled; ${v.column} is back at position ${v.positionText}`,
    refusedAt: (v: Position & { column: string; reason: string }) =>
      `${v.column}: ${v.reason}, position ${v.positionText} of ${v.totalText}`,
    position: (v: Position) => `Position ${v.positionText} of ${v.totalText}`,
    cannotSave: 'These preferences cannot be saved.',
    reorderHelp:
      'Space or Enter picks the column up or drops it; the arrow keys move it; Escape puts it back.',
    refused: (v: { column: string; reason: string }) => `${v.column}: ${v.reason}`,
    cantDrop: (v: { action: string; reason: string }) => `${v.action} is unavailable: ${v.reason}`,
  },
  editing: {
    edit: (v: { label: string }) => `Edit ${v.label}`,
    save: 'Save',
    saveLabel: (v: { label: string }) => `Save ${v.label}`,
    cancel: 'Cancel',
    cancelLabel: (v: { label: string }) => `Cancel editing ${v.label}`,
    saved: (v: { label: string }) => `Saved ${v.label}`,
    failed: 'Saving failed',
    failedWith: (v: { label: string; message: string }) => `Saving ${v.label} failed: ${v.message}`,
    loading: 'Loading',
  },
  tree: {
    rename: 'Rename',
    renameItem: (v: { name: string }) => `Rename ${v.name}`,
    enterName: 'Enter a name',
    renamed: (v: { name: string }) => `Renamed to ${v.name}`,
    renameFailed: "Couldn't rename",
    newItem: 'New item',
    newItemIn: (v: { name: string }) => `New item in ${v.name}`,
    created: (v: { name: string }) => `Created ${v.name}`,
    createFailed: "Couldn't create",
    expandAllWhileSearching: "Can't expand all while searching",
    expandLimit: (v: Count) => `Expanded ${items(v)}; limit reached`,
  },
  rearranging: {
    topLevel: 'the top level',
    topLevelOption: 'Top level',
    items,
    among: (v: { name: string; reason: string }) => `${v.name}: ${v.reason}`,
    unavailable: 'Not available',
    oneAtATime: 'One item at a time',
    notAllLoaded: 'Not every selected item is loaded',
    notWhileQueried: 'Not while sorted, filtered or searched',
    notAllShown: 'Not all of its siblings are shown',
    notDestination: 'Not a destination',
    beingMoved: 'Being moved',
    insideMoved: 'Inside a resource being moved',
    alreadyHere: 'Already here',
    unverifiable: "Its location can't be verified",
    notAmongSiblings: 'Not among its siblings',
    alreadyFirst: 'Already first',
    alreadyLast: 'Already last',
    chooseItem: 'Choose an item',
    move: 'Move…',
    moveUp: 'Move up',
    moveDown: 'Move down',
    moveInto: (v: { target: string }) => `Move into ${v.target}`,
    moveBefore: (v: { target: string }) => `Move before ${v.target}`,
    moveAfter: (v: { target: string }) => `Move after ${v.target}`,
    cantMove: (v: { what: string; reason: string }) => `Can't move ${v.what}: ${v.reason}`,
    cantMoveInto: (v: { what: string; target: string; reason: string }) =>
      `Can't move ${v.what} into ${v.target}: ${v.reason}`,
    cantDropInto: (v: { target: string; reason: string }) =>
      `Can't move into ${v.target}: ${v.reason}`,
    cantDropBefore: (v: { target: string; reason: string }) =>
      `Can't move before ${v.target}: ${v.reason}`,
    cantDropAfter: (v: { target: string; reason: string }) =>
      `Can't move after ${v.target}: ${v.reason}`,
    movingInto: (v: { what: string; target: string }) => `Moving ${v.what} into ${v.target}…`,
    movedInto: (v: { what: string; target: string }) => `Moved ${v.what} into ${v.target}`,
    movingTo: (v: Position & { what: string }) =>
      `Moving ${v.what} to position ${v.positionText} of ${v.totalText}…`,
    movedTo: (v: Position & { what: string }) =>
      `Moved ${v.what} to position ${v.positionText} of ${v.totalText}`,
    moveFailed: (v: { what: string; message: string }) => `Couldn't move ${v.what}: ${v.message}`,
    pickedUp: (v: { what: string }) => `Picked up ${v.what}`,
    cancelled: (v: { what: string }) => `Cancelled moving ${v.what}`,
    dialogTitle: 'Move',
    destinations: 'Destinations',
    chooseDestination: 'Choose a destination',
    noLongerDestination: 'No longer a destination',
    moveButton: 'Move',
  },
  files: {
    chooseFile: 'Choose file',
    chooseFiles: 'Choose files',
    dropFiles: 'Drop files here',
    /** Beside a file input inside its dropzone. */
    orDropFiles: 'or drop files here',
    /** The accessible name of a list of files. */
    list: 'Files',
    wrongType: (v: { accept: string }) => `Not an accepted type (${v.accept})`,
    /** Over the size limit, and by how much, which a rounded size alone may hide. */
    tooLarge: (v: { sizeText: string; overText: string }) =>
      `Larger than ${v.sizeText} by ${v.overText}`,
    tooMany: (v: Count) =>
      v.count === 1 ? `More than ${v.countText} file` : `More than ${v.countText} files`,
    /** Why the form will not submit while a listed file breaks a limit. */
    overLimits: 'Remove the files that are over the limits',
  },
  feedback: {
    notifications: 'Notifications',
    dismiss: 'Dismiss',
    details: 'Details',
    success: 'Success',
    error: 'Error',
    warning: 'Warning',
    info: 'Info',
    inProgress: 'In progress',
    /** A notification's announcement: its severity, then its text. */
    announcement: (v: { severity: string; text: string }) => `${v.severity}: ${v.text}`,
    copy: 'Copy',
    copied: 'Copied',
    copyField: 'Text to copy',
    copyFailed: "Couldn't copy. Select and copy the text in the Text to copy field.",
    failedPart: "This part of the page couldn't be shown.",
  },
  dates: {
    /** The typed format of a date, shown as the input's placeholder. */
    dateFormat: 'YYYY-MM-DD',
    /** The typed format of a month, shown as a month input's placeholder. */
    monthFormat: 'YYYY-MM',
    timeFormat: 'HH:MM',
    chooseDate: 'Choose date',
    chooseRange: 'Choose range',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    previousYear: 'Previous year',
    nextYear: 'Next year',
    unavailableDate: 'Date unavailable',
    rangeKind: 'Range kind',
    absolute: 'Absolute range',
    relative: 'Relative range',
    startDate: 'Start date',
    startTime: 'Start time',
    endDate: 'End date',
    endTime: 'End time',
    timeZone: (v: { timeZone: string }) => `Time zone: ${v.timeZone}`,
    apply: 'Apply',
    invalidDate: 'Enter a real date as YYYY-MM-DD',
    invalidTime: 'Enter a time as HH:MM, from 00:00 to 23:59',
    endBeforeStart: 'The range must end after it starts',
    chooseRelative: 'Choose a relative range',
    noRange: 'No range chosen',
    /** A relative range: the last `count` units of time. */
    last: (v: Count & { unit: 'minute' | 'hour' | 'day' | 'week' | 'month' }) =>
      `Last ${v.count === 1 ? '' : `${v.countText} `}${v.unit}${v.count === 1 ? '' : 's'}`,
    /** A range with the time zone it is in. */
    inZone: (v: { range: string; timeZone: string }) => `${v.range} (${v.timeZone})`,
  },
  navigation: {
    breadcrumbs: 'Breadcrumbs',
    showPath: 'Show path',
    openPanel: 'Open panel',
    panelSize: (v: { sizeText: string }) => `${v.sizeText} pixels`,
    /** A key-value pair's copy button. */
    copyValue: (v: { label: string }) => `Copy ${v.label}`,
  },
  choice: {
    loadMore: 'Load more',
    loadingMore: 'Loading more options',
    /** A select's trigger with nothing chosen. */
    choose: 'Choose an option',
    /** The filter input in an open select. */
    filter: 'Filter options',
    noMatches: 'No matches',
    loadFailed: "Couldn't load options.",
    removeToken: (v: { label: string }) => `Remove ${v.label}`,
    showMore: (v: Count) => `Show ${v.countText} more`,
    showFewer: 'Show fewer',
    /** A multiselect's trigger: how many options are chosen. */
    chosen: (v: Count) => (v.count === 0 ? 'Choose options' : `${v.countText} chosen`),
    /** The name of a multiselect's list of chosen tokens. */
    chosenList: 'Chosen options',
    selectAll: 'Select all options',
    selectAllMatches: 'Select all matching options',
    clearSelection: 'Clear selection',
  },
};

type Catalogue = typeof english;

/** Every string Hielo renders, grouped by part. */
export type HieloMessages = {
  readonly [G in keyof Catalogue]: { readonly [K in keyof Catalogue[G]]: Catalogue[G][K] };
};

/** A partial catalogue: any group, and any entries within it. */
export type HieloMessagesInput = {
  readonly [G in keyof HieloMessages]?: Partial<HieloMessages[G]>;
};

export const englishMessages: HieloMessages = english;

/** `input`'s entries over `base`, group by group. */
export function mergeMessages(
  base: HieloMessages,
  input: HieloMessagesInput | undefined,
): HieloMessages {
  if (input === undefined) {
    return base;
  }
  const merged: Record<string, unknown> = { ...base };
  for (const group of Object.keys(input) as (keyof HieloMessages)[]) {
    merged[group] = { ...base[group], ...input[group] };
  }
  return merged as HieloMessages;
}

const OPEN = '\u{E000}';
const CLOSE = '\u{E001}';
const SENTINEL = /(\u{E000}\d+\u{E001})/u;

// One function entry, marking its own literal text and leaving the values it interpolates as
// they were given. Display strings pass through a private sentinel. Numbers and the relative
// unit used to select wording are semantic inputs and pass through unchanged.
function pseudoFunction(entry: (values: Record<string, unknown>) => string, selector?: string) {
  return (values: Record<string, unknown>) => {
    const given: string[] = [];
    const substituted: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(values)) {
      if (typeof value === 'string' && key !== selector) {
        substituted[key] = `${OPEN}${given.length}${CLOSE}`;
        given.push(value);
      } else {
        substituted[key] = value;
      }
    }
    return entry(substituted)
      .split(SENTINEL)
      .map((part) => {
        const index = /^\u{E000}(\d+)\u{E001}$/u.exec(part);
        return index !== null ? given[Number(index[1])]! : part === '' ? '' : `⟦${part}⟧`;
      })
      .join('');
  };
}

/**
 * A catalogue that marks every piece of Hielo's own text with `⟦…⟧` and leaves the values a
 * message interpolates unmarked, for checking that an application's screens take all of their
 * text from the catalogue.
 */
export function pseudoMessages(base: HieloMessages = englishMessages): HieloMessages {
  const result: Record<string, Record<string, unknown>> = {};
  for (const [group, entries] of Object.entries(base)) {
    result[group] = Object.fromEntries(
      Object.entries(entries as Record<string, unknown>).map(([key, entry]) => [
        key,
        typeof entry === 'function'
          ? pseudoFunction(
              entry as (values: Record<string, unknown>) => string,
              group === 'dates' && key === 'last' ? 'unit' : undefined,
            )
          : `⟦${String(entry)}⟧`,
      ]),
    );
  }
  return result as unknown as HieloMessages;
}
