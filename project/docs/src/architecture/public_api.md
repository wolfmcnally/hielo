# Public API

Every export of every public entry point of the two packages, generated from the declarations packed in the release tarballs by `./bin/pnpm run release:docs`. The release check refuses tarballs whose declarations differ from this page, so any change to the public surface shows here as a diff. Before the first public release this records the surface; it promises nothing ([Versioning](versioning.md)).

Each entry lists its exports by name with their kind and declaration, then the types those declarations use that the package does not export.

## `@wolfmcnally/hielo`

```ts
// ActionEvent: interface (type-only export)
export interface ActionEvent<T> {
    readonly action: string;
    readonly scope: 'row' | 'selection';
    readonly ids: readonly ResourceId[];
    readonly records: readonly ResourceRecord<T>[];
    readonly complete: boolean;
    readonly query: CollectionQuery;
    readonly kind: 'local' | 'remote';
}

// ActionHandler: type (type-only export)
export type ActionHandler<T> = (event: ActionEvent<T>) => Promise<void | 'cancelled'> | void | 'cancelled';

// Alert: component
declare const Alert: import("svelte").Component<$$ComponentProps, {}, "">;

// Alert: type
type Alert = ReturnType<typeof Alert>;

// AlertProps: type
export type AlertProps = ComponentProps<typeof Alert_>;

// AnnounceOptions: interface (type-only export)
export interface AnnounceOptions {
    assertive?: boolean;
    when?: (() => boolean) | undefined;
}

// Announcer: interface (type-only export)
export interface Announcer {
    readonly polite: string;
    readonly assertive: string;
    announce(message: string, options?: AnnounceOptions): void;
    dispose(): void;
}

// AnnouncerOptions: interface (type-only export)
export interface AnnouncerOptions {
    delayMs?: number;
}

// Autosuggest: component
declare const Autosuggest: import("svelte").Component<$$ComponentProps, {}, "value">;

// Autosuggest: type
type Autosuggest = ReturnType<typeof Autosuggest>;

// AutosuggestProps: type
export type AutosuggestProps = ComponentProps<typeof Autosuggest_>;

// Avatar: component
declare const Avatar: import("svelte").Component<AvatarProps, {}, "">;

// Avatar: type
type Avatar = ReturnType<typeof Avatar>;

// AvatarProps: type (type-only export)
export type AvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, Owned | keyof ImageOptions> & ImageOptions & {
    src?: string | undefined;
    initials?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
};

// Badge: component
declare const Badge: import("svelte").Component<$$ComponentProps, {}, "element">;

// Badge: type
type Badge = ReturnType<typeof Badge>;

// BadgeProps: type
export type BadgeProps = ComponentProps<typeof Badge_>;

// Box: component
declare const Box: import("svelte").Component<BoxProps, {}, "">;

// Box: type
type Box = ReturnType<typeof Box>;

// BoxElement: type (type-only export)
export type BoxElement = (typeof ELEMENTS)[number];

// BoxProps: type (type-only export)
export type BoxProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'color'> & BoxOptions & {
    as?: BoxElement | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
};

// BreadcrumbGroup: component
declare const BreadcrumbGroup: import("svelte").Component<$$ComponentProps, {}, "">;

// BreadcrumbGroup: type
type BreadcrumbGroup = ReturnType<typeof BreadcrumbGroup>;

// BreadcrumbGroupProps: type
export type BreadcrumbGroupProps = ComponentProps<typeof BreadcrumbGroup_>;

// BreadcrumbItem: interface (type-only export)
export interface BreadcrumbItem {
    text: string;
    href: string;
}

// Button: component
declare const Button: import("svelte").Component<ButtonProps, {}, "element">;

// Button: type
type Button = ReturnType<typeof Button>;

// ButtonGroup: component
declare const ButtonGroup: import("svelte").Component<$$ComponentProps, {}, "">;

// ButtonGroup: type
type ButtonGroup = ReturnType<typeof ButtonGroup>;

// ButtonGroupItem: type (type-only export)
export type ButtonGroupItem = ButtonGroupAction | {
    id: string;
    label: string;
    items: readonly ButtonGroupAction[];
};

// ButtonGroupProps: type
export type ButtonGroupProps = ComponentProps<typeof ButtonGroup_>;

// ButtonProps: type (type-only export)
export type ButtonProps = Common & ({
    variant?: 'normal' | 'primary';
    children: Snippet;
    ariaLabel?: string | undefined;
} | {
    variant: 'icon';
    icon: Snippet;
    ariaLabel: string;
    children?: undefined;
});

// CapturedFocus: interface (type-only export)
export interface CapturedFocus {
    restore(fallback?: HTMLElement | null): boolean;
}

// Cards: component
declare const Cards: $$IsomorphicComponent;

// Cards: type
type Cards<T> = InstanceType<typeof Cards<T>>;

// CardsProps: interface (type-only export)
export interface CardsProps<T> {
    collection: ResourceCollection<T>;
    label: string;
    sections: readonly TableColumn<T>[];
    filters?: readonly FilterProperty[] | undefined;
    showTextSearch?: boolean | undefined;
    showPreferences?: boolean | undefined;
    preferences?: Owned<CollectionPreferences | undefined> | undefined;
    onPreferencesChange?: ((preferences: CollectionPreferences) => void) | undefined;
    pageSizes?: readonly number[] | undefined;
    paginationOpenEnd?: boolean | undefined;
    cardsPerRow?: readonly {
        readonly minWidth: number;
        readonly cards: number;
    }[] | undefined;
    stickyHeader?: boolean | undefined;
    stickyHeaderOffset?: string | undefined;
    level?: HeadingLevel | undefined;
    cardLabel?: ((record: ResourceRecord<T>) => string) | undefined;
    cardDisabledReason?: ((record: ResourceRecord<T>) => string | undefined) | undefined;
    entireCardClickable?: boolean | undefined;
    cardActions?: Snippet<[
        CollectionRow<T>
    ]> | undefined;
    resultAnnouncement?: ((detail: ResultAnnouncement) => string) | undefined;
    toolbar?: Snippet | undefined;
    empty?: Snippet | undefined;
}

// Checkbox: component
declare const Checkbox: import("svelte").Component<$$ComponentProps, {}, "checked" | "indeterminate">;

// Checkbox: type
type Checkbox = ReturnType<typeof Checkbox>;

// CheckboxProps: type
export type CheckboxProps = ComponentProps<typeof Checkbox_>;

// ChoiceEntry: type (type-only export)
export type ChoiceEntry = ChoiceOption | ChoiceGroup;

// ChoiceGroup: interface (type-only export)
export interface ChoiceGroup {
    label: string;
    options: readonly ChoiceOption[];
}

// ChoiceMatchRange: type (type-only export)
export type ChoiceMatchRange = readonly [
    start: number,
    end: number
];

// ChoiceOption: interface (type-only export)
export interface ChoiceOption {
    value: string;
    label: string;
    lang?: string | undefined;
    description?: string | undefined;
    disabled?: boolean | undefined;
    disabledReason?: string | undefined;
}

// ChoiceStatus: type (type-only export)
export type ChoiceStatus = 'loading' | 'error' | undefined;

// ColumnEdit: interface (type-only export)
export interface ColumnEdit<T> {
    readonly input?: 'text' | 'number';
    readonly validate?: (value: string, record: ResourceRecord<T>) => string | undefined;
    readonly submit: (record: ResourceRecord<T>, value: string) => Promise<void>;
}

// ColumnLayout: component
declare const ColumnLayout: import("svelte").Component<ColumnLayoutProps, {}, "">;

// ColumnLayout: type
type ColumnLayout = ReturnType<typeof ColumnLayout>;

// ColumnLayoutProps: type (type-only export)
export type ColumnLayoutProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    columns?: ColumnCount | undefined;
    minColumnWidth?: string | undefined;
    gap?: 'normal' | 'none' | undefined;
    dividers?: boolean | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
};

// Container: component
declare const Container: import("svelte").Component<ContainerProps, {}, "">;

// Container: type
type Container = ReturnType<typeof Container>;

// ContainerProps: type (type-only export)
export type ContainerProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    media?: Snippet | undefined;
    mediaPosition?: 'top' | 'side' | undefined;
    mediaWidth?: string | undefined;
    header?: Snippet | undefined;
    footer?: Snippet | undefined;
    fitHeight?: boolean | undefined;
    stickyHeader?: boolean | undefined;
    stickyHeaderOffset?: string | undefined;
    headerPadding?: 'normal' | 'none' | undefined;
    contentPadding?: 'normal' | 'none' | undefined;
    footerPadding?: 'normal' | 'none' | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
};

// ContentLayout: component
declare const ContentLayout: import("svelte").Component<ContentLayoutProps, {}, "">;

// ContentLayout: type
type ContentLayout = ReturnType<typeof ContentLayout>;

// ContentLayoutProps: type (type-only export)
export type ContentLayoutProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    notifications?: Snippet | undefined;
    breadcrumbs?: Snippet | undefined;
    header?: Snippet | undefined;
    secondaryHeader?: Snippet | undefined;
    overlap?: boolean | undefined;
    maxContentWidth?: string | undefined;
    padding?: 'none' | 'inset' | undefined;
    class?: string | undefined;
    children: Snippet;
};

// ControlGroup: component
declare const ControlGroup: import("svelte").Component<$$ComponentProps, {}, "">;

// ControlGroup: type
type ControlGroup = ReturnType<typeof ControlGroup>;

// ControlGroupProps: type
export type ControlGroupProps = ComponentProps<typeof ControlGroup_>;

// CopyToClipboard: component
declare const CopyToClipboard: import("svelte").Component<$$ComponentProps, {}, "">;

// CopyToClipboard: type
type CopyToClipboard = ReturnType<typeof CopyToClipboard>;

// CopyToClipboardProps: type
export type CopyToClipboardProps = ComponentProps<typeof CopyToClipboard_>;

// Count: interface (type-only export)
export interface Count {
    readonly count: number;
    readonly countText: string;
}

// DateInput: component
declare const DateInput: import("svelte").Component<$$ComponentProps, {}, "value">;

// DateInput: type
type DateInput = ReturnType<typeof DateInput>;

// DateInputProps: type
export type DateInputProps = ComponentProps<typeof DateInput_>;

// DatePicker: component
declare const DatePicker: import("svelte").Component<$$ComponentProps, {}, "value">;

// DatePicker: type
type DatePicker = ReturnType<typeof DatePicker>;

// DatePickerProps: type
export type DatePickerProps = ComponentProps<typeof DatePicker_>;

// DateRange: type (type-only export)
export type DateRange = {
    type: 'absolute';
    start: string;
    end: string;
} | ({
    type: 'relative';
} & RelativeDuration);

// DateRangePicker: component
declare const DateRangePicker: import("svelte").Component<$$ComponentProps, {}, "value">;

// DateRangePicker: type
type DateRangePicker = ReturnType<typeof DateRangePicker>;

// DateRangePickerProps: type
export type DateRangePickerProps = ComponentProps<typeof DateRangePicker_>;

// Dialog: component
declare const Dialog: import("svelte").Component<$$ComponentProps, {}, "open">;

// Dialog: type
type Dialog = ReturnType<typeof Dialog>;

// DialogProps: type
export type DialogProps = ComponentProps<typeof Dialog_>;

// DismissReason: type (type-only export)
export type DismissReason = 'escape' | 'close-button' | 'backdrop';

// DismissRequest: type (type-only export)
export type DismissRequest = {
    readonly reason: DismissReason;
    preventDefault(): void;
};

// Divider: component
declare const Divider: import("svelte").Component<DividerProps, {}, "">;

// Divider: type
type Divider = ReturnType<typeof Divider>;

// DividerProps: type (type-only export)
export type DividerProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class'> & {
    children?: Snippet | undefined;
    orientation?: 'horizontal' | 'vertical' | undefined;
    class?: string | undefined;
};

// Drawer: component
declare const Drawer: import("svelte").Component<$$ComponentProps, {
    focus: () => void;
}, "open">;

// Drawer: type
type Drawer = ReturnType<typeof Drawer>;

// DrawerProps: type
export type DrawerProps = ComponentProps<typeof Drawer_>;

// EdgeOptions: interface (type-only export)
export interface EdgeOptions {
    skipDisabled?: boolean;
}

// EmptyState: component
declare const EmptyState: import("svelte").Component<$$ComponentProps, {}, "">;

// EmptyState: type
type EmptyState = ReturnType<typeof EmptyState>;

// EmptyStateProps: type
export type EmptyStateProps = ComponentProps<typeof EmptyState_>;

// ErrorBoundary: component
declare const ErrorBoundary: import("svelte").Component<$$ComponentProps, {}, "">;

// ErrorBoundary: type
type ErrorBoundary = ReturnType<typeof ErrorBoundary>;

// ErrorBoundaryProps: type
export type ErrorBoundaryProps = ComponentProps<typeof ErrorBoundary_>;

// ErrorState: component
declare const ErrorState: import("svelte").Component<$$ComponentProps, {}, "">;

// ErrorState: type
type ErrorState = ReturnType<typeof ErrorState>;

// ErrorStateProps: type
export type ErrorStateProps = ComponentProps<typeof ErrorState_>;

// ExpandableSection: component
declare const ExpandableSection: import("svelte").Component<$$ComponentProps, {}, "expanded">;

// ExpandableSection: type
type ExpandableSection = ReturnType<typeof ExpandableSection>;

// ExpandableSectionProps: type
export type ExpandableSectionProps = ComponentProps<typeof ExpandableSection_>;

// FeedbackType: type (type-only export)
export type FeedbackType = 'success' | 'error' | 'warning' | 'info' | 'in-progress';

// FileDropzone: component
declare const FileDropzone: import("svelte").Component<$$ComponentProps, {}, "">;

// FileDropzone: type
type FileDropzone = ReturnType<typeof FileDropzone>;

// FileDropzoneProps: type
export type FileDropzoneProps = ComponentProps<typeof FileDropzone_>;

// FileInput: component
declare const FileInput: import("svelte").Component<$$ComponentProps, {}, "files">;

// FileInput: type
type FileInput = ReturnType<typeof FileInput>;

// FileInputProps: type
export type FileInputProps = ComponentProps<typeof FileInput_>;

// FileTokenGroup: component
declare const FileTokenGroup: import("svelte").Component<$$ComponentProps, {}, "">;

// FileTokenGroup: type
type FileTokenGroup = ReturnType<typeof FileTokenGroup>;

// FileTokenGroupProps: type
export type FileTokenGroupProps = ComponentProps<typeof FileTokenGroup_>;

// FileUpload: component
declare const FileUpload: import("svelte").Component<$$ComponentProps, {}, "value">;

// FileUpload: type
type FileUpload = ReturnType<typeof FileUpload>;

// FileUploadProps: type
export type FileUploadProps = ComponentProps<typeof FileUpload_>;

// FilterChips: component
declare const FilterChips: $$IsomorphicComponent;

// FilterChips: type
type FilterChips<T> = InstanceType<typeof FilterChips<T>>;

// FilterOption: interface (type-only export)
export interface FilterOption {
    readonly value: string;
    readonly label: string;
}

// FilterOptionPage: interface (type-only export)
export interface FilterOptionPage {
    readonly options: readonly FilterOption[];
    readonly nextCursor?: string;
}

// FilterOptionRequest: interface (type-only export)
export interface FilterOptionRequest extends ChoiceRequest {
    readonly property: string;
    readonly operator: FilterOperator;
}

// FilterProperty: interface (type-only export)
export interface FilterProperty {
    readonly property: string;
    readonly label: string;
    readonly kind: ChipValueKind;
    readonly options?: readonly FilterOption[] | undefined;
    readonly operators?: readonly FilterOperator[] | undefined;
    readonly loadOptions?: ((request: FilterOptionRequest, signal: AbortSignal) => Promise<FilterOptionPage>) | undefined;
}

// Flashbar: component
declare const Flashbar: import("svelte").Component<$$ComponentProps, {}, "">;

// Flashbar: type
type Flashbar = ReturnType<typeof Flashbar>;

// FlashbarItem: interface (type-only export)
export interface FlashbarItem {
    id: string;
    type?: FeedbackType | undefined;
    header?: string | undefined;
    content?: string | undefined;
    details?: string | undefined;
    action?: {
        label: string;
        onClick: () => void;
    } | undefined;
    onDismiss?: (() => void) | undefined;
}

// FlashbarProps: type
export type FlashbarProps = ComponentProps<typeof Flashbar_>;

// FontSize: type (type-only export)
export type FontSize = 1 | 2 | 3;

// Form: component
declare const Form: import("svelte").Component<$$ComponentProps, {}, "">;

// Form: type
type Form = ReturnType<typeof Form>;

// FormField: component
declare const FormField: import("svelte").Component<$$ComponentProps, {}, "">;

// FormField: type
type FormField = ReturnType<typeof FormField>;

// FormFieldProps: type
export type FormFieldProps = ComponentProps<typeof FormField_>;

// FormProps: type
export type FormProps = ComponentProps<typeof Form_>;

// Formatters: interface (type-only export)
export interface Formatters {
    readonly locale: string;
    number(value: number): string;
    percent(fraction: number): string;
    date(value: Date): string;
    fileSize(bytes: number): string;
    value(raw: unknown): string;
}

// Grid: component
declare const Grid: import("svelte").Component<GridProps, {}, "">;

// Grid: type
type Grid = ReturnType<typeof Grid>;

// GridColumns: type (type-only export)
export type GridColumns = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

// GridItemOptions: interface (type-only export)
export interface GridItemOptions {
    span?: GridColumns | {
        base?: GridColumns | undefined;
        medium?: GridColumns | undefined;
        wide?: GridColumns | undefined;
    } | undefined;
    offset?: GridShift | undefined;
    push?: GridShift | undefined;
    pull?: GridShift | undefined;
}

// GridProps: type (type-only export)
export type GridProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & GridOptions & {
    minColumnWidth?: string | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
};

// GridShift: type (type-only export)
export type GridShift = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

// Header: component
declare const Header: import("svelte").Component<HeaderProps, {}, "">;

// Header: type
type Header = ReturnType<typeof Header>;

// HeaderProps: type (type-only export)
export type HeaderProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    level?: HeadingLevel | undefined;
    fontSize?: FontSize | undefined;
    sticky?: boolean | undefined;
    stickyOffset?: string | undefined;
    headingId?: string | undefined;
    counter?: Snippet | undefined;
    info?: Snippet | undefined;
    secondaryContent?: Snippet | undefined;
    description?: Snippet | undefined;
    actions?: Snippet | undefined;
    class?: string | undefined;
    children: Snippet;
};

// HieloLocale: component
declare const HieloLocale: import("svelte").Component<$$ComponentProps, {}, "">;

// HieloLocale: type
type HieloLocale = ReturnType<typeof HieloLocale>;

// HieloLocaleContext: interface (type-only export)
export interface HieloLocaleContext {
    readonly locale: string;
    readonly messages: HieloMessages;
    readonly format: Formatters;
}

// HieloMessages: type (type-only export)
export type HieloMessages = {
    readonly [G in keyof Catalogue]: {
        readonly [K in keyof Catalogue[G]]: Catalogue[G][K];
    };
};

// HieloMessagesInput: type (type-only export)
export type HieloMessagesInput = {
    readonly [G in keyof HieloMessages]?: Partial<HieloMessages[G]>;
};

// Icon: component
declare const Icon: import("svelte").Component<IconProps, {}, "">;

// Icon: type
type Icon = ReturnType<typeof Icon>;

// IconGlyph: interface (type-only export)
export interface IconGlyph {
    readonly viewBox?: string | undefined;
    readonly shapes: readonly [
        IconShape,
        ...IconShape[]
    ];
}

// IconProps: type (type-only export)
export type IconProps = ({
    name: string;
    glyph?: undefined;
} | {
    glyph: IconGlyph;
    name?: undefined;
}) & {
    ariaLabel?: string | undefined;
    size?: 'inherit' | 'small' | 'large' | undefined;
    tone?: StatusTone | undefined;
    class?: string | undefined;
};

// IconProvider: component
declare const IconProvider: import("svelte").Component<IconProviderProps, {}, "">;

// IconProvider: type
type IconProvider = ReturnType<typeof IconProvider>;

// IconProviderProps: interface (type-only export)
export interface IconProviderProps {
    glyphs: IconSet;
    children: Snippet;
}

// IconSet: type (type-only export)
export type IconSet = Readonly<Record<string, IconGlyph | undefined>>;

// IconShape: type (type-only export)
export type IconShape = (ShapePaint & {
    readonly kind: 'path';
    readonly d: string;
}) | (ShapePaint & {
    readonly kind: 'circle';
    readonly cx: number;
    readonly cy: number;
    readonly r: number;
});

// Input: component
declare const Input: import("svelte").Component<$$ComponentProps, {}, "value">;

// Input: type
type Input = ReturnType<typeof Input>;

// InputProps: type
export type InputProps = ComponentProps<typeof Input_>;

// ItemCard: component
declare const ItemCard: import("svelte").Component<ItemCardProps, {}, "">;

// ItemCard: type
type ItemCard = ReturnType<typeof ItemCard>;

// ItemCardProps: type (type-only export)
export type ItemCardProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> & {
    title: Snippet;
    label?: string | undefined;
    level?: HeadingLevel | undefined;
    sections?: readonly ItemCardSection[] | undefined;
    section?: Snippet<[
        ItemCardSection
    ]> | undefined;
    description?: Snippet | undefined;
    actions?: Snippet | undefined;
    selection?: ItemCardSelection | undefined;
    class?: string | undefined;
    media?: Snippet | undefined;
    headerPadding?: 'normal' | 'none' | undefined;
    contentPadding?: 'normal' | 'none' | undefined;
    footerPadding?: 'normal' | 'none' | undefined;
    children?: Snippet | undefined;
    footer?: Snippet | undefined;
};

// ItemCardSection: interface (type-only export)
export interface ItemCardSection {
    readonly id: string;
    readonly header: string;
    readonly content?: Snippet | string | undefined;
}

// ItemCardSelection: interface (type-only export)
export interface ItemCardSelection {
    readonly type: 'checkbox' | 'radio';
    readonly checked: boolean;
    readonly label: string;
    readonly name?: string | undefined;
    readonly disabled?: boolean | undefined;
    readonly disabledReason?: string | undefined;
    readonly onToggle: (shift: boolean) => void;
}

// KeyValuePair: interface (type-only export)
export interface KeyValuePair {
    label: string;
    info?: Snippet | undefined;
    value: string | Snippet;
    copy?: boolean | undefined;
}

// KeyValuePairGroup: interface (type-only export)
export interface KeyValuePairGroup {
    title?: string | undefined;
    items: readonly KeyValuePair[];
    label?: undefined;
}

// KeyValuePairs: component
declare const KeyValuePairs: import("svelte").Component<$$ComponentProps, {}, "">;

// KeyValuePairs: type
type KeyValuePairs = ReturnType<typeof KeyValuePairs>;

// KeyValuePairsProps: type
export type KeyValuePairsProps = ComponentProps<typeof KeyValuePairs_>;

// Link: component
declare const Link: import("svelte").Component<LinkProps, {}, "">;

// Link: type
type Link = ReturnType<typeof Link>;

// LinkProps: type (type-only export)
export type LinkProps = Omit<HTMLAnchorAttributes, 'children' | 'class'> & {
    external?: boolean | undefined;
    externalDescription?: string | undefined;
    variant?: 'default' | 'navigation' | undefined;
    class?: string | undefined;
    children: Snippet;
};

// List: component
declare const List: $$IsomorphicComponent;

// List: type
type List<T> = InstanceType<typeof List<T>>;

// ListProps: type (type-only export)
export type ListProps<T = unknown> = ListBase & ({
    children: Snippet;
    items?: undefined;
    key?: undefined;
    content?: undefined;
    secondary?: undefined;
    icon?: undefined;
    actions?: undefined;
    reorder?: undefined;
} | {
    children?: undefined;
    items: readonly T[];
    key: (item: T) => string | number;
    content: Snippet<[
        T
    ]>;
    secondary?: Snippet<[
        T
    ]> | undefined;
    icon?: Snippet<[
        T
    ]> | undefined;
    actions?: Snippet<[
        T
    ]> | undefined;
    reorder?: {
        label: (item: T) => string;
        onReorder: (items: readonly T[]) => void;
        disabled?: boolean | undefined;
    } | undefined;
});

// LiveRegion: component
declare const LiveRegion: import("svelte").Component<Props, {}, "">;

// LiveRegion: type
type LiveRegion = ReturnType<typeof LiveRegion>;

// LiveRegionProps: type
export type LiveRegionProps = ComponentProps<typeof LiveRegion_>;

// LoadingState: component
declare const LoadingState: import("svelte").Component<$$ComponentProps, {}, "">;

// LoadingState: type
type LoadingState = ReturnType<typeof LoadingState>;

// LoadingStateProps: type
export type LoadingStateProps = ComponentProps<typeof LoadingState_>;

// Margin: type (type-only export)
export type Margin = SpaceSize | {
    block?: SpaceSize | undefined;
    inline?: SpaceSize | undefined;
    inlineStart?: SpaceSize | undefined;
};

// Menu: component
declare const Menu: import("svelte").Component<MenuProps, {
    openMenu: (anchor?: HTMLElement, restoreFocus?: HTMLElement) => void;
}, "">;

// Menu: type
type Menu = ReturnType<typeof Menu>;

// MenuGroup: type (type-only export)
export type MenuGroup = {
    id: string;
    items: readonly MenuItem[];
} & ({
    text?: string;
    disclosure?: undefined;
} | {
    text: string;
    disclosure: {
        expanded: boolean;
        onToggle: (expanded: boolean) => void;
    };
});

// MenuItem: type (type-only export)
export type MenuItem = {
    id: string;
    text: string;
    content?: Snippet;
    ariaLabel?: string;
    description?: string;
    disabled?: boolean;
    disabledReason?: string;
    shortcut?: string;
} & ({
    kind?: undefined;
    checked?: never;
    href?: string;
    target?: string;
    rel?: string;
} | {
    kind: 'checkbox' | 'radio';
    checked?: boolean;
    href?: never;
    target?: never;
    rel?: never;
}) & MenuItemLead;

// MenuProps: type
export type MenuProps = ComponentProps<typeof Menu_>;

// Menubar: component
declare const Menubar: import("svelte").Component<$$ComponentProps, {}, "">;

// Menubar: type
type Menubar = ReturnType<typeof Menubar>;

// MenubarMenu: interface (type-only export)
export interface MenubarMenu {
    id: string;
    text: string;
    items: readonly (MenuItem | MenuGroup)[];
}

// MenubarProps: type
export type MenubarProps = ComponentProps<typeof Menubar_>;

// MoveDialog: component
declare const MoveDialog: $$IsomorphicComponent;

// MoveDialog: type
type MoveDialog<T> = InstanceType<typeof MoveDialog<T>>;

// MoveDialogProps: type
export type MoveDialogProps = ComponentProps<typeof MoveDialog_>;

// MoveRules: interface (type-only export)
export interface MoveRules<T> {
    readonly isDestination: (record: ResourceRecord<T>) => boolean;
    readonly canMove?: ((ids: readonly ResourceId[], target: ResourceId | null) => true | string) | undefined;
}

// Multiselect: component
declare const Multiselect: import("svelte").Component<$$ComponentProps, {}, "selected">;

// Multiselect: type
type Multiselect = ReturnType<typeof Multiselect>;

// MultiselectProps: type
export type MultiselectProps = ComponentProps<typeof Multiselect_>;

// NavigableGroup: component
declare const NavigableGroup: import("svelte").Component<$$ComponentProps, {}, "">;

// NavigableGroup: type
type NavigableGroup = ReturnType<typeof NavigableGroup>;

// NavigableGroupProps: type
export type NavigableGroupProps = ComponentProps<typeof NavigableGroup_>;

// OptionList: component
declare const OptionList: import("svelte").Component<OptionListProps, {}, "values" | "value">;

// OptionList: type
type OptionList = ReturnType<typeof OptionList>;

// OptionListProps: type (type-only export)
export type OptionListProps = Common & Name & ({
    multiple?: false | undefined;
    value?: string | undefined;
    values?: undefined;
    onchange?: ((value: string) => void) | undefined;
} | {
    multiple: true;
    value?: undefined;
    values?: readonly string[];
    onchange?: ((values: readonly string[]) => void) | undefined;
});

// Padding: type (type-only export)
export type Padding = SpaceSize | {
    block?: SpaceSize | undefined;
    inline?: SpaceSize | undefined;
};

// Pagination: component
declare const Pagination: $$IsomorphicComponent;

// Pagination: type
type Pagination<T> = InstanceType<typeof Pagination<T>>;

// Popover: component
declare const Popover: import("svelte").Component<$$ComponentProps, {}, "open">;

// Popover: type
type Popover = ReturnType<typeof Popover>;

// PopoverProps: type
export type PopoverProps = ComponentProps<typeof Popover_>;

// Position: interface (type-only export)
export interface Position {
    readonly positionText: string;
    readonly totalText: string;
}

// ProgressBar: component
declare const ProgressBar: import("svelte").Component<$$ComponentProps, {}, "">;

// ProgressBar: type
type ProgressBar = ReturnType<typeof ProgressBar>;

// ProgressBarProps: type
export type ProgressBarProps = ComponentProps<typeof ProgressBar_>;

// PropertyFilter: component
declare const PropertyFilter: $$IsomorphicComponent;

// PropertyFilter: type
type PropertyFilter<T> = InstanceType<typeof PropertyFilter<T>>;

// RadioGroup: component
declare const RadioGroup: import("svelte").Component<$$ComponentProps, {}, "value">;

// RadioGroup: type
type RadioGroup = ReturnType<typeof RadioGroup>;

// RadioGroupProps: type
export type RadioGroupProps = ComponentProps<typeof RadioGroup_>;

// RadioOption: interface (type-only export)
export interface RadioOption {
    value: string;
    label: string;
    description?: string | undefined;
    disabled?: boolean | undefined;
}

// Rearrange: interface (type-only export)
export interface Rearrange<T> extends MoveRules<T> {
    readonly onMove: (ids: readonly ResourceId[], target: ResourceId | null) => void | Promise<void>;
    readonly reorder?: {
        readonly onReorder: (id: ResourceId, placement: Placement) => void | Promise<void>;
    } | undefined;
}

// RelativeDuration: interface (type-only export)
export interface RelativeDuration {
    amount: number;
    unit: string;
}

// ResourceAction: interface (type-only export)
export interface ResourceAction<T> {
    readonly id: string;
    readonly label: string;
    readonly description?: string | undefined;
    readonly placement?: 'row' | 'bulk' | 'both' | undefined;
    readonly isEligible?: ((event: ActionEvent<T>) => true | string) | undefined;
}

// ResourceCount: component
declare const ResourceCount: import("svelte").Component<$$ComponentProps, {}, "">;

// ResourceCount: type
type ResourceCount = ReturnType<typeof ResourceCount>;

// ResourceTable: component
declare const ResourceTable: $$IsomorphicComponent;

// ResourceTable: type
type ResourceTable<T> = InstanceType<typeof ResourceTable<T>>;

// ResourceTableProps: type (type-only export)
export type ResourceTableProps<T> = CommonProps<T> & (({
    collection: ResourceCollection<T>;
    records?: undefined;
    source?: undefined;
} & {
    [K in keyof ControllerOptions]?: undefined;
}) | ({
    records: readonly ResourceRecord<T>[];
    collection?: undefined;
    source?: undefined;
} & ControllerOptions) | ({
    source: ResourceSource<T>;
    collection?: undefined;
    records?: undefined;
} & ControllerOptions));

// ResourceTree: component
declare const ResourceTree: $$IsomorphicComponent;

// ResourceTree: type
type ResourceTree<T> = InstanceType<typeof ResourceTree<T>>;

// ResourceTreeProps: type (type-only export)
export type ResourceTreeProps<T> = CommonProps<T> & (({
    collection: ResourceCollection<T>;
    checkable?: undefined;
    records?: undefined;
    source?: undefined;
    access?: undefined;
    sortColumns?: undefined;
} & {
    [K in keyof ControllerOptions]?: undefined;
}) | ({
    records: readonly ResourceRecord<T>[];
    access: FilterAccess<T>;
    sortColumns?: Readonly<Record<string, SortColumn<T>>> | undefined;
    collection?: undefined;
    source?: undefined;
} & Omit<ControllerOptions, SelectionOptions> & (({
    checkable?: undefined;
} & Pick<ControllerOptions, SelectionOptions>) | ({
    checkable: TreeChecks;
} & {
    [K in SelectionOptions]?: undefined;
}))) | ({
    source: ResourceSource<T>;
    checkable?: undefined;
    collection?: undefined;
    records?: undefined;
    access?: undefined;
    sortColumns?: undefined;
} & ControllerOptions));

// RovingFocus: interface (type-only export)
export interface RovingFocus {
    attach: Attachment<HTMLElement>;
    focusFirst(options?: EdgeOptions): boolean;
    focusLast(options?: EdgeOptions): boolean;
}

// RovingFocusOptions: interface (type-only export)
export interface RovingFocusOptions {
    selector: string;
    orientation?: 'vertical' | 'horizontal';
    wrap?: boolean;
    skipDisabled?: boolean;
    typeahead?: boolean;
    getTypeaheadText?: (item: HTMLElement) => string;
    followTextDirection?: boolean;
    getItemKey?: (item: HTMLElement) => ItemKey;
    getArrowTarget?: ArrowTarget | undefined;
}

// SegmentedControl: component
declare const SegmentedControl: import("svelte").Component<$$ComponentProps, {}, "selectedId">;

// SegmentedControl: type
type SegmentedControl = ReturnType<typeof SegmentedControl>;

// SegmentedControlOption: type (type-only export)
export type SegmentedControlOption = {
    id: string;
    disabled?: boolean | undefined;
} & ({
    text: string;
    icon?: string | undefined;
    ariaLabel?: undefined;
} | {
    icon: string;
    ariaLabel: string;
    text?: undefined;
});

// SegmentedControlProps: type
export type SegmentedControlProps = ComponentProps<typeof SegmentedControl_>;

// Select: component
declare const Select: import("svelte").Component<$$ComponentProps, {}, "selected">;

// Select: type
type Select = ReturnType<typeof Select>;

// SelectProps: type
export type SelectProps = ComponentProps<typeof Select_>;

// Slider: component
declare const Slider: import("svelte").Component<$$ComponentProps, {}, "value">;

// Slider: type
type Slider = ReturnType<typeof Slider>;

// SliderProps: type
export type SliderProps = ComponentProps<typeof Slider_>;

// SpaceBetween: component
declare const SpaceBetween: import("svelte").Component<SpaceBetweenProps, {}, "">;

// SpaceBetween: type
type SpaceBetween = ReturnType<typeof SpaceBetween>;

// SpaceBetweenProps: type (type-only export)
export type SpaceBetweenProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class'> & SpaceBetweenOptions & {
    as?: 'div' | 'ul' | 'ol' | 'dl' | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
};

// SpaceSize: type (type-only export)
export type SpaceSize = 1 | 2 | 3 | 4 | 5 | 6;

// Spinner: component
declare const Spinner: import("svelte").Component<SpinnerProps, {}, "element">;

// Spinner: type
type Spinner = ReturnType<typeof Spinner>;

// SpinnerProps: type (type-only export)
export type SpinnerProps = Omit<SVGAttributes<SVGSVGElement>, 'children' | 'class' | 'viewBox' | 'width' | 'height' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-hidden' | 'focusable' | 'tabindex'> & {
    ariaLabel?: string | undefined;
    size?: 'inherit' | 'small' | 'large' | undefined;
    tone?: 'inherit' | 'on-accent' | 'muted' | undefined;
    element?: SVGSVGElement | undefined;
    class?: string | undefined;
};

// SplitPanel: component
declare const SplitPanel: import("svelte").Component<$$ComponentProps, {}, "open" | "size">;

// SplitPanel: type
type SplitPanel = ReturnType<typeof SplitPanel>;

// SplitPanelProps: type
export type SplitPanelProps = ComponentProps<typeof SplitPanel_>;

// StatusIndicator: component
declare const StatusIndicator: import("svelte").Component<$$ComponentProps, {}, "element">;

// StatusIndicator: type
type StatusIndicator = ReturnType<typeof StatusIndicator>;

// StatusIndicatorProps: type
export type StatusIndicatorProps = ComponentProps<typeof StatusIndicator_>;

// StatusTone: type (type-only export)
export type StatusTone = 'success' | 'error' | 'warning' | 'info' | 'neutral';

// StatusType: type (type-only export)
export type StatusType = 'success' | 'error' | 'warning' | 'info' | 'pending' | 'in-progress' | 'loading' | 'stopped' | 'not-started' | 'log';

// StickyPlace: interface (type-only export)
export interface StickyPlace {
    readonly side: 'start' | 'end';
    readonly offset: number;
    readonly edge?: boolean | undefined;
}

// TabItem: interface (type-only export)
export interface TabItem {
    id: string;
    label: string;
    content: Snippet;
    disabled?: boolean | undefined;
}

// TableBody: component
declare const TableBody: import("svelte").Component<$$ComponentProps, {}, "">;

// TableBody: type
type TableBody = ReturnType<typeof TableBody>;

// TableBodyCell: component
declare const TableBodyCell: import("svelte").Component<$$ComponentProps, {}, "">;

// TableBodyCell: type
type TableBodyCell = ReturnType<typeof TableBodyCell>;

// TableBodyCellProps: type
export type TableBodyCellProps = ComponentProps<typeof TableBodyCell_>;

// TableBodyProps: type
export type TableBodyProps = ComponentProps<typeof TableBody_>;

// TableColumn: interface (type-only export)
export interface TableColumn<T> {
    readonly id: string;
    readonly header: string;
    readonly value: (value: T) => unknown;
    readonly text?: ((value: T) => string) | undefined;
    readonly cell?: Snippet<[
        CollectionRow<T>
    ]> | undefined;
    readonly headerCell?: Snippet<[
    ]> | undefined;
    readonly compare?: SortColumn<T>['compare'] | undefined;
    readonly sortable?: boolean | undefined;
    readonly searchable?: boolean | undefined;
    readonly resizable?: boolean | undefined;
    readonly hideable?: boolean | undefined;
    readonly rowHeader?: boolean | undefined;
    readonly align?: 'start' | 'end' | undefined;
    readonly width?: number | undefined;
    readonly minWidth?: number | undefined;
    readonly maxWidth?: number | undefined;
    readonly edit?: ColumnEdit<T> | undefined;
    readonly group?: string | undefined;
}

// TableHead: component
declare const TableHead: import("svelte").Component<$$ComponentProps, {}, "">;

// TableHead: type
type TableHead = ReturnType<typeof TableHead>;

// TableHeadProps: type
export type TableHeadProps = ComponentProps<typeof TableHead_>;

// TableHeaderCell: component
declare const TableHeaderCell: import("svelte").Component<$$ComponentProps, {}, "">;

// TableHeaderCell: type
type TableHeaderCell = ReturnType<typeof TableHeaderCell>;

// TableHeaderCellProps: type
export type TableHeaderCellProps = ComponentProps<typeof TableHeaderCell_>;

// TablePreferences: component
declare const TablePreferences: $$IsomorphicComponent;

// TablePreferences: type
type TablePreferences<T> = InstanceType<typeof TablePreferences<T>>;

// TableRoot: component
declare const TableRoot: import("svelte").Component<$$ComponentProps, {
    focusTarget: () => HTMLElement | undefined;
}, "region">;

// TableRoot: type
type TableRoot = ReturnType<typeof TableRoot>;

// TableRootProps: type
export type TableRootProps = ComponentProps<typeof TableRoot_>;

// TableRow: component
declare const TableRow: import("svelte").Component<$$ComponentProps, {}, "">;

// TableRow: type
type TableRow = ReturnType<typeof TableRow>;

// TableRowProps: type
export type TableRowProps = ComponentProps<typeof TableRow_>;

// Tabs: component
declare const Tabs: import("svelte").Component<$$ComponentProps, {}, "activeTabId">;

// Tabs: type
type Tabs = ReturnType<typeof Tabs>;

// TabsProps: type
export type TabsProps = ComponentProps<typeof Tabs_>;

// TextContent: component
declare const TextContent: import("svelte").Component<TextContentProps, {}, "">;

// TextContent: type
type TextContent = ReturnType<typeof TextContent>;

// TextContentProps: type (type-only export)
export type TextContentProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    class?: string | undefined;
    children: Snippet;
};

// TextFilter: component
declare const TextFilter: $$IsomorphicComponent;

// TextFilter: type
type TextFilter<T> = InstanceType<typeof TextFilter<T>>;

// Textarea: component
declare const Textarea: import("svelte").Component<$$ComponentProps, {}, "value">;

// Textarea: type
type Textarea = ReturnType<typeof Textarea>;

// TextareaProps: type
export type TextareaProps = ComponentProps<typeof Textarea_>;

// TimeInput: component
declare const TimeInput: import("svelte").Component<$$ComponentProps, {}, "value">;

// TimeInput: type
type TimeInput = ReturnType<typeof TimeInput>;

// TimeInputProps: type
export type TimeInputProps = ComponentProps<typeof TimeInput_>;

// Toggle: component
declare const Toggle: import("svelte").Component<$$ComponentProps, {}, "checked">;

// Toggle: type
type Toggle = ReturnType<typeof Toggle>;

// ToggleButton: component
declare const ToggleButton: import("svelte").Component<$$ComponentProps, {}, "element" | "pressed">;

// ToggleButton: type
type ToggleButton = ReturnType<typeof ToggleButton>;

// ToggleButtonProps: type
export type ToggleButtonProps = ComponentProps<typeof ToggleButton_>;

// ToggleProps: type
export type ToggleProps = ComponentProps<typeof Toggle_>;

// TokenGroup: component
declare const TokenGroup: $$IsomorphicComponent;

// TokenGroup: type
type TokenGroup<T extends TokenItem> = InstanceType<typeof TokenGroup<T>>;

// TokenGroupProps: interface (type-only export)
export interface TokenGroupProps<T extends TokenItem> {
    items: readonly T[];
    label: string;
    alignment?: 'horizontal' | 'vertical' | undefined;
    outerPadding?: boolean | undefined;
    limit?: number | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    returnFocus?: (() => HTMLElement | undefined) | undefined;
    ondismiss: (id: string) => void;
    class?: string | undefined;
}

// TokenItem: interface (type-only export)
export interface TokenItem {
    id: string;
    label: string;
    description?: string | undefined;
    disabled?: boolean | undefined;
}

// Tooltip: component
declare const Tooltip: import("svelte").Component<$$ComponentProps, {}, "">;

// Tooltip: type
type Tooltip = ReturnType<typeof Tooltip>;

// TooltipProps: type
export type TooltipProps = ComponentProps<typeof Tooltip_>;

// TooltipTriggerProps: interface (type-only export)
export interface TooltipTriggerProps {
    'aria-describedby': string;
}

// TreeCreate: interface (type-only export)
export interface TreeCreate {
    readonly validate?: (value: string, parent: ResourceId | null) => string | undefined;
    readonly submit: (parent: ResourceId | null, value: string) => Promise<ResourceId>;
}

// TreeRename: interface (type-only export)
export interface TreeRename<T> {
    readonly validate?: (value: string, record: ResourceRecord<T>) => string | undefined;
    readonly submit: (record: ResourceRecord<T>, value: string) => Promise<void>;
}

// TruncatedText: component
declare const TruncatedText: import("svelte").Component<$$ComponentProps, {}, "">;

// TruncatedText: type
type TruncatedText = ReturnType<typeof TruncatedText>;

// TruncatedTextProps: type
export type TruncatedTextProps = ComponentProps<typeof TruncatedText_>;

// Virtualization: interface (type-only export)
export interface Virtualization {
    readonly height: string;
    readonly overscan?: number;
    readonly estimatedRowSize?: number;
}

// captureFocus: function
export declare function captureFocus(document?: Document): CapturedFocus;

// columnData: function
export declare function columnData<T>(columns: readonly TableColumn<T>[]): {
    readonly access: FilterAccess<T>;
    readonly columns: Readonly<Record<string, SortColumn<T>>>;
};

// createAnnouncer: function
export declare function createAnnouncer({ delayMs }?: AnnouncerOptions): Announcer;

// createFormatters: function
export declare function createFormatters(locale: string): Formatters;

// createRovingFocus: function
export declare function createRovingFocus(options: RovingFocusOptions): RovingFocus;

// englishMessages: constant
export declare const englishMessages: HieloMessages;

// firstFocusable: function
export declare function firstFocusable(container: ParentNode): HTMLElement | undefined;

// gridItemClass: function
export declare function gridItemClass(options?: GridItemOptions): string;

// mergeMessages: function
export declare function mergeMessages(base: HieloMessages, input: HieloMessagesInput | undefined): HieloMessages;

// pseudoMessages: function
export declare function pseudoMessages(base?: HieloMessages): HieloMessages;

// queryFromPreferences: function
export declare function queryFromPreferences<T>(preferences: CollectionPreferences | undefined, capabilities: SourceCapabilities, columns?: readonly TableColumn<T>[]): CollectionQuery;

// useHieloLocale: function
export declare function useHieloLocale(): HieloLocaleContext;
```

Unexported types they use:

```ts
// @wolfmcnally/hielo/dist/ResourceCount.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    records: readonly ResourceRecord<unknown>[];
};

// @wolfmcnally/hielo/dist/a11y/roving-focus.d.ts#ArrowTarget
export type ArrowTarget = (key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown', items: readonly HTMLElement[], index: number) => number | undefined;

// @wolfmcnally/hielo/dist/a11y/roving-focus.d.ts#ItemKey
type ItemKey = HTMLElement | string | number;

// @wolfmcnally/hielo/dist/cards/Cards.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/cards/Cards.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: CardsProps<T>;
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/cards/Cards.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}

// @wolfmcnally/hielo/dist/choice/Autosuggest.d.svelte.ts#$$ComponentProps
type $$ComponentProps = Omit<HTMLInputAttributes, 'id' | 'type' | 'value' | 'class' | 'role' | 'aria-describedby' | 'aria-invalid' | 'aria-label' | 'aria-labelledby' | 'onselect'> & {
    value?: string | undefined;
    options?: readonly ChoiceEntry[] | undefined;
    loadOptions?: ((request: ChoiceRequest, signal: AbortSignal) => Promise<ChoicePage>) | undefined;
    filtering?: 'auto' | 'manual' | undefined;
    settledQuery?: string | null | undefined;
    status?: PickerStatus;
    errorText?: string | undefined;
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    onselect?: ((option: ChoiceOption) => void) | undefined;
    optionLabel?: Snippet<[
        ChoiceOption
    ]> | undefined;
    optionMatch?: Snippet<[
        ChoiceOption,
        readonly ChoiceMatchRange[]
    ]> | undefined;
    enteredTextLabel?: ((text: string) => string) | undefined;
    virtualization?: Virtualization | undefined;
    dropdownHeader?: Snippet | undefined;
    dropdownFooter?: Snippet | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/choice/Multiselect.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    options: readonly ChoiceEntry[];
    selected?: readonly ChoiceOption[];
    name?: string | undefined;
    placeholder?: string | undefined;
    filtering?: 'none' | 'auto' | 'manual' | undefined;
    settledQuery?: string | null | undefined;
    disabled?: boolean | undefined;
    tokenLimit?: number | undefined;
    hideTokens?: boolean | undefined;
    inlineTokens?: boolean | undefined;
    enableSelectAll?: boolean | undefined;
    closeOnSelect?: boolean | undefined;
    status?: PickerStatus;
    errorText?: string | undefined;
    dropdownHeader?: Snippet | undefined;
    dropdownFooter?: Snippet | undefined;
    optionContent?: Snippet<[
        ChoiceOption
    ]> | undefined;
    optionLabel?: Snippet<[
        ChoiceOption
    ]> | undefined;
    optionMatch?: Snippet<[
        ChoiceOption,
        readonly ChoiceMatchRange[]
    ]> | undefined;
    virtualization?: Virtualization | undefined;
    onretry?: (() => void) | undefined;
    onfilter?: ((text: string) => void) | undefined;
    onchange?: ((selected: readonly ChoiceOption[]) => void) | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/choice/OptionList.d.svelte.ts#Common
interface Common {
    entries: readonly ChoiceEntry[];
    optionContent?: Snippet<[
        ChoiceOption
    ]> | undefined;
    describedBy?: string | undefined;
    status?: ChoiceStatus;
    errorText?: string | undefined;
    onretry?: (() => void) | undefined;
    virtualization?: Virtualization | undefined;
    class?: string | undefined;
}

// @wolfmcnally/hielo/dist/choice/OptionList.d.svelte.ts#Name
type Name = {
    ariaLabel: string;
    ariaLabelledby?: undefined;
} | {
    ariaLabel?: undefined;
    ariaLabelledby: string;
};

// @wolfmcnally/hielo/dist/choice/Select.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    options: readonly ChoiceEntry[];
    selected?: ChoiceOption | undefined;
    name?: string | undefined;
    placeholder?: string | undefined;
    filtering?: 'none' | 'auto' | 'manual' | undefined;
    settledQuery?: string | null | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    compact?: boolean | undefined;
    status?: PickerStatus;
    errorText?: string | undefined;
    dropdownHeader?: Snippet | undefined;
    dropdownFooter?: Snippet | undefined;
    optionContent?: Snippet<[
        ChoiceOption
    ]> | undefined;
    optionLabel?: Snippet<[
        ChoiceOption
    ]> | undefined;
    optionMatch?: Snippet<[
        ChoiceOption,
        readonly ChoiceMatchRange[]
    ]> | undefined;
    selectedContent?: Snippet<[
        ChoiceOption
    ]> | undefined;
    virtualization?: Virtualization | undefined;
    onretry?: (() => void) | undefined;
    onfilter?: ((text: string) => void) | undefined;
    onchange?: ((option: ChoiceOption) => void) | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/choice/TokenGroup.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T extends TokenItem>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T extends TokenItem>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/choice/TokenGroup.d.svelte.ts#$$render
declare function $$render<T extends TokenItem>(): {
    props: TokenGroupProps<T>;
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/choice/TokenGroup.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T extends TokenItem> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}

// @wolfmcnally/hielo/dist/choice/options.d.ts#PickerStatus
export type PickerStatus = ChoiceStatus | 'loading-more';

// @wolfmcnally/hielo/dist/date/DateInput.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    value?: string | undefined;
    granularity?: 'day' | 'month' | undefined;
    format?: 'iso' | 'slashed' | 'long-localized' | undefined;
    inputFormat?: 'iso' | 'slashed' | undefined;
    name?: string | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    onchange?: ((date: string | null) => void) | undefined;
};

// @wolfmcnally/hielo/dist/date/DatePicker.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    value?: string | undefined;
    name?: string | undefined;
    format?: ComponentProps<typeof DateInput>['format'];
    inputFormat?: ComponentProps<typeof DateInput>['inputFormat'];
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    startOfWeek?: number | undefined;
    calendarLabel?: string | undefined;
    calendarLabelledBy?: string | undefined;
    dateDisabledReason?: ((date: string) => string | undefined) | undefined;
    isDateEnabled?: ((date: string) => boolean) | undefined;
    showYearNavigation?: boolean | undefined;
    class?: string | undefined;
    onchange?: ((date: string | null) => void) | undefined;
};

// @wolfmcnally/hielo/dist/date/DateRangePicker.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    value?: DateRange | undefined;
    timeZone: string;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    mode?: RangeMode | undefined;
    dateOnly?: boolean | undefined;
    allowOpenEndedAbsoluteRange?: boolean | undefined;
    formatTimeOffset?: ((wallClock: string, timeZone: string) => string | undefined) | undefined;
    startOfWeek?: number | undefined;
    calendarLabel?: string | undefined;
    calendarLabelledBy?: string | undefined;
    dateDisabledReason?: ((date: string) => string | undefined) | undefined;
    isDateEnabled?: ((date: string) => boolean) | undefined;
    showYearNavigation?: boolean | undefined;
    relativeOptions?: readonly RelativeDuration[] | undefined;
    customRelativeRangeUnits?: Readonly<Record<string, RelativeUnitFormatter>> | undefined;
    relativeContent?: Snippet<[
        draft: RelativeDuration | undefined
    ]> | undefined;
    class?: string | undefined;
    validate?: ((range: DateRange) => string | undefined) | undefined;
    absoluteEditor?: Snippet<[
        editor: AbsoluteEditor
    ]> | undefined;
    absoluteActions?: Snippet<[
        setDraft: (range: AbsoluteRange) => void
    ]> | undefined;
    clearLabel?: string | undefined;
    onclear?: (() => void) | undefined;
    onchange?: ((range: DateRange) => void) | undefined;
};

// @wolfmcnally/hielo/dist/date/DateRangePicker.d.svelte.ts#AbsoluteDraft
type AbsoluteDraft = {
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
};

// @wolfmcnally/hielo/dist/date/DateRangePicker.d.svelte.ts#AbsoluteEditor
type AbsoluteEditor = {
    draft: Readonly<AbsoluteDraft>;
    setDraft: (fields: Partial<AbsoluteDraft>) => void;
    errors: AbsoluteErrors;
    dateOnly: boolean;
    timeZone: string;
};

// @wolfmcnally/hielo/dist/date/DateRangePicker.d.svelte.ts#AbsoluteErrors
type AbsoluteErrors = Readonly<Partial<Record<keyof AbsoluteDraft, string | undefined>>>;

// @wolfmcnally/hielo/dist/date/DateRangePicker.d.svelte.ts#AbsoluteRange
type AbsoluteRange = Extract<DateRange, {
    type: 'absolute';
}>;

// @wolfmcnally/hielo/dist/date/DateRangePicker.d.svelte.ts#RangeMode
type RangeMode = 'both' | DateRange['type'];

// @wolfmcnally/hielo/dist/date/DateRangePicker.d.svelte.ts#RelativeUnitFormatter
type RelativeUnitFormatter = (value: {
    count: number;
    countText: string;
}) => string;

// @wolfmcnally/hielo/dist/date/TimeInput.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    value?: string | undefined;
    name?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    format?: '12-hour' | '24-hour' | undefined;
    acceptAmPm?: boolean | undefined;
    autocomplete?: 'on' | 'off' | undefined;
    onchange?: ((time: string | null) => void) | undefined;
};

// @wolfmcnally/hielo/dist/feedback/Alert.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    type?: FeedbackType | undefined;
    iconAriaLabel?: string | undefined;
    header?: string | undefined;
    children?: Snippet | undefined;
    action?: Snippet | undefined;
    onDismiss?: (() => void) | undefined;
    dismissDisabled?: boolean | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/feedback/Badge.d.svelte.ts#$$ComponentProps
type $$ComponentProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> & {
    tone?: StatusTone | undefined;
    emphasis?: 'outline' | 'solid' | undefined;
    children: Snippet;
    class?: string | undefined;
    element?: HTMLSpanElement | undefined;
};

// @wolfmcnally/hielo/dist/feedback/CopyToClipboard.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    text: string;
    displayText?: string | undefined;
    variant?: 'button' | 'inline' | undefined;
    copyLabel?: string | undefined;
    copiedText?: string | undefined;
    failedText?: string | undefined;
    onCopyResult?: ((result: CopyResult) => void) | undefined;
    disabled?: boolean | undefined;
    disabledReason?: string | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/feedback/CopyToClipboard.d.svelte.ts#CopyResult
type CopyResult = {
    status: 'copied';
    text: string;
} | {
    status: 'failed';
};

// @wolfmcnally/hielo/dist/feedback/ErrorBoundary.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    children: Snippet;
    fallback?: Snippet<[
        error: unknown,
        reset: () => void
    ]> | undefined;
    onError?: ((error: unknown, boundaryId?: string) => void) | undefined;
    boundaryId?: string | undefined;
    suppressNested?: boolean | undefined;
    suppressible?: boolean | undefined;
};

// @wolfmcnally/hielo/dist/feedback/Flashbar.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    items: readonly FlashbarItem[];
    collapsible?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/feedback/ProgressBar.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    value: number;
    label: string;
    description?: string | undefined;
    additionalInfo?: Snippet | undefined;
    ariaLabel?: string | undefined;
    ariaLabelledby?: string | undefined;
    describedBy?: string | undefined;
    status?: 'in-progress' | 'success' | 'error' | undefined;
    variant?: 'standalone' | 'embedded' | 'compact' | undefined;
    resultText?: string | undefined;
    resultAction?: Snippet | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/file/FileDropzone.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    ondrop: (files: File[]) => void;
    disabled?: boolean | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
};

// @wolfmcnally/hielo/dist/file/FileInput.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    files?: File[] | undefined;
    name?: string | undefined;
    accept?: string | undefined;
    triggerText?: string | undefined;
    multiple?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    class?: string | undefined;
    onchange?: ((files: File[]) => void) | undefined;
};

// @wolfmcnally/hielo/dist/file/FileTokenGroup.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    files: readonly File[];
    errors?: readonly (string | undefined)[] | undefined;
    fileWarning?: ((file: File) => string | undefined) | undefined;
    label?: string | undefined;
    alignment?: 'horizontal' | 'vertical' | undefined;
    limit?: number | undefined;
    showSize?: boolean | undefined;
    showLastModified?: boolean | undefined;
    showThumbnail?: boolean | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    returnFocus?: (() => HTMLElement | undefined) | undefined;
    onremove: (index: number) => void;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/file/FileUpload.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    value?: File[] | undefined;
    name?: string | undefined;
    accept?: string | undefined;
    multiple?: boolean | undefined;
    maxSize?: number | undefined;
    maxFiles?: number | undefined;
    showSize?: boolean | undefined;
    showLastModified?: boolean | undefined;
    showThumbnail?: boolean | undefined;
    tokenAlignment?: ComponentProps<typeof FileTokenGroup>['alignment'];
    tokenLimit?: number | undefined;
    fileError?: ((file: File) => string | undefined) | undefined;
    fileWarning?: ((file: File) => string | undefined) | undefined;
    warning?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    class?: string | undefined;
    onchange?: ((files: File[]) => void) | undefined;
};

// @wolfmcnally/hielo/dist/form/ControlGroup.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    direction?: 'vertical' | 'horizontal' | 'auto' | undefined;
    joined?: boolean | undefined;
    class?: string | undefined;
    children: Snippet;
    action?: Snippet | undefined;
};

// @wolfmcnally/hielo/dist/form/Form.d.svelte.ts#$$ComponentProps
type $$ComponentProps = Omit<HTMLFormAttributes, 'children' | 'class'> & {
    header?: Snippet | undefined;
    error?: string | undefined;
    errorIconAriaLabel?: string | undefined;
    actions?: Snippet | undefined;
    secondaryActions?: Snippet | undefined;
    class?: string | undefined;
    children: Snippet;
};

// @wolfmcnally/hielo/dist/form/FormField.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    label: string;
    controlId?: string | undefined;
    info?: Snippet | undefined;
    description?: string | undefined;
    constraint?: string | undefined;
    characterCountText?: string | undefined;
    error?: string | undefined;
    warning?: string | undefined;
    group?: boolean | undefined;
    inlineLabel?: boolean | undefined;
    secondaryControl?: Snippet | undefined;
    stretch?: boolean | undefined;
    class?: string | undefined;
    children: Snippet;
};

// @wolfmcnally/hielo/dist/form/Input.d.svelte.ts#$$ComponentProps
type $$ComponentProps = Omit<HTMLInputAttributes, 'id' | 'type' | 'value' | 'defaultValue' | 'class' | 'aria-describedby' | 'aria-invalid'> & {
    'aria-label'?: never;
    'aria-labelledby'?: never;
    value?: string | undefined;
    type?: 'text' | 'email' | 'password' | 'search' | 'url' | 'tel' | 'number' | undefined;
    class?: string | undefined;
    clearLabel?: string | undefined;
    prefixContent?: Snippet | undefined;
    suffixContent?: Snippet | undefined;
};

// @wolfmcnally/hielo/dist/form/RadioGroup.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    options: readonly RadioOption[];
    value?: string | undefined;
    name?: string | undefined;
    id?: string | undefined;
    required?: boolean | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    direction?: 'vertical' | 'horizontal' | undefined;
    ariaControls?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: string) => void) | undefined;
};

// @wolfmcnally/hielo/dist/form/Slider.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    value?: number | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    name?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    formatValue?: ((value: number) => string) | undefined;
    referenceText?: string | undefined;
    referenceValues?: readonly {
        value: number;
        label?: string | undefined;
    }[] | undefined;
    tickMarks?: boolean | undefined;
    hideFillLine?: boolean | undefined;
    class?: string | undefined;
    onchange?: ((value: number) => void) | undefined;
};

// @wolfmcnally/hielo/dist/form/Textarea.d.svelte.ts#$$ComponentProps
type $$ComponentProps = Omit<HTMLTextareaAttributes, 'id' | 'value' | 'defaultValue' | 'class' | 'aria-describedby' | 'aria-invalid'> & {
    'aria-label'?: never;
    'aria-labelledby'?: never;
    value?: string | undefined;
    rows?: number | undefined;
    resize?: 'vertical' | 'none' | 'horizontal' | 'both' | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/form/Toggle.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    checked?: boolean | undefined;
    name?: string | undefined;
    value?: string | undefined;
    disabled?: boolean | undefined;
    class?: string | undefined;
    onchange?: ((checked: boolean) => void) | undefined;
};

// @wolfmcnally/hielo/dist/layout/Box.d.svelte.ts#ELEMENTS
declare const ELEMENTS: readonly [
    "div",
    "span",
    "p",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6"
];

// @wolfmcnally/hielo/dist/layout/ColumnLayout.d.svelte.ts#COLUMNS
declare const COLUMNS: readonly [
    1,
    2,
    3,
    4
];

// @wolfmcnally/hielo/dist/layout/ColumnLayout.d.svelte.ts#ColumnCount
export type ColumnCount = (typeof COLUMNS)[number];

// @wolfmcnally/hielo/dist/layout/Header.d.svelte.ts#HeadingLevel
export type HeadingLevel = (typeof LEVELS)[number];

// @wolfmcnally/hielo/dist/layout/Header.d.svelte.ts#LEVELS
declare const LEVELS: readonly [
    1,
    2,
    3,
    4,
    5,
    6
];

// @wolfmcnally/hielo/dist/layout/classes.d.ts#BoxOptions
export interface BoxOptions {
    padding?: Padding | undefined;
    margin?: Margin | undefined;
    fontSize?: FontSize | undefined;
    fontWeight?: 'normal' | 'strong' | undefined;
    color?: 'secondary' | undefined;
    textAlign?: 'start' | 'center' | 'end' | undefined;
    display?: 'block' | 'inline' | 'inline-block' | 'none' | undefined;
    float?: 'start' | 'end' | undefined;
}

// @wolfmcnally/hielo/dist/layout/classes.d.ts#GridOptions
export interface GridOptions {
    size?: SpaceSize | undefined;
    gap?: 'normal' | 'none' | undefined;
    twelveColumns?: boolean | undefined;
}

// @wolfmcnally/hielo/dist/layout/classes.d.ts#SpaceBetweenOptions
export interface SpaceBetweenOptions {
    direction?: 'vertical' | 'horizontal' | undefined;
    size?: SpaceSize | undefined;
    align?: 'start' | 'center' | 'end' | undefined;
}

// @wolfmcnally/hielo/dist/list/List.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/list/List.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: ListProps<T>;
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/list/List.d.svelte.ts#ListBase
type ListBase = Omit<HTMLAttributes<HTMLUListElement>, 'children' | 'class' | 'role'> & Pick<HTMLOlAttributes, 'start' | 'reversed' | 'type'> & {
    ordered?: boolean | undefined;
    plain?: boolean | undefined;
    divided?: boolean | undefined;
    size?: SpaceSize | undefined;
    itemPadding?: SpaceSize | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/list/List.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}

// @wolfmcnally/hielo/dist/locale/HieloLocale.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    locale?: string | undefined;
    messages?: HieloMessagesInput | undefined;
    children: Snippet;
};

// @wolfmcnally/hielo/dist/locale/messages.d.ts#Catalogue
type Catalogue = typeof english;

// @wolfmcnally/hielo/dist/locale/messages.d.ts#english
declare const english: {
    states: {
        loading: string;
        error: string;
        retry: string;
        loadFailed: string;
        loadFailedAnnouncement: string;
        refreshFailed: string;
        noResources: string;
        noMatches: string;
        noMatchesDescription: string;
        clearFilters: string;
        emptyPage: string;
        previousPage: string;
        unsupportedText: string;
        unsupportedFilter: string;
        unsupportedSort: string;
        unsupportedPage: string;
        resultsUpdated: string;
        matches: (v: Count) => string;
        resources: (v: Count) => string;
        selected: (v: Count) => string;
        selectionCleared: string;
        sentence: (v: {
            first: string;
            second: string;
        }) => string;
        sentenceEnd: (v: {
            text: string;
        }) => string;
        page: (v: {
            pageText: string;
        }) => string;
        loadedIn: (v: Count & {
            name: string;
        }) => string;
        loadFailedIn: (v: {
            name: string;
        }) => string;
        loadingIn: (v: {
            name: string;
        }) => string;
        loadFailedInRetry: (v: {
            name: string;
        }) => string;
        showMoreIn: (v: {
            name: string;
        }) => string;
        noItemsIn: (v: {
            name: string;
        }) => string;
        showMore: string;
        somethingWentWrong: string;
    };
    cards: {
        sections: string;
    };
    links: {
        newTab: string;
        external: string;
    };
    dialogs: {
        close: string;
        cancel: string;
        confirm: string;
    };
    fields: {
        error: string;
        warning: string;
    };
    table: {
        search: (v: {
            label: string;
        }) => string;
        searchPlaceholder: string;
        filter: (v: {
            label: string;
        }) => string;
        pages: (v: {
            label: string;
        }) => string;
        clearSelection: string;
        refresh: string;
        selectionHeader: string;
        selectAllOnPage: string;
        noSelectableOnPage: string;
        selectRow: (v: {
            name: string;
        }) => string;
        selectPageGroup: (v: {
            name: string;
        }) => string;
        expandListedGroup: (v: {
            name: string;
        }) => string;
        collapseListedGroup: (v: {
            name: string;
        }) => string;
        matchingGroups: (v: Count) => string;
        groupListingExpired: string;
        selectRemoteGroup: (v: {
            name: string;
        }) => string;
        clearGroupSelection: string;
        previewGroupTargets: string;
        groupTargetPreview: string;
        groupActionConfirmTitle: (v: {
            action: string;
        }) => string;
        groupActionConfirmTargets: (v: Count & {
            name: string;
        }) => string;
        groupActionPending: string;
        groupActionApplied: string;
        groupActionUnknown: string;
        groupActionNotDispatched: string;
        groupActionChanged: string;
        groupActionExpired: string;
        groupActionForbidden: string;
        groupActionUnavailable: string;
        excludeGroupMember: (v: {
            row: string;
            group: string;
        }) => string;
        partialGroupPreview: string;
        unknownGroupCount: string;
        groupTargetCount: (v: Count) => string;
        groupPreviewPending: string;
        groupPreviewUnavailable: string;
        groupPreviewExpired: string;
        groupPreviewError: string;
        groupRetiredByFilter: string;
        cell: (v: {
            column: string;
            name: string;
        }) => string;
        resize: (v: {
            column: string;
        }) => string;
        width: (v: {
            widthText: string;
        }) => string;
    };
    sorting: {
        addOrReverse: string;
        notSorted: string;
        ascending: string;
        descending: string;
        rule: (v: {
            column: string;
            direction: string;
        }) => string;
        then: string;
        sortedBy: (v: {
            rules: string;
        }) => string;
        priority: (v: {
            positionText: string;
            direction: string;
        }) => string;
    };
    pagination: {
        label: string;
        previous: string;
        next: string;
        page: (v: {
            pageText: string;
        }) => string;
        pageAtLeast: (v: {
            pageText: string;
            countText: string;
        }) => string;
        morePages: string;
    };
    actions: {
        actions: string;
        actionsFor: (v: {
            name: string;
        }) => string;
        inProgress: string;
        selectFirst: string;
        noneApplies: string;
        selectionChanged: string;
        unavailable: string;
        chooseItem: string;
        failed: string;
        completed: (v: {
            label: string;
        }) => string;
        pending: (v: {
            label: string;
        }) => string;
        failedWith: (v: {
            label: string;
            message: string;
        }) => string;
    };
    filtering: {
        search: string;
        filters: string;
        customFilter: string;
        clearFilters: string;
        and: string;
        or: string;
        joinBefore: (v: {
            filter: string;
        }) => string;
        editFilter: string;
        removeFilter: (v: {
            filter: string;
        }) => string;
        cannotEdit: string;
        keepLastComparison: string;
        createFilterGroup: string;
        filterGroupCreated: string;
        firstGroupComparison: string;
        lastGroupComparison: string;
        groupJoin: string;
        groupComparisonOption: (v: {
            numberText: string;
            filter: string;
        }) => string;
        editGroupOrder: string;
        rootJoin: string;
        filterGroupJoin: (v: {
            numberText: string;
        }) => string;
        filterSubgroupJoined: (v: {
            numberText: string;
            join: string;
        }) => string;
        earlier: string;
        later: string;
        moveFilterEarlier: (v: {
            filter: string;
        }) => string;
        moveFilterLater: (v: {
            filter: string;
        }) => string;
        filterMoved: (v: {
            filter: string;
        }) => string;
        keepLastGroup: string;
        removeFilterGroup: (v: {
            numberText: string;
        }) => string;
        filterGroupRemoved: (v: {
            numberText: string;
        }) => string;
        ungroup: string;
        ungroupFilterGroup: (v: {
            numberText: string;
        }) => string;
        filterGroupUngrouped: (v: {
            numberText: string;
        }) => string;
        filterAdded: (v: {
            filter: string;
        }) => string;
        filterGroup: (v: {
            numberText: string;
            join: string;
        }) => string;
        filterChanged: (v: {
            filter: string;
        }) => string;
        filterRemoved: (v: {
            filter: string;
        }) => string;
        customFilterRemoved: string;
        filtersCleared: string;
        joinedWith: (v: {
            join: string;
        }) => string;
    };
    propertyFilter: {
        label: string;
        properties: string;
        operators: string;
        values: string;
        use: (v: {
            value: string;
        }) => string;
        operatorOption: (v: {
            property: string;
            symbol: string;
            words: string;
        }) => string;
        valueCount: (v: Count) => string;
        loadingValues: string;
        loadingMoreValues: string;
        loadMoreValues: string;
        loadMoreFailed: string;
        noMatchingValues: string;
        noPropertyMatches: string;
        loadFailed: string;
        retryLoading: string;
        clearGroupsToAdd: string;
        removeCustomToAdd: string;
        property: string;
        operator: string;
        value: string;
        apply: string;
        noOperatorOrValue: string;
        describe: (v: {
            property: string;
            operator: string;
            value: string;
        }) => string;
        '=': string;
        '!=': string;
        '<': string;
        '<=': string;
        '>': string;
        '>=': string;
        contains: string;
        enterNumber: string;
        chooseOption: string;
        enterValue: string;
        chooseProperty: string;
        chooseOperator: string;
        unoffered: (v: {
            property: string;
            operator: string;
        }) => string;
    };
    preferences: {
        preferences: string;
        pageSize: string;
        density: string;
        comfortable: string;
        compact: string;
        wrapLines: string;
        stripedRows: string;
        stickyColumns: string;
        stickyFirst: string;
        stickyLast: string;
        stickyNone: string;
        stickyThrough: (v: {
            column: string;
            countText: string;
        }) => string;
        columns: string;
        reorder: (v: {
            column: string;
        }) => string;
        alwaysShown: string;
        moveUp: (v: {
            column: string;
        }) => string;
        moveDown: (v: {
            column: string;
        }) => string;
        alreadyFirst: string;
        alreadyLast: string;
        staysWithGroup: string;
        alreadyHere: string;
        unavailable: string;
        moveBefore: (v: {
            column: string;
        }) => string;
        moveAfter: (v: {
            column: string;
        }) => string;
        moveBeforeGroup: (v: {
            column: string;
        }) => string;
        moveAfterGroup: (v: {
            column: string;
        }) => string;
        movedTo: (v: Position & {
            column: string;
        }) => string;
        cantMove: (v: {
            column: string;
            reason: string;
        }) => string;
        pickedUp: (v: Position & {
            column: string;
        }) => string;
        dropped: (v: Position & {
            column: string;
        }) => string;
        droppedAt: (v: {
            column: string;
            positionText: string;
        }) => string;
        cancelled: (v: {
            column: string;
            positionText: string;
        }) => string;
        refusedAt: (v: Position & {
            column: string;
            reason: string;
        }) => string;
        position: (v: Position) => string;
        cannotSave: string;
        reorderHelp: string;
        refused: (v: {
            column: string;
            reason: string;
        }) => string;
        cantDrop: (v: {
            action: string;
            reason: string;
        }) => string;
    };
    editing: {
        edit: (v: {
            label: string;
        }) => string;
        save: string;
        saveLabel: (v: {
            label: string;
        }) => string;
        cancel: string;
        cancelLabel: (v: {
            label: string;
        }) => string;
        saved: (v: {
            label: string;
        }) => string;
        failed: string;
        failedWith: (v: {
            label: string;
            message: string;
        }) => string;
        loading: string;
    };
    tree: {
        rename: string;
        renameItem: (v: {
            name: string;
        }) => string;
        enterName: string;
        renamed: (v: {
            name: string;
        }) => string;
        renameFailed: string;
        newItem: string;
        newItemIn: (v: {
            name: string;
        }) => string;
        created: (v: {
            name: string;
        }) => string;
        createFailed: string;
        expandAllWhileSearching: string;
        expandLimit: (v: Count) => string;
    };
    rearranging: {
        topLevel: string;
        topLevelOption: string;
        items: (v: Count) => string;
        among: (v: {
            name: string;
            reason: string;
        }) => string;
        unavailable: string;
        oneAtATime: string;
        notAllLoaded: string;
        notWhileQueried: string;
        notAllShown: string;
        notDestination: string;
        beingMoved: string;
        insideMoved: string;
        alreadyHere: string;
        unverifiable: string;
        notAmongSiblings: string;
        alreadyFirst: string;
        alreadyLast: string;
        chooseItem: string;
        move: string;
        moveUp: string;
        moveDown: string;
        moveInto: (v: {
            target: string;
        }) => string;
        moveBefore: (v: {
            target: string;
        }) => string;
        moveAfter: (v: {
            target: string;
        }) => string;
        cantMove: (v: {
            what: string;
            reason: string;
        }) => string;
        cantMoveInto: (v: {
            what: string;
            target: string;
            reason: string;
        }) => string;
        cantDropInto: (v: {
            target: string;
            reason: string;
        }) => string;
        cantDropBefore: (v: {
            target: string;
            reason: string;
        }) => string;
        cantDropAfter: (v: {
            target: string;
            reason: string;
        }) => string;
        movingInto: (v: {
            what: string;
            target: string;
        }) => string;
        movedInto: (v: {
            what: string;
            target: string;
        }) => string;
        movingTo: (v: Position & {
            what: string;
        }) => string;
        movedTo: (v: Position & {
            what: string;
        }) => string;
        moveFailed: (v: {
            what: string;
            message: string;
        }) => string;
        pickedUp: (v: {
            what: string;
        }) => string;
        cancelled: (v: {
            what: string;
        }) => string;
        dialogTitle: string;
        destinations: string;
        chooseDestination: string;
        noLongerDestination: string;
        moveButton: string;
    };
    files: {
        chooseFile: string;
        chooseFiles: string;
        dropFiles: string;
        orDropFiles: string;
        list: string;
        wrongType: (v: {
            accept: string;
        }) => string;
        tooLarge: (v: {
            sizeText: string;
            overText: string;
        }) => string;
        tooMany: (v: Count) => string;
        overLimits: string;
    };
    feedback: {
        notifications: string;
        dismiss: string;
        details: string;
        success: string;
        error: string;
        warning: string;
        info: string;
        inProgress: string;
        announcement: (v: {
            severity: string;
            text: string;
        }) => string;
        copy: string;
        copied: string;
        copyField: string;
        copyFailed: string;
        failedPart: string;
    };
    dates: {
        dateFormat: string;
        monthFormat: string;
        timeFormat: string;
        chooseDate: string;
        chooseRange: string;
        previousMonth: string;
        nextMonth: string;
        previousYear: string;
        nextYear: string;
        unavailableDate: string;
        rangeKind: string;
        absolute: string;
        relative: string;
        startDate: string;
        startTime: string;
        endDate: string;
        endTime: string;
        timeZone: (v: {
            timeZone: string;
        }) => string;
        apply: string;
        invalidDate: string;
        invalidTime: string;
        endBeforeStart: string;
        chooseRelative: string;
        noRange: string;
        last: (v: Count & {
            unit: "minute" | "hour" | "day" | "week" | "month";
        }) => string;
        inZone: (v: {
            range: string;
            timeZone: string;
        }) => string;
    };
    navigation: {
        breadcrumbs: string;
        showPath: string;
        openPanel: string;
        panelSize: (v: {
            sizeText: string;
        }) => string;
        copyValue: (v: {
            label: string;
        }) => string;
    };
    choice: {
        loadMore: string;
        loadingMore: string;
        choose: string;
        filter: string;
        noMatches: string;
        loadFailed: string;
        removeToken: (v: {
            label: string;
        }) => string;
        showMore: (v: Count) => string;
        showFewer: string;
        chosen: (v: Count) => string;
        chosenList: string;
        selectAll: string;
        selectAllMatches: string;
        clearSelection: string;
    };
};

// @wolfmcnally/hielo/dist/navigation/BreadcrumbGroup.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    items: readonly BreadcrumbItem[];
    ariaLabel?: string | undefined;
    onfollow?: ((item: BreadcrumbItem, event: MouseEvent) => void) | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/navigation/Drawer.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    open?: boolean | undefined;
    autoFocus?: boolean | undefined;
    returnFocus?: HTMLElement | null | (() => HTMLElement | null | undefined) | undefined;
    placement?: 'start' | 'end' | 'top' | 'bottom' | undefined;
    stickyOffset?: number | undefined;
    contentInset?: 'default' | 'none' | undefined;
    backdrop?: 'none' | 'dim' | 'modal' | undefined;
    header: string;
    role?: 'complementary' | 'region' | undefined;
    ariaLabel?: string | undefined;
    ariaLabelledby?: string | undefined;
    actions?: Snippet | undefined;
    closeLabel?: string | undefined;
    closePlacement?: 'header' | 'footer' | undefined;
    closeAction?: Snippet<[
        close: () => void
    ]> | undefined;
    footer?: Snippet | undefined;
    children: Snippet;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/navigation/ExpandableSection.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    header: string;
    ariaLabel?: string | undefined;
    expanded?: boolean | undefined;
    level?: HeadingLevel | undefined;
    headerCounter?: Snippet | undefined;
    headerInfo?: Snippet | undefined;
    headerSecondaryContent?: Snippet | undefined;
    headerDescription?: Snippet | undefined;
    headerActions?: Snippet | undefined;
    children: Snippet;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/navigation/KeyValuePairs.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    items: readonly (KeyValuePair | KeyValuePairGroup)[];
    columns?: ColumnCount | undefined;
    minColumnWidth?: string | undefined;
    headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
    ariaLabel?: string | undefined;
    ariaLabelledby?: string | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/navigation/SplitPanel.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    header: string;
    headerBefore?: Snippet | undefined;
    headerInfo?: Snippet | undefined;
    headerDescription?: Snippet | undefined;
    headerActions?: Snippet | undefined;
    open?: boolean | undefined;
    placement?: 'inline-end' | 'block-end' | undefined;
    stackBelow?: number | undefined;
    size?: number | undefined;
    minSize?: number | undefined;
    maxSize?: number | undefined;
    mainMinSize?: number | undefined;
    closeLabel?: string | undefined;
    openLabel?: string | undefined;
    children: Snippet;
    panel: Snippet;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/navigation/Tabs.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    tabs: readonly TabItem[];
    activeTabId?: string | undefined;
    keyboardActivationMode?: 'automatic' | 'manual' | undefined;
    ariaLabel: string;
    actions?: Snippet | undefined;
    panelPadding?: 'normal' | 'none' | undefined;
    fitHeight?: boolean | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/overlay/position.d.ts#OverlaySide
export type OverlaySide = 'block-start' | 'block-end' | 'inline-start' | 'inline-end';

// @wolfmcnally/hielo/dist/primitives/Avatar.d.svelte.ts#ImageOptions
type ImageOptions = Pick<HTMLImgAttributes, 'srcset' | 'sizes' | 'crossorigin' | 'referrerpolicy' | 'loading'>;

// @wolfmcnally/hielo/dist/primitives/Avatar.d.svelte.ts#Owned
type Owned = 'children' | 'class' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-hidden';

// @wolfmcnally/hielo/dist/primitives/Button.d.svelte.ts#Common
type Common = Omit<HTMLButtonAttributes, 'disabled' | 'children' | 'class'> & {
    class?: string | undefined;
    disabled?: boolean | undefined;
    disabledReason?: string | undefined;
    loading?: boolean | undefined;
    loadingDescription?: string | undefined;
    icon?: Snippet | undefined;
    iconAlign?: 'start' | 'end' | undefined;
    fullWidth?: boolean | undefined;
    noWrap?: boolean | undefined;
    narrow?: boolean | undefined;
    element?: HTMLButtonElement | undefined;
};

// @wolfmcnally/hielo/dist/primitives/ButtonGroup.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    ariaLabel: string;
    items: readonly ButtonGroupItem[];
    onItemClick: (id: string, pressed?: boolean) => void;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/primitives/ButtonGroup.d.svelte.ts#ButtonGroupAction
type ButtonGroupAction = IconItem | {
    id: string;
    control: Snippet;
};

// @wolfmcnally/hielo/dist/primitives/ButtonGroup.d.svelte.ts#ButtonGroupItemBase
interface ButtonGroupItemBase {
    id: string;
    text: string;
    disabled?: boolean | undefined;
    disabledReason?: string | undefined;
}

// @wolfmcnally/hielo/dist/primitives/ButtonGroup.d.svelte.ts#IconItem
type IconItem = ButtonGroupItemBase & {
    icon: string;
    shortcut?: string | undefined;
} & ({
    menu?: undefined;
    filePicker?: undefined;
    pressed?: undefined;
    pressedIcon?: undefined;
} | {
    filePicker: {
        accept?: string | undefined;
        multiple?: boolean | undefined;
        onpick: (files: File[]) => void;
    };
    menu?: undefined;
    pressed?: undefined;
    pressedIcon?: undefined;
} | {
    menu: Pick<Extract<ComponentProps<typeof Menu>, {
        items: unknown;
    }>, 'items' | 'onItemClick' | 'onItemFollow'>;
    filePicker?: undefined;
    pressed?: undefined;
    pressedIcon?: undefined;
    shortcut?: undefined;
} | {
    menu?: undefined;
    filePicker?: undefined;
    pressed: boolean;
    pressedIcon?: string | undefined;
});

// @wolfmcnally/hielo/dist/primitives/Checkbox.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    checked?: boolean | undefined;
    indeterminate?: boolean | undefined;
    disabled?: boolean | undefined;
    description?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    class?: string | undefined;
    onchange?: ((checked: boolean) => void) | undefined;
} & ({
    label: string;
    children?: undefined;
} | {
    label?: undefined;
    children: Snippet;
});

// @wolfmcnally/hielo/dist/primitives/Dialog.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    open?: boolean | undefined;
    header: string | Snippet;
    children: Snippet;
    footer?: Snippet | undefined;
    size?: 'small' | 'medium' | 'large' | 'x-large' | 'xx-large' | 'max' | undefined;
    width?: string | undefined;
    height?: string | undefined;
    placement?: 'center' | 'top' | 'bottom' | undefined;
    contentInset?: 'default' | 'none' | undefined;
    closeLabel?: string | undefined;
    closeButton?: false | Snippet<[
        {
            dismiss: () => void;
            label: string;
            disabled: boolean;
            disabledReason: string | undefined;
        }
    ]> | undefined;
    returnFocus?: HTMLElement | null | (() => HTMLElement | null | undefined) | undefined;
    class?: string | undefined;
    dismissDisabledReason?: string | undefined;
    onDismissRequest?: ((request: DismissRequest) => void) | undefined;
    onDismiss?: ((reason: DismissReason) => void) | undefined;
};

// @wolfmcnally/hielo/dist/primitives/EmptyState.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    icon?: string | undefined;
    heading: string;
    headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
    labelledByHeading?: boolean | undefined;
    description?: string | undefined;
    children?: Snippet | undefined;
    action?: Snippet | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/primitives/ErrorState.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    heading?: string | undefined;
    message: string;
    retryLabel?: string | undefined;
    class?: string | undefined;
    onRetry?: (() => void) | undefined;
};

// @wolfmcnally/hielo/dist/primitives/LiveRegion.d.svelte.ts#Props
type Props = {
    class?: string | undefined;
} & ({
    announcer: Announcer;
    children?: never;
    assertive?: never;
    visuallyHidden?: never;
    tag?: never;
} | {
    children: Snippet;
    announcer?: never;
    assertive?: boolean | undefined;
    visuallyHidden?: boolean | undefined;
    tag?: 'div' | 'span' | undefined;
});

// @wolfmcnally/hielo/dist/primitives/LoadingState.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    text?: string | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/primitives/MenuCore.d.svelte.ts#LoadOptions
type LoadOptions = (query: string, signal: AbortSignal) => Promise<MenuEntries>;

// @wolfmcnally/hielo/dist/primitives/MenuCore.d.svelte.ts#MenuEntries
type MenuEntries = readonly (MenuItem | MenuGroup)[];

// @wolfmcnally/hielo/dist/primitives/MenuCore.d.svelte.ts#MenuPrimaryAction
type MenuPrimaryAction = {
    text: string;
    ariaLabel?: string | undefined;
    onClick: () => void;
};

// @wolfmcnally/hielo/dist/primitives/MenuCore.d.svelte.ts#MenuProps
export type MenuProps = {
    label: string;
    ariaLabel?: string | undefined;
    searchable?: boolean | undefined;
    disabled?: boolean | undefined;
    disabledReason?: string | undefined;
    class?: string | undefined;
    returnFocus?: (() => HTMLElement | undefined) | undefined;
    onItemClick: (id: string) => void;
    onItemFollow?: ((item: MenuItem, event: MouseEvent) => void) | undefined;
} & MenuTrigger & ({
    items: MenuEntries;
    loadOptions?: undefined;
} | {
    items?: undefined;
    loadOptions: LoadOptions;
});

// @wolfmcnally/hielo/dist/primitives/MenuCore.d.svelte.ts#MenuTrigger
type MenuTrigger = {
    icon?: undefined;
    swatch?: undefined;
    variant?: 'normal' | 'primary' | undefined;
    primaryAction?: MenuPrimaryAction | undefined;
} | {
    icon: string;
    swatch?: undefined;
    variant?: undefined;
    primaryAction?: undefined;
} | {
    swatch: string | Color | AdaptiveColor;
    icon?: undefined;
    variant?: undefined;
    primaryAction?: undefined;
};

// @wolfmcnally/hielo/dist/primitives/Menubar.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    ariaLabel: string;
    menus: readonly MenubarMenu[];
    onItemClick: (itemId: string, menuId: string) => void;
    onItemFollow?: ((item: MenuItem, event: MouseEvent, menuId: string) => void) | undefined;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/primitives/NavigableGroup.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    ariaLabel: string;
    orientation?: 'horizontal' | 'vertical' | 'both' | undefined;
    getItemKey?: ((control: HTMLElement) => string | number | undefined) | undefined;
    children: Snippet;
    class?: string | undefined;
};

// @wolfmcnally/hielo/dist/primitives/Popover.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    open?: boolean | undefined;
    triggerAriaLabel?: string | undefined;
    header: string;
    children: Snippet;
    dismissButton?: boolean | undefined;
    dismissLabel?: string | undefined;
    placement?: OverlaySide | undefined;
    maxWidth?: string | undefined;
    fixedWidth?: boolean | undefined;
    class?: string | undefined;
} & ({
    triggerText: string;
    trigger?: undefined;
} | {
    triggerText?: undefined;
    trigger: Snippet;
});

// @wolfmcnally/hielo/dist/primitives/SegmentedControl.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    options: readonly SegmentedControlOption[];
    selectedId?: string | undefined;
    class?: string | undefined;
} & ({
    ariaLabel: string;
    ariaLabelledby?: undefined;
} | {
    ariaLabel?: undefined;
    ariaLabelledby: string;
});

// @wolfmcnally/hielo/dist/primitives/StatusIndicator.d.svelte.ts#$$ComponentProps
type $$ComponentProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-hidden' | 'tabindex'> & {
    type: StatusType;
    children: Snippet;
    iconAriaLabel?: string | undefined;
    tone?: StatusTone | undefined;
    truncate?: boolean | undefined;
    class?: string | undefined;
    element?: HTMLSpanElement | undefined;
};

// @wolfmcnally/hielo/dist/primitives/ToggleButton.d.svelte.ts#$$ComponentProps
type $$ComponentProps = ButtonProps & {
    pressed?: boolean | undefined;
    pressedIcon?: Snippet | undefined;
};

// @wolfmcnally/hielo/dist/primitives/Tooltip.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    children: Snippet<[
        TooltipTriggerProps
    ]>;
    disabled?: boolean | undefined;
    placement?: OverlaySide | undefined;
    positioningAnchor?: HTMLElement | undefined;
    onescape?: (() => void) | undefined;
    class?: string | undefined;
} & ({
    text: StringOrIString;
    content?: undefined;
} | {
    text?: undefined;
    content: Snippet;
});

// @wolfmcnally/hielo/dist/primitives/TruncatedText.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    tooltipText?: StringOrIString | undefined;
    class?: string | undefined;
} & ({
    text: StringOrIString;
    children?: undefined;
} | {
    text?: undefined;
    children: Snippet;
});

// @wolfmcnally/hielo/dist/primitives/icon-glyphs.d.ts#IconPaint
export type IconPaint = 'none' | 'currentColor';

// @wolfmcnally/hielo/dist/primitives/icon-glyphs.d.ts#ShapePaint
interface ShapePaint {
    readonly fill?: IconPaint | undefined;
    readonly stroke?: IconPaint | undefined;
    readonly strokeWidth?: number | undefined;
}

// @wolfmcnally/hielo/dist/primitives/menu.d.ts#MenuItemLead
type MenuItemLead = {
    icon?: string;
    swatch?: never;
} | {
    swatch?: string | Color | AdaptiveColor;
    icon?: never;
};

// @wolfmcnally/hielo/dist/table/FilterChips.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/table/FilterChips.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: {
        collection: ResourceCollection<T>;
        properties: readonly FilterProperty[];
        join?: FilterJoin | undefined;
        groupCreation?: boolean | undefined;
        groupPresentation?: "expanded" | "collapsed" | "read-only" | undefined;
        onChange?: FilterChange | undefined;
    };
    exports: {};
    bindings: "join";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/table/FilterChips.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "join";
    exports(): {};
}

// @wolfmcnally/hielo/dist/table/Pagination.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/table/Pagination.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: {
        collection: ResourceCollection<T>;
        label?: string | undefined;
        variant?: "normal" | "compact" | undefined;
        disabled?: boolean | undefined;
        jumpToPage?: {
            inputLabel: string;
            buttonLabel: string;
            invalidMessage: string;
        } | undefined;
        openEnd?: boolean | undefined;
        announcePageChanges?: boolean | undefined;
        onNavigate?: ((page: number) => void) | undefined;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/table/Pagination.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}

// @wolfmcnally/hielo/dist/table/PropertyFilter.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/table/PropertyFilter.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: {
        collection: ResourceCollection<T>;
        properties: readonly FilterProperty[];
        label?: string | undefined;
        placeholder?: string | undefined;
        debounceMs?: number | undefined;
        groupCreation?: boolean | undefined;
        groupPresentation?: ComponentProps<typeof FilterChips<T>>["groupPresentation"];
        operatorControl?: Snippet<[
            {
                readonly property: FilterProperty;
                readonly operators: readonly FilterOperator[];
                readonly selected: FilterOperator | undefined;
                readonly select: (operator: FilterOperator) => void;
            }
        ]> | undefined;
        operandControl?: Snippet<[
            {
                readonly property: FilterProperty;
                readonly operator: FilterOperator;
                readonly text: string;
                readonly options: readonly FilterOption[];
                readonly status: string | undefined;
                readonly retry: (() => void) | undefined;
                readonly loadMore: (() => void) | undefined;
                readonly submit: (value: string | number) => void;
            }
        ]> | undefined;
        actions?: Snippet<[
            {
                readonly canApply: boolean;
                readonly canClear: boolean;
                readonly apply: () => void;
                readonly clear: () => void;
            }
        ]> | undefined;
        statusText?: ((detail: {
            readonly kind: "loading-values" | "loading-more-values" | "load-failed" | "load-more-failed" | "no-matching-values" | "no-property-matches" | "value-count" | "validation" | "unavailable" | "result";
            readonly message: string;
        }) => string) | undefined;
        onChange?: FilterChange | undefined;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/table/PropertyFilter.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: ResourceTableProps<T>;
    exports: {
        focusTarget: () => HTMLElement | undefined;
    };
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#BranchScope
type BranchScope<T> = {
    kind: 'resource';
    parent: ResourceRecord<T>;
} | {
    kind: 'group';
    key: string;
};

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#BranchStatus
interface BranchStatus<T> {
    scope: BranchScope<T>;
    name: string;
    state: 'loading' | 'error' | 'more' | 'empty';
    text: string;
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#CommonProps
interface CommonProps<T> {
    label: string;
    columns: readonly TableColumn<T>[];
    actions?: readonly ResourceAction<T>[] | undefined;
    onAction?: ActionHandler<T> | undefined;
    filters?: readonly FilterProperty[] | undefined;
    showTextSearch?: boolean | undefined;
    groupCreation?: boolean | undefined;
    preferences?: Owned<CollectionPreferences | undefined> | undefined;
    onPreferencesChange?: ((preferences: CollectionPreferences) => void) | undefined;
    pageSizes?: readonly number[] | undefined;
    showWrapLines?: boolean | undefined;
    showStripedRows?: boolean | undefined;
    showStickyColumns?: boolean | undefined;
    paginationOpenEnd?: boolean | undefined;
    paginationJumpToPage?: ComponentProps<typeof Pagination<T>>['jumpToPage'];
    multiSort?: boolean | 'menu' | undefined;
    keyboardNavigation?: boolean | undefined;
    hierarchical?: boolean | undefined;
    rowLabel?: ((record: ResourceRecord<T>) => string) | undefined;
    rowActivation?: {
        label: (record: ResourceRecord<T>) => string;
        onActivate: (record: ResourceRecord<T>) => void;
    } | undefined;
    rowDisabledReason?: ((record: ResourceRecord<T>) => string | undefined) | undefined;
    maxHeight?: string | undefined;
    virtualization?: Virtualization | undefined;
    bodyRowSpan?: ((record: ResourceRecord<T>, column: string) => number | undefined) | undefined;
    stickyHeader?: boolean | undefined;
    stickyHeaderOffset?: string | undefined;
    stickyColumns?: StickyColumns | undefined;
    columnGroups?: readonly ColumnGroup[] | undefined;
    rearrange?: Rearrange<T> | undefined;
    empty?: Snippet | undefined;
    error?: Snippet<[
        unknown,
        () => void
    ]> | undefined;
    toolbar?: Snippet | undefined;
    branchStatus?: Snippet<[
        BranchStatus<T>
    ]> | undefined;
    loading?: Snippet<[
        string
    ]> | undefined;
    rootStatusText?: ((detail: RootStatus) => string) | undefined;
    rootError?: Snippet<[
        RootErrorStatus
    ]> | undefined;
    rootCount?: Snippet<[
        RootCount
    ]> | undefined;
    resultAnnouncement?: ((detail: ResultAnnouncement) => string) | undefined;
    remoteGroup?: {
        key: string;
        label: string;
        previewLimit?: number;
        action?: {
            key: string;
            label: string;
        };
    } | undefined;
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#ControllerOptions
interface ControllerOptions {
    selection?: Partial<SelectionPolicy> | undefined;
    query?: Owned<CollectionQuery> | undefined;
    selected?: Owned<SelectionState> | undefined;
    onQueryChange?: ((query: CollectionQuery) => void) | undefined;
    onSelectionChange?: ((selection: SelectionState) => void) | undefined;
    expanded?: Owned<ReadonlySet<ResourceId>> | undefined;
    onExpansionChange?: ((expanded: ReadonlySet<ResourceId>) => void) | undefined;
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#RootCount
interface RootCount {
    kind: 'groups' | 'matches' | 'resources';
    count: number;
    text: string;
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#RootErrorStatus
interface RootErrorStatus {
    state: Exclude<RootStatus['state'], 'loading'>;
    text: string;
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#RootStatus
interface RootStatus {
    state: 'loading' | 'load-error' | 'refresh-error';
    text: string;
}

// @wolfmcnally/hielo/dist/table/ResourceTable.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {
        focusTarget: () => HTMLElement | undefined;
    };
}

// @wolfmcnally/hielo/dist/table/TablePreferences.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/table/TablePreferences.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: {
        collection: ResourceCollection<T>;
        columns: readonly TableColumn<T>[];
        columnGroups?: readonly ColumnGroup[] | undefined;
        preferences: CollectionPreferences | undefined;
        pageSizes?: readonly number[] | undefined;
        itemsLabel?: string | undefined;
        showWrapLines?: boolean | undefined;
        showStripedRows?: boolean | undefined;
        stickyColumnChoices?: {
            defaults?: StickyColumns | undefined;
            selection?: boolean;
            actions?: boolean;
        } | undefined;
        customPreference?: Snippet | undefined;
        onConfirm?: ((draft: CollectionPreferences) => CollectionPreferences | false) | undefined;
        onCancel?: (() => void) | undefined;
        onPreferencesChange: (preferences: CollectionPreferences) => void;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/table/TablePreferences.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}

// @wolfmcnally/hielo/dist/table/TextFilter.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/table/TextFilter.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: {
        collection: ResourceCollection<T>;
        label?: string | undefined;
        placeholder?: string | undefined;
        clearLabel?: string | undefined;
        debounceMs?: number | undefined;
        disabled?: boolean | undefined;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/table/TextFilter.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}

// @wolfmcnally/hielo/dist/table/base/TableBody.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    class?: string | undefined;
    style?: string | undefined;
    children: Snippet;
};

// @wolfmcnally/hielo/dist/table/base/TableBodyCell.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    align?: 'start' | 'end' | undefined;
    padding?: 'normal' | 'none' | undefined;
    columnIndex?: number | undefined;
    colspan?: number | undefined;
    rowspan?: number | undefined;
    headers?: string | undefined;
    sticky?: StickyPlace | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
} & ({
    column?: string | undefined;
    kind?: undefined;
} | {
    kind: string;
    column?: undefined;
});

// @wolfmcnally/hielo/dist/table/base/TableHead.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    children: Snippet;
};

// @wolfmcnally/hielo/dist/table/base/TableHeaderCell.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    sort?: 'ascending' | 'descending' | undefined;
    align?: 'start' | 'end' | undefined;
    padding?: 'normal' | 'none' | undefined;
    sticky?: StickyPlace | undefined;
    columnIndex?: number | undefined;
    colspan?: number | undefined;
    rowspan?: number | undefined;
    id?: string | undefined;
    headers?: string | undefined;
    group?: boolean | undefined;
    ariaLabel?: string | undefined;
    ariaLabelledby?: string | undefined;
    describedBy?: string | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
} & ({
    column?: string | undefined;
    kind?: undefined;
} | {
    kind: string;
    column?: undefined;
});

// @wolfmcnally/hielo/dist/table/base/TableRoot.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    label: string;
    grid?: boolean | undefined;
    treegrid?: boolean | undefined;
    onExpandChange?: ((key: string, expanded: boolean) => void) | undefined;
    onRowSelect?: ((key: string, intent: {
        readonly range: boolean;
    }) => void) | undefined;
    rowCount?: number | undefined;
    columnCount?: number | undefined;
    multiselectable?: boolean | undefined;
    busy?: boolean | undefined;
    description?: string | undefined;
    describedBy?: string | undefined;
    fixedLayout?: boolean | undefined;
    stickyHeader?: boolean | undefined;
    stickyHeaderOffset?: string | undefined;
    maxHeight?: string | undefined;
    density?: 'comfortable' | 'compact' | undefined;
    region?: HTMLElement | undefined;
    children: Snippet;
};

// @wolfmcnally/hielo/dist/table/base/TableRow.d.svelte.ts#$$ComponentProps
type $$ComponentProps = {
    key?: string | undefined;
    kind?: string | undefined;
    rowIndex?: number | undefined;
    selected?: boolean | undefined;
    stale?: boolean | undefined;
    shaded?: boolean | undefined;
    level?: number | undefined;
    positionInSet?: number | undefined;
    setSize?: number | undefined;
    expanded?: boolean | undefined;
    ariaLabel?: string | undefined;
    ariaLabelledby?: string | undefined;
    describedBy?: string | undefined;
    class?: string | undefined;
    style?: string | undefined;
    children: Snippet;
};

// @wolfmcnally/hielo/dist/table/columns.d.ts#ColumnGroup
export interface ColumnGroup {
    readonly id: string;
    readonly header: string;
    readonly parent?: string | undefined;
}

// @wolfmcnally/hielo/dist/table/columns.d.ts#StickyColumns
export interface StickyColumns {
    readonly first?: number | undefined;
    readonly last?: number | undefined;
}

// @wolfmcnally/hielo/dist/table/filter-properties.d.ts#FilterChange
export type FilterChange = (describe: () => string, filter: FilterExpression | undefined) => void;

// @wolfmcnally/hielo/dist/table/filter-properties.d.ts#FilterOperator
export type FilterOperator = FilterChip['operator'];

// @wolfmcnally/hielo/dist/tree/MoveDialog.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/tree/MoveDialog.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: {
        open?: boolean | undefined;
        label?: string | undefined;
        records: readonly ResourceRecord<T>[];
        source?: ResourceSource<T> | undefined;
        ids: readonly ResourceId[];
        initialDestination?: ResourceId | readonly ResourceId[] | null | undefined;
        itemLabel: (record: ResourceRecord<T>) => string;
        isDestination: (record: ResourceRecord<T>) => boolean;
        canMove?: ((ids: readonly ResourceId[], target: ResourceId | null) => true | string) | undefined;
        onMove: (ids: readonly ResourceId[], target: ResourceId | null) => void;
        onDismiss?: (() => void) | undefined;
        returnFocus?: (() => HTMLElement | null | undefined) | undefined;
    };
    exports: {};
    bindings: "open";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/tree/MoveDialog.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "open";
    exports(): {};
}

// @wolfmcnally/hielo/dist/tree/ResourceTree.d.svelte.ts#$$IsomorphicComponent
interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}

// @wolfmcnally/hielo/dist/tree/ResourceTree.d.svelte.ts#$$render
declare function $$render<T>(): {
    props: ResourceTreeProps<T>;
    exports: {
        startCreate: (parent?: ResourceId | null) => boolean;
    };
    bindings: "";
    slots: {};
    events: {};
};

// @wolfmcnally/hielo/dist/tree/ResourceTree.d.svelte.ts#__sveltets_Render
declare class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {
        startCreate: (parent?: ResourceId | null) => boolean;
    };
}

// @wolfmcnally/hielo/dist/tree/TreeBody.d.svelte.ts#CommonProps
interface CommonProps<T> {
    label: string;
    itemLabel: (record: ResourceRecord<T>) => string;
    branchConnectors?: boolean | undefined;
    disclosureGlyph?: Snippet<[
        expanded: boolean
    ]> | undefined;
    icon?: Snippet<[
        CollectionRow<T>
    ]> | undefined;
    detail?: Snippet<[
        CollectionRow<T>
    ]> | undefined;
    controls?: Snippet<[
        CollectionRow<T>
    ]> | undefined;
    itemDisabledReason?: ((record: ResourceRecord<T>) => string | undefined) | undefined;
    onActivate?: ((record: ResourceRecord<T>) => void) | undefined;
    actions?: readonly ResourceAction<T>[] | undefined;
    onAction?: ActionHandler<T> | undefined;
    rename?: TreeRename<T> | undefined;
    create?: TreeCreate | undefined;
    empty?: Snippet | undefined;
    error?: Snippet<[
        unknown,
        () => void
    ]> | undefined;
    virtualization?: Virtualization | undefined;
    rearrange?: Rearrange<T> | undefined;
}

// @wolfmcnally/hielo/dist/tree/TreeBody.d.svelte.ts#ControllerOptions
interface ControllerOptions {
    selection?: Partial<SelectionPolicy> | undefined;
    query?: Owned<CollectionQuery> | undefined;
    selected?: Owned<SelectionState> | undefined;
    expanded?: Owned<ReadonlySet<ResourceId>> | undefined;
    onQueryChange?: ((query: CollectionQuery) => void) | undefined;
    onSelectionChange?: ((selection: SelectionState) => void) | undefined;
    onExpansionChange?: ((expanded: ReadonlySet<ResourceId>) => void) | undefined;
}

// @wolfmcnally/hielo/dist/tree/TreeBody.d.svelte.ts#SelectionOptions
type SelectionOptions = 'selection' | 'selected' | 'onSelectionChange';

// @wolfmcnally/hielo/dist/tree/TreeBody.d.svelte.ts#TreeChecks
interface TreeChecks {
    checked: ReadonlySet<ResourceId>;
    onChange: (checked: ReadonlySet<ResourceId>) => void;
}

// @wolfmcnally/hielo/dist/views/collection-announcements.svelte.d.ts#ResultAnnouncement
export interface ResultAnnouncement {
    readonly reason: 'filter' | 'page';
    readonly matchingCount: number | undefined;
    readonly shownCount: number;
    readonly page: number | undefined;
    readonly text: string;
}
```

## `@wolfmcnally/hielo/state`

```ts
// ChoicePage: interface (type-only export)
export interface ChoicePage {
    readonly options: readonly ChoiceEntry[];
    readonly nextCursor?: string;
}

// ChoiceRequest: interface (type-only export)
export interface ChoiceRequest {
    readonly text: string;
    readonly cursor?: string;
    readonly limit: number;
}

// ChoiceRequestController: interface (type-only export)
export interface ChoiceRequestController {
    readonly state: ChoiceRequestState;
    subscribe(listener: (state: ChoiceRequestState) => void): () => void;
    setQuery(text: string): void;
    refresh(): void;
    loadMore(): void;
    dispose(): void;
}

// ChoiceRequestOptions: interface (type-only export)
export interface ChoiceRequestOptions {
    readonly load: (request: ChoiceRequest, signal: AbortSignalLike) => Promise<ChoicePage>;
    readonly createAbortHandle: () => AbortHandle;
    readonly limit: number;
    readonly initialText?: string;
    readonly deduplicateValues?: boolean;
}

// ChoiceRequestState: interface (type-only export)
export interface ChoiceRequestState extends ChoicePage {
    readonly text: string;
    readonly status: 'idle' | 'loading' | 'ready' | 'loading-more' | 'error' | 'load-more-error';
    readonly error?: unknown;
}

// CollectionCounts: interface (type-only export)
export interface CollectionCounts {
    readonly rootCount?: number;
    readonly pageCount?: number;
    readonly matchingCount?: number;
    readonly matchingGroupCount?: number;
    readonly totalCount?: number;
}

// CollectionDisplayRow: type (type-only export)
export type CollectionDisplayRow<T> = {
    readonly kind: 'group';
    readonly key: `#classification:${string}`;
    readonly groupKey: string;
} | {
    readonly kind: 'resource';
    readonly key: `=${ResourceId}`;
    readonly row: CollectionRow<T>;
};

// CollectionRow: interface (type-only export)
export interface CollectionRow<T> extends ProjectedRow<T> {
    readonly stale: boolean;
    readonly children?: TargetState<T>;
}

// ExpandAllOptions: interface (type-only export)
export interface ExpandAllOptions {
    readonly maxRows?: number;
    readonly maxLoads?: number;
}

// ExpandAllResult: interface (type-only export)
export interface ExpandAllResult {
    readonly added: number;
    readonly rows: number;
    readonly loads: number;
    readonly stopped: 'rows' | 'loads' | undefined;
    readonly refused?: 'searching';
}

// GroupedCollection: interface (type-only export)
export interface GroupedCollection<T> {
    readonly state: GroupedCoordinatorState<T>;
    toggle(key: ResourceGroupKey): void;
    loadMore(key: ResourceGroupKey): void;
    retry(key: ResourceGroupKey): void;
}

// LocalData: interface (type-only export)
export interface LocalData<T> {
    readonly records: () => readonly ResourceRecord<T>[];
    readonly access: FilterAccess<T>;
    readonly columns: Readonly<Record<string, SortColumn<T>>>;
    readonly classify?: (record: ResourceRecord<T>) => string;
}

// Owned: type (type-only export)
export type Owned<V> = {
    readonly initial: V;
} | {
    readonly value: () => V;
};

// PageFrontier: interface (type-only export)
export interface PageFrontier {
    readonly confirmed: number;
    readonly exhausted: boolean;
}

// RemoteGroupAction: type (type-only export)
export type RemoteGroupAction = {
    readonly status: 'confirmation' | 'pending';
    readonly actionKey: string;
    readonly groupKey: ResourceGroupKey;
    readonly ids: readonly ResourceId[];
} | {
    readonly status: 'result';
    readonly actionKey: string;
    readonly groupKey: ResourceGroupKey;
    readonly result: GroupActionExecutionResult;
};

// RemoteGroupPreview: type (type-only export)
export type RemoteGroupPreview = {
    readonly status: 'pending';
} | {
    readonly status: 'error';
    readonly error: unknown;
} | GroupSelectionPreview;

// RemoteGroupSelection: type (type-only export)
export type RemoteGroupSelection = Pick<GroupSelectionPreviewRequest, 'groupKey' | 'scope' | 'excludedIds'>;

// ResourceCollection: interface (type-only export)
export interface ResourceCollection<T> {
    readonly kind: 'local' | 'remote';
    readonly policy: SelectionPolicy;
    readonly rows: readonly CollectionRow<T>[];
    readonly displayRows: readonly CollectionDisplayRow<T>[];
    readonly grouped?: GroupedCollection<T>;
    readonly query: CollectionQuery;
    readonly selection: SelectionState;
    readonly canPreviewGroupSelection: boolean;
    readonly groupSelection: RemoteGroupSelection | undefined;
    readonly groupPreview: RemoteGroupPreview | undefined;
    readonly canExecuteGroupAction: boolean;
    readonly canRequestGroupAction: boolean;
    readonly groupAction: RemoteGroupAction | undefined;
    readonly pageGroups: readonly (ClassifiedPageSelection & {
        readonly key: string;
    })[];
    readonly expanded: ReadonlySet<ResourceId>;
    readonly status: 'idle' | 'loading' | 'loaded' | 'error';
    readonly error: unknown;
    readonly stale: boolean;
    readonly counts: CollectionCounts;
    readonly viewRevision: number;
    readonly capabilities: SourceCapabilities;
    readonly canNextPage: boolean;
    readonly canPreviousPage: boolean;
    readonly pageIndex: number | undefined;
    readonly pageFrontier: PageFrontier | undefined;
    setQuery(query: CollectionQuery): void;
    nextPage(): void;
    previousPage(): void;
    goToPage(index: number): void;
    isDisabled(id: ResourceId): boolean;
    record(id: ResourceId): ResourceRecord<T> | undefined;
    loadedRecords(): readonly ResourceRecord<T>[];
    currentRecords(): readonly ResourceRecord<T>[];
    select(id: ResourceId): void;
    deselect(id: ResourceId): void;
    selectAll(): void;
    selectRange(target: ResourceId): void;
    selectPage(): void;
    deselectPage(): void;
    togglePageGroup(key: string): void;
    clearSelection(): void;
    selectWholeGroup(groupKey: string): void;
    excludeGroupMember(id: ResourceId): void;
    clearGroupSelection(): void;
    previewSelectedGroup(limit: number): Promise<void>;
    requestGroupAction(actionKey: string): void;
    cancelGroupAction(): void;
    confirmGroupAction(): Promise<void>;
    expand(id: ResourceId): void;
    collapse(id: ResourceId): void;
    toggle(id: ResourceId): void;
    expandAll(options?: ExpandAllOptions): ExpandAllResult;
    expandSiblings(id: ResourceId, options?: ExpandAllOptions): ExpandAllResult;
    collapseAll(): void;
    reload(): void;
    invalidate(id?: ResourceId): void;
    retry(id?: ResourceId): void;
    loadMore(id: ResourceId): void;
    connect(): () => void;
}

// ResourceCollectionOptions: type (type-only export)
export type ResourceCollectionOptions<T> = CommonOptions & ({
    readonly local: LocalData<T>;
} | {
    readonly source: ResourceSource<T>;
    readonly grouped?: boolean;
    readonly childPageSize?: number;
    readonly createAbortHandle?: () => AbortHandle;
});

// createChoiceRequests: function
export declare function createChoiceRequests({ load, createAbortHandle, limit, initialText, deduplicateValues, }: ChoiceRequestOptions): ChoiceRequestController;

// createResourceCollection: function
export declare function createResourceCollection<T>(options: ResourceCollectionOptions<T>): ResourceCollection<T>;
```

Unexported types they use:

```ts
// @wolfmcnally/hielo/dist/state/collection.svelte.d.ts#CommonOptions
interface CommonOptions {
    readonly selection?: Partial<SelectionPolicy>;
    readonly isDisabled?: (id: ResourceId) => boolean;
    readonly query?: Owned<CollectionQuery>;
    readonly selected?: Owned<SelectionState>;
    readonly groupSelection?: Owned<RemoteGroupSelection | undefined>;
    readonly expanded?: Owned<ReadonlySet<ResourceId>>;
    readonly onQueryChange?: (query: CollectionQuery) => void;
    readonly onSelectionChange?: (selection: SelectionState) => void;
    readonly onGroupSelectionChange?: (selection: RemoteGroupSelection | undefined) => void;
    readonly onExpansionChange?: (expanded: ReadonlySet<ResourceId>) => void;
}
```

## `@wolfmcnally/hielo/theme.css`

A stylesheet, imported for its side effect.

## `@wolfmcnally/hielo/layout.css`

A stylesheet, imported for its side effect.

## `@wolfmcnally/hielo/locale/ar-SA`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/de-DE`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/es-ES`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/fr-FR`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/he-IL`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/hi-IN`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/ja-JP`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/ko-KR`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/ru-RU`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/th-TH`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo/locale/zh-CN`

```ts
// default: constant
declare const messages: HieloMessages;
```

## `@wolfmcnally/hielo-core`

```ts
// AbortHandle: interface (type-only export)
export interface AbortHandle {
    readonly signal: AbortSignalLike;
    abort(reason?: unknown): void;
}

// AbortSignalLike: interface (type-only export)
export interface AbortSignalLike {
    readonly aborted: boolean;
    readonly reason: unknown;
    addEventListener(type: 'abort', listener: () => void): void;
    removeEventListener(type: 'abort', listener: () => void): void;
}

// ChipValueKind: type (type-only export)
export type ChipValueKind = 'text' | 'number' | 'option';

// ClassifiedPageSelection: interface (type-only export)
export interface ClassifiedPageSelection {
    readonly eligibleCount: number;
    readonly selectedCount: number;
    readonly checked: boolean;
    readonly indeterminate: boolean;
    readonly disabled: boolean;
}

// CollectionPage: interface (type-only export)
export interface CollectionPage<T> {
    readonly items: readonly ResourceRecord<T>[];
    readonly nextCursor?: string;
    readonly totalCount?: number;
    readonly matchingCount?: number;
}

// CollectionPreferences: interface (type-only export)
export interface CollectionPreferences {
    readonly version: 1;
    readonly pageSize?: number;
    readonly density?: 'comfortable' | 'compact';
    readonly wrapLines?: boolean;
    readonly stripedRows?: boolean;
    readonly stickyColumns?: {
        readonly first: number;
        readonly last: number;
    };
    readonly columns?: readonly ColumnPreference[];
    readonly sort?: readonly SortRule[];
}

// CollectionQuery: interface (type-only export)
export interface CollectionQuery {
    readonly text?: string;
    readonly filter?: FilterExpression;
    readonly sort?: readonly SortRule[];
    readonly page?: PageRequest;
}

// ColumnPreference: interface (type-only export)
export interface ColumnPreference {
    readonly id: string;
    readonly visible: boolean;
    readonly width?: number;
}

// ComparisonGroupCreation: type (type-only export)
export type ComparisonGroupCreation = ProposedGroupedComparison | GroupedComparisonRefusal;

// ComparisonGroupRemoval: type (type-only export)
export type ComparisonGroupRemoval = GroupedComparisonRemoval;

// ComparisonSubgroup: interface (type-only export)
export interface ComparisonSubgroup {
    readonly kind: 'group';
    readonly path: GroupedComparisonPath;
    readonly join: FilterJoin;
    readonly entries: GroupedComparisonProjection['entries'];
}

// CoordinatorState: interface (type-only export)
export interface CoordinatorState<T> {
    readonly query: CollectionQuery;
    readonly connected: boolean;
    readonly roots: TargetState<T>;
    readonly children: ReadonlyMap<ResourceId, TargetState<T>>;
    readonly revision: number;
}

// CursorPages: interface (type-only export)
export interface CursorPages {
    readonly cursors: readonly (string | undefined)[];
    readonly index: number;
}

// DEFAULT_SELECTION_POLICY: constant
export declare const DEFAULT_SELECTION_POLICY: SelectionPolicy;

// EMPTY_SELECTION: constant
export declare const EMPTY_SELECTION: SelectionState;

// ExpansionNode: interface (type-only export)
export interface ExpansionNode {
    readonly id: ResourceId;
    readonly children: readonly ResourceId[] | undefined;
    readonly needsLoad: boolean;
    readonly expandable: boolean;
    readonly stateRows?: number;
}

// ExpansionPlan: interface (type-only export)
export interface ExpansionPlan {
    readonly expanded: ReadonlySet<ResourceId>;
    readonly added: number;
    readonly rows: number;
    readonly loads: number;
    readonly stopped: 'rows' | 'loads' | undefined;
}

// ExpansionPlanOptions: interface (type-only export)
export interface ExpansionPlanOptions {
    readonly roots: readonly ResourceId[];
    readonly scope: 'all' | {
        readonly siblingsOf: ResourceId;
    };
    readonly maxRows: number;
    readonly maxLoads: number;
}

// FIRST_CURSOR_PAGE: constant
export declare const FIRST_CURSOR_PAGE: CursorPages;

// FilterAccess: interface (type-only export)
export interface FilterAccess<T> {
    readonly searchable: (value: T) => readonly string[];
    readonly property: (value: T, property: string) => unknown;
}

// FilterChip: interface (type-only export)
export interface FilterChip {
    readonly property: string;
    readonly operator: Compare['operator'];
    readonly value: string | number;
}

// FilterExpression: type (type-only export)
export type FilterExpression = {
    readonly kind: 'and' | 'or';
    readonly operands: readonly FilterExpression[];
} | {
    readonly kind: 'not';
    readonly operand: FilterExpression;
} | {
    readonly kind: 'text';
    readonly text: string;
} | {
    readonly kind: 'compare';
    readonly property: string;
    readonly operator: '=' | '!=' | '<' | '<=' | '>' | '>=' | 'contains';
    readonly value: string | number | boolean | null;
};

// FilterExpressionAddress: interface (type-only export)
export interface FilterExpressionAddress {
    readonly basis: FilterExpression;
    readonly path: FilterExpressionPath;
}

// FilterExpressionEdit: type (type-only export)
export type FilterExpressionEdit = {
    readonly status: 'proposed';
    readonly filter: FilterExpression;
} | {
    readonly status: 'stale' | 'invalid-path' | 'unchanged';
};

// FilterExpressionPath: type (type-only export)
export type FilterExpressionPath = readonly (number | 'operand')[];

// FilterJoin: type (type-only export)
export type FilterJoin = 'and' | 'or';

// FilterTokens: interface (type-only export)
export interface FilterTokens {
    readonly join: FilterJoin;
    readonly chips: FilterChip[];
}

// GridCell: interface (type-only export)
export interface GridCell {
    readonly row: number;
    readonly column: number;
}

// GridKeyOptions: interface (type-only export)
export interface GridKeyOptions extends GridCell {
    readonly key: string;
    readonly ctrl: boolean;
    readonly rows: number;
    readonly columns: number;
    readonly pageRows: number;
}

// GroupActionExecution: type (type-only export)
export type GroupActionExecution = {
    readonly status: 'applied';
    readonly snapshot: string;
    readonly ids: readonly ResourceId[];
} | Exclude<GroupActionRevalidation, {
    readonly status: 'confirmed';
}>;

// GroupActionExecutionResult: type (type-only export)
export type GroupActionExecutionResult = GroupActionExecution | {
    readonly status: 'not-dispatched';
    readonly reason: 'aborted' | 'stale' | 'not-confirmed' | 'unavailable';
} | {
    readonly status: 'outcome-unknown';
    readonly reason: 'retired' | 'transport' | 'invalid-receipt';
};

// GroupActionRevalidation: type (type-only export)
export type GroupActionRevalidation = {
    readonly status: 'confirmed';
    readonly snapshot: string;
    readonly ids: readonly ResourceId[];
} | {
    readonly status: 'changed' | 'expired' | 'forbidden' | 'unavailable';
};

// GroupActionRevalidationInput: interface (type-only export)
export interface GroupActionRevalidationInput {
    readonly actionKey: string;
    readonly accepted: Pick<GroupActionRevalidationRequest, 'groupKey' | 'scope' | 'snapshot' | 'excludedIds'>;
    readonly confirmation: {
        readonly actionKey: string;
        readonly request: GroupSelectionPreviewRequest;
        readonly preview: GroupSelectionPreview;
    };
    readonly isCurrent: () => boolean;
}

// GroupActionRevalidationRequest: interface (type-only export)
export interface GroupActionRevalidationRequest extends Pick<GroupSelectionPreviewRequest, 'groupKey' | 'scope' | 'excludedIds'> {
    readonly actionKey: string;
    readonly snapshot: string;
    readonly confirmedIds: readonly ResourceId[];
}

// GroupActionRevalidationResult: type (type-only export)
export type GroupActionRevalidationResult = GroupActionRevalidation | {
    readonly status: 'not-confirmed' | 'stale';
};

// GroupSelectionPreview: type (type-only export)
export type GroupSelectionPreview = {
    readonly status: 'available';
    readonly snapshot: string;
    readonly ids: readonly ResourceId[];
    readonly exhaustive: boolean;
    readonly exactCount?: number;
} | {
    readonly status: 'unavailable' | 'expired';
};

// GroupSelectionPreviewRequest: interface (type-only export)
export interface GroupSelectionPreviewRequest {
    readonly groupKey: ResourceGroupKey;
    readonly scope: Pick<CollectionQuery, 'text' | 'filter'>;
    readonly excludedIds: readonly ResourceId[];
    readonly limit: number;
    readonly snapshot?: string;
}

// GroupedChildState: interface (type-only export)
export interface GroupedChildState<T> {
    readonly status: LoadStatus;
    readonly listing?: LoadedGroupChildren<T>;
    readonly error?: unknown;
}

// GroupedComparison: interface (type-only export)
export interface GroupedComparison {
    readonly kind: 'comparison';
    readonly path: GroupedComparisonPath;
    readonly chip: FilterChip;
}

// GroupedComparisonEdit: type (type-only export)
export type GroupedComparisonEdit = ProposedGroupedComparison | GroupedComparisonRefusal | {
    readonly status: 'unchanged';
};

// GroupedComparisonPath: type (type-only export)
export type GroupedComparisonPath = readonly [
    number,
    ...number[]
];

// GroupedComparisonProjection: interface (type-only export)
export interface GroupedComparisonProjection {
    readonly basis: ComparisonGroup;
    readonly join: FilterJoin;
    readonly entries: readonly (GroupedComparison | ComparisonSubgroup)[];
}

// GroupedComparisonRemoval: type (type-only export)
export type GroupedComparisonRemoval = ProposedGroupedComparison | GroupedComparisonRefusal | {
    readonly status: 'would-empty-root' | 'would-empty-group';
};

// GroupedCoordinatorState: interface (type-only export)
export interface GroupedCoordinatorState<T> {
    readonly query: CollectionQuery;
    readonly connected: boolean;
    readonly revision: number;
    readonly root?: LoadedGroupPage;
    readonly rootStatus: LoadStatus | 'expired';
    readonly rootError?: unknown;
    readonly children: ReadonlyMap<ResourceGroupKey, GroupedChildState<T>>;
    readonly expanded: ReadonlySet<ResourceGroupKey>;
    readonly rows: readonly ProjectedGroupRow<T>[];
}

// GroupedProjectionInput: interface (type-only export)
export interface GroupedProjectionInput<T> {
    readonly query: CollectionQuery;
    readonly root: LoadedGroupPage;
    readonly children: ReadonlyMap<ResourceGroupKey, LoadedGroupChildren<T>>;
    readonly expanded: ReadonlySet<ResourceGroupKey>;
}

// GroupedRequestCoordinator: interface (type-only export)
export interface GroupedRequestCoordinator<T> {
    readonly state: GroupedCoordinatorState<T>;
    subscribe(listener: (state: GroupedCoordinatorState<T>) => void): () => void;
    setQuery(query: CollectionQuery): void;
    setExpanded(expanded: ReadonlySet<ResourceGroupKey>): void;
    loadMore(groupKey: ResourceGroupKey): void;
    retryGroup(groupKey: ResourceGroupKey): void;
    reload(): void;
    resume(): void;
    suspend(): void;
    dispose(): void;
}

// GroupedRequestCoordinatorOptions: interface (type-only export)
export interface GroupedRequestCoordinatorOptions<T> {
    readonly source: GroupedResourceSource<T>;
    readonly capabilities: SourceCapabilities;
    readonly createAbortHandle: () => AbortHandle;
    readonly query?: CollectionQuery;
}

// GroupedResourceSource: interface (type-only export)
export interface GroupedResourceSource<T> {
    loadGroupPage(query: CollectionQuery, signal: AbortSignalLike): Promise<ResourceGroupPage>;
    loadGroupChildren(request: ResourceGroupChildrenRequest, signal: AbortSignalLike): Promise<ResourceGroupChildrenResult<T>>;
}

// HierarchyPosition: interface (type-only export)
export interface HierarchyPosition {
    readonly level: number;
    readonly positionInSet: number;
    readonly setSize: number;
}

// HierarchyViolation: type (type-only export)
export type HierarchyViolation = {
    readonly kind: 'invalid-record';
    readonly index: number;
} | {
    readonly kind: 'duplicate-id';
    readonly id: ResourceId;
    readonly count: number;
} | {
    readonly kind: 'missing-parent';
    readonly id: ResourceId;
    readonly parentId: ResourceId;
} | {
    readonly kind: 'cycle';
    readonly ids: readonly ResourceId[];
} | {
    readonly kind: 'children-contradiction';
    readonly id: ResourceId;
};

// InvalidCollectionError: class
export declare class InvalidCollectionError extends Error {
    readonly violations: readonly HierarchyViolation[];
    constructor(violations: readonly HierarchyViolation[]);
}

// LoadStatus: type (type-only export)
export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

// LoadedGroupChildren: interface (type-only export)
export interface LoadedGroupChildren<T> extends ResourceGroupChildrenPage<T> {
    readonly groupKey: ResourceGroupKey;
    readonly parentGroupKey?: ResourceGroupKey;
    readonly query: CollectionQuery;
    readonly snapshot: string;
}

// LoadedGroupPage: interface (type-only export)
export interface LoadedGroupPage extends ResourceGroupPage {
    readonly query: CollectionQuery;
}

// MoveIndex: interface (type-only export)
export interface MoveIndex {
    validateMove(ids: readonly ResourceId[], target: ResourceId | null): MoveRefusal | undefined;
    validatePlacement(id: ResourceId, placement: Placement, order: readonly ResourceId[]): MoveRefusal | undefined;
}

// MoveRefusal: type (type-only export)
export type MoveRefusal = {
    readonly kind: 'unknown-resource';
    readonly id: ResourceId;
} | {
    readonly kind: 'unknown-target';
} | {
    readonly kind: 'into-self';
} | {
    readonly kind: 'into-descendant';
    readonly id: ResourceId;
} | {
    readonly kind: 'no-change';
} | {
    readonly kind: 'other-parent';
} | {
    readonly kind: 'invalid-anchor';
} | {
    readonly kind: 'unverifiable';
};

// PageControl: type (type-only export)
export type PageControl = {
    readonly kind: 'page';
    readonly index: number;
} | {
    readonly kind: 'gap';
};

// PageKind: type (type-only export)
export type PageKind = 'offset' | 'cursor';

// PageRequest: type (type-only export)
export type PageRequest = {
    readonly kind: 'offset';
    readonly index: number;
    readonly size: number;
} | {
    readonly kind: 'cursor';
    readonly cursor?: string;
    readonly size: number;
};

// Placement: interface (type-only export)
export interface Placement {
    readonly parent: ResourceId | null;
    readonly before: ResourceId | null;
}

// PositionOptions: interface (type-only export)
export interface PositionOptions {
    readonly rootOffset?: number;
    readonly rootTotal?: number | 'unknown';
}

// PositionedItem: interface (type-only export)
export interface PositionedItem {
    readonly depth: number;
    readonly continuation?: boolean;
}

// PreferencesResult: type (type-only export)
export type PreferencesResult = {
    readonly ok: true;
    readonly value: CollectionPreferences;
} | {
    readonly ok: false;
    readonly errors: readonly string[];
};

// ProjectedGroupRow: type (type-only export)
export type ProjectedGroupRow<T> = {
    readonly depth: number;
    readonly parentGroupKey?: ResourceGroupKey;
} & ((Extract<ResourceGroupItem<T>, {
    kind: 'group';
}> & {
    readonly key: `#classification:${ResourceGroupKey}`;
    readonly expanded: boolean;
    readonly childListing: 'empty' | 'unloaded' | 'partial' | 'loaded';
}) | (Extract<ResourceGroupItem<T>, {
    kind: 'resource';
}> & {
    readonly key: `=${ResourceId}`;
}));

// ProjectedRow: interface (type-only export)
export interface ProjectedRow<T> {
    readonly record: ResourceRecord<T>;
    readonly depth: number;
    readonly context: boolean;
    readonly expandable: boolean;
    readonly expanded: boolean;
}

// Projection: interface (type-only export)
export interface Projection<T> {
    readonly rows: readonly ProjectedRow<T>[];
    readonly rootCount: number;
    readonly matchingCount: number;
    readonly matchingIds: readonly ResourceId[];
    readonly pageCount: number;
    readonly pageIndex: number;
}

// ProjectionInput: interface (type-only export)
export interface ProjectionInput<T> {
    readonly records: readonly ResourceRecord<T>[];
    readonly query: CollectionQuery;
    readonly expanded: ReadonlySet<ResourceId>;
    readonly access: FilterAccess<T>;
    readonly columns: Readonly<Record<string, SortColumn<T>>>;
}

// RequestCoordinator: interface (type-only export)
export interface RequestCoordinator<T> {
    readonly state: CoordinatorState<T>;
    subscribe(listener: (state: CoordinatorState<T>) => void): () => void;
    setQuery(query: CollectionQuery): void;
    loadChildren(parentId: ResourceId): void;
    loadMoreChildren(parentId: ResourceId): void;
    reload(): void;
    retry(parentId?: ResourceId): void;
    invalidate(parentId?: ResourceId): void;
    cancelChildren(parentId: ResourceId): void;
    resume(): void;
    suspend(): void;
    dispose(): void;
}

// RequestCoordinatorOptions: interface (type-only export)
export interface RequestCoordinatorOptions<T> {
    readonly source: ResourceSource<T>;
    readonly createAbortHandle: () => AbortHandle;
    readonly query?: CollectionQuery;
    readonly childPageSize?: number;
}

// ResourceGroup: interface (type-only export)
export interface ResourceGroup {
    readonly key: ResourceGroupKey;
    readonly label: string;
    readonly hasChildren?: boolean;
}

// ResourceGroupChildrenPage: interface (type-only export)
export interface ResourceGroupChildrenPage<T> {
    readonly items: readonly ResourceGroupItem<T>[];
    readonly nextCursor?: string;
}

// ResourceGroupChildrenRequest: interface (type-only export)
export interface ResourceGroupChildrenRequest {
    readonly groupKey: ResourceGroupKey;
    readonly snapshot: string;
    readonly cursor?: string;
}

// ResourceGroupChildrenResult: type (type-only export)
export type ResourceGroupChildrenResult<T> = ({
    readonly status: 'available';
} & ResourceGroupChildrenPage<T>) | {
    readonly status: 'expired';
};

// ResourceGroupItem: type (type-only export)
export type ResourceGroupItem<T> = {
    readonly kind: 'group';
    readonly group: ResourceGroup;
} | {
    readonly kind: 'resource';
    readonly record: ResourceRecord<T>;
};

// ResourceGroupKey: type (type-only export)
export type ResourceGroupKey = string;

// ResourceGroupPage: interface (type-only export)
export interface ResourceGroupPage {
    readonly groups: readonly ResourceGroup[];
    readonly nextCursor?: string;
    readonly matchingGroupCount?: number;
    readonly snapshot: string;
}

// ResourceId: type (type-only export)
export type ResourceId = string;

// ResourceRecord: interface (type-only export)
export interface ResourceRecord<T> {
    readonly id: ResourceId;
    readonly value: T;
    readonly parentId?: ResourceId;
    readonly hasChildren?: boolean;
}

// ResourceSource: interface (type-only export)
export interface ResourceSource<T> {
    readonly capabilities: SourceCapabilities;
    readonly grouped?: GroupedResourceSource<T>;
    loadRoots(query: CollectionQuery, signal: AbortSignalLike): Promise<CollectionPage<T>>;
    previewGroupSelection?(request: GroupSelectionPreviewRequest, signal: AbortSignalLike): Promise<GroupSelectionPreview>;
    revalidateGroupAction?(request: GroupActionRevalidationRequest, signal: AbortSignalLike): Promise<GroupActionRevalidation>;
    executeGroupAction?(request: GroupActionRevalidationRequest, signal: AbortSignalLike): Promise<GroupActionExecution>;
    loadChildren?(parentId: ResourceId, query: CollectionQuery, signal: AbortSignalLike): Promise<CollectionPage<T>>;
}

// RovingKeyOptions: interface (type-only export)
export interface RovingKeyOptions {
    key: string;
    index: number;
    count: number;
    orientation: 'vertical' | 'horizontal';
    wrap: boolean;
    isDisabled?: (index: number) => boolean;
    skipDisabled?: boolean;
}

// SelectAllScope: interface (type-only export)
export interface SelectAllScope {
    readonly page: readonly ResourceId[];
    readonly loaded: readonly ResourceId[];
}

// SelectionContext: interface (type-only export)
export interface SelectionContext<T> {
    readonly policy: SelectionPolicy;
    readonly records: readonly ResourceRecord<T>[];
    readonly isDisabled?: (id: ResourceId) => boolean;
}

// SelectionPolicy: interface (type-only export)
export interface SelectionPolicy {
    readonly mode: 'none' | 'single' | 'multiple';
    readonly selectAllScope: 'visible' | 'page' | 'loaded' | 'allMatching';
    readonly hierarchyPolicy: 'independent' | 'cascade';
    readonly retention: 'clearOnQueryChange' | 'retainIds';
}

// SelectionState: interface (type-only export)
export interface SelectionState {
    readonly selected: ReadonlySet<ResourceId>;
    readonly anchor?: ResourceId;
}

// SortColumn: interface (type-only export)
export interface SortColumn<T> {
    readonly value: (value: T) => unknown;
    readonly compare?: (a: unknown, b: unknown) => number;
}

// SortRule: interface (type-only export)
export interface SortRule {
    readonly columnId: string;
    readonly direction: 'asc' | 'desc';
}

// SourceCapabilities: interface (type-only export)
export interface SourceCapabilities {
    readonly textSearch: boolean;
    readonly filtering: boolean;
    readonly sorting: boolean;
    readonly paging: readonly PageKind[];
    readonly totalCount: boolean;
    readonly matchingCount: boolean;
    readonly selectAllMatching?: boolean;
}

// TargetState: interface (type-only export)
export interface TargetState<T> {
    readonly status: LoadStatus;
    readonly items: readonly ResourceRecord<T>[];
    readonly itemsQuery?: CollectionQuery;
    readonly nextCursor?: string;
    readonly totalCount?: number;
    readonly matchingCount?: number;
    readonly error?: unknown;
    readonly continuationFailed?: boolean;
    readonly stale: boolean;
    readonly invalidated?: boolean;
    readonly dropped: readonly ResourceId[];
}

// ToggleSortOptions: interface (type-only export)
export interface ToggleSortOptions {
    readonly additive?: boolean;
}

// TreeKeyItem: interface (type-only export)
export interface TreeKeyItem {
    readonly depth: number;
    readonly expandable: boolean;
    readonly expanded: boolean;
}

// TreeKeyOptions: interface (type-only export)
export interface TreeKeyOptions {
    readonly key: string;
    readonly index: number;
    readonly count: number;
    readonly item: (index: number) => TreeKeyItem;
    readonly pageItems?: number;
}

// TreeKeyResult: type (type-only export)
export type TreeKeyResult = {
    readonly focus: number;
} | {
    readonly expand: number;
} | {
    readonly collapse: number;
};

// Typeahead: interface (type-only export)
export interface Typeahead {
    match(char: string, labels: readonly string[], index: number, isDisabled?: (index: number) => boolean): number | undefined;
    matchAt(char: string, count: number, labelAt: (index: number) => string, index: number, isDisabled?: (index: number) => boolean): number | undefined;
}

// TypeaheadOptions: interface (type-only export)
export interface TypeaheadOptions {
    timeoutMs?: number;
    now: () => number;
}

// UnsupportedQueryError: class
export declare class UnsupportedQueryError extends Error {
    readonly part: 'text' | 'filter' | 'sort' | 'page';
    constructor(part: 'text' | 'filter' | 'sort' | 'page', detail: string);
}

// changeComparisonJoin: function
export declare function changeComparisonJoin(accepted: FilterExpression | undefined, projection: GroupedComparisonProjection | undefined, path: readonly number[], join: FilterJoin): GroupedComparisonEdit;

// checkQuery: function
export declare function checkQuery(query: CollectionQuery, capabilities: SourceCapabilities): void;

// chipValue: function
export declare function chipValue(kind: ChipValueKind, input: string): string | number | undefined;

// chipsToFilter: function
export declare function chipsToFilter(chips: readonly FilterChip[], join?: FilterJoin): FilterExpression | undefined;

// classifyPageGroups: function
export declare function classifyPageGroups<T, Key extends string>(page: readonly ResourceRecord<T>[], classify: (record: ResourceRecord<T>) => Key, isEligible: (record: ResourceRecord<T>) => boolean): readonly ClassifiedPageGroup<Key>[];

// cloneQuery: function
export declare function cloneQuery(query: CollectionQuery): CollectionQuery;

// compareValues: function
export declare function compareValues(a: unknown, b: unknown): number;

// createComparator: function
export declare function createComparator<T>(rules: readonly SortRule[], columns: Readonly<Record<string, SortColumn<T>>>): (a: T, b: T) => number;

// createComparisonGroup: function
export declare function createComparisonGroup(accepted: FilterExpression | undefined, projection: GroupedComparisonProjection | undefined, { start, count, join, }: {
    readonly start: number;
    readonly count: number;
    readonly join: FilterJoin;
}): ComparisonGroupCreation;

// createGroupedRequestCoordinator: function
export declare function createGroupedRequestCoordinator<T>({ source, capabilities, createAbortHandle, query: initial, }: GroupedRequestCoordinatorOptions<T>): GroupedRequestCoordinator<T>;

// createMoveIndex: function
export declare function createMoveIndex(records: readonly ResourceRecord<unknown>[]): MoveIndex;

// createRequestCoordinator: function
export declare function createRequestCoordinator<T>(options: RequestCoordinatorOptions<T>): RequestCoordinator<T>;

// createTypeahead: function
export declare function createTypeahead({ timeoutMs, now }: TypeaheadOptions): Typeahead;

// currentCursor: function
export declare function currentCursor(pages: CursorPages): string | undefined;

// deselect: function
export declare function deselect<T>(state: SelectionState, id: ResourceId, context: SelectionContext<T>): SelectionState;

// deselectIds: function
export declare function deselectIds<T>(state: SelectionState, ids: readonly ResourceId[], context: SelectionContext<T>): SelectionState;

// evaluateFilter: function
export declare function evaluateFilter<T>(expression: FilterExpression, value: T, access: FilterAccess<T>): boolean;

// executeGroupAction: function
export declare function executeGroupAction(source: Pick<ResourceSource<unknown>, 'executeGroupAction'>, input: GroupActionRevalidationInput, signal: AbortSignalLike): Promise<GroupActionExecutionResult>;

// filterEquals: function
export declare function filterEquals(a: FilterExpression | undefined, b: FilterExpression | undefined): boolean;

// filterToChips: function
export declare function filterToChips(filter: FilterExpression | undefined): FilterTokens | undefined;

// hierarchyPositions: function
export declare function hierarchyPositions(items: readonly PositionedItem[], options?: PositionOptions): HierarchyPosition[];

// matchesTokens: function
export declare function matchesTokens(tokens: readonly string[], searchable: readonly string[]): boolean;

// moveGroupedOperand: function
export declare function moveGroupedOperand(accepted: FilterExpression | undefined, projection: GroupedComparisonProjection | undefined, path: GroupedComparisonPath, direction: 'previous' | 'next'): GroupedComparisonEdit;

// nextCursorPage: function
export declare function nextCursorPage(pages: CursorPages, nextCursor: string | undefined): CursorPages;

// nextGridCell: function
export declare function nextGridCell(options: GridKeyOptions): GridCell | undefined;

// nextRovingIndex: function
export declare function nextRovingIndex(options: RovingKeyOptions): number | undefined;

// nextTreeItem: function
export declare function nextTreeItem(options: TreeKeyOptions): TreeKeyResult | undefined;

// normalizeText: function
export declare function normalizeText(text: string): string;

// pageWindow: function
export declare function pageWindow(current: number, count: number): PageControl[];

// parsePreferences: function
export declare function parsePreferences(input: unknown): PreferencesResult;

// planExpansion: function
export declare function planExpansion(nodes: Iterable<ExpansionNode>, expanded: ReadonlySet<ResourceId>, options: ExpansionPlanOptions): ExpansionPlan;

// previewGroupSelection: function
export declare function previewGroupSelection(source: Pick<ResourceSource<unknown>, 'previewGroupSelection'>, request: GroupSelectionPreviewRequest, signal: AbortSignalLike): Promise<GroupSelectionPreview>;

// previousCursorPage: function
export declare function previousCursorPage(pages: CursorPages): CursorPages;

// projectCollection: function
export declare function projectCollection<T>(input: ProjectionInput<T>): Projection<T>;

// projectGroupedComparisons: function
export declare function projectGroupedComparisons(filter: FilterExpression | undefined): GroupedComparisonProjection | undefined;

// projectLoaded: function
export declare function projectLoaded<T>(state: Pick<CoordinatorState<T>, 'roots' | 'children'>, expanded: ReadonlySet<ResourceId>, options?: {
    readonly childrenLoadable?: boolean;
}): ProjectedRow<T>[];

// projectLoadedGroups: function
export declare function projectLoadedGroups<T>({ query, root, children, expanded, }: GroupedProjectionInput<T>): ProjectedGroupRow<T>[];

// queriesEqual: function
export declare function queriesEqual(a: CollectionQuery, b: CollectionQuery): boolean;

// removeComparisonGroup: function
export declare function removeComparisonGroup(accepted: FilterExpression | undefined, projection: GroupedComparisonProjection | undefined, path: GroupedComparisonPath): ComparisonGroupRemoval;

// removeGroupedComparison: function
export declare function removeGroupedComparison(accepted: FilterExpression | undefined, projection: GroupedComparisonProjection | undefined, path: GroupedComparisonPath): GroupedComparisonRemoval;

// replaceFilterExpressionAt: function
export declare function replaceFilterExpressionAt(accepted: FilterExpression | undefined, { basis, path }: FilterExpressionAddress, replacement: FilterExpression): FilterExpressionEdit;

// replaceGroupedComparison: function
export declare function replaceGroupedComparison(accepted: FilterExpression | undefined, projection: GroupedComparisonProjection | undefined, path: GroupedComparisonPath, chip: FilterChip): GroupedComparisonEdit;

// retainOnQueryChange: function
export declare function retainOnQueryChange<T>(state: SelectionState, previous: CollectionQuery, next: CollectionQuery, context: SelectionContext<T>): SelectionState;

// revalidateGroupAction: function
export declare function revalidateGroupAction(source: Pick<ResourceSource<unknown>, 'revalidateGroupAction'>, input: GroupActionRevalidationInput, signal: AbortSignalLike): Promise<GroupActionRevalidationResult>;

// scopesEqual: function
export declare function scopesEqual(a: CollectionQuery, b: CollectionQuery): boolean;

// searchTokens: function
export declare function searchTokens(text: string): string[];

// select: function
export declare function select<T>(state: SelectionState, id: ResourceId, context: SelectionContext<T>): SelectionState;

// selectAll: function
export declare function selectAll<T>(state: SelectionState, scope: SelectAllScope, context: SelectionContext<T>): SelectionState;

// selectIds: function
export declare function selectIds<T>(state: SelectionState, ids: readonly ResourceId[], context: SelectionContext<T>): SelectionState;

// selectRange: function
export declare function selectRange<T>(state: SelectionState, target: ResourceId, orderedIds: readonly ResourceId[], context: SelectionContext<T>): SelectionState;

// summarizeClassifiedPageGroup: function
export declare function summarizeClassifiedPageGroup(state: SelectionState, group: ClassifiedPageGroup<string>, context: SelectionContext<unknown>): ClassifiedPageSelection;

// toggleClassifiedPageGroup: function
export declare function toggleClassifiedPageGroup(state: SelectionState, group: ClassifiedPageGroup<string>, context: SelectionContext<unknown>): SelectionState;

// toggleSort: function
export declare function toggleSort(rules: readonly SortRule[], columnId: string, options?: ToggleSortOptions): SortRule[];

// ungroupComparisonGroup: function
export declare function ungroupComparisonGroup(accepted: FilterExpression | undefined, projection: GroupedComparisonProjection | undefined, path: GroupedComparisonPath): ProposedGroupedComparison | GroupedComparisonRefusal;

// validateHierarchy: function
export declare function validateHierarchy(records: Iterable<ResourceRecord<unknown>>): HierarchyViolation[];

// validateMove: function
export declare function validateMove(records: readonly ResourceRecord<unknown>[], ids: readonly ResourceId[], target: ResourceId | null): MoveRefusal | undefined;

// validatePlacement: function
export declare function validatePlacement(records: readonly ResourceRecord<unknown>[], id: ResourceId, placement: Placement, order: readonly ResourceId[]): MoveRefusal | undefined;
```

Unexported types they use:

```ts
// @wolfmcnally/hielo-core/dist/filter/chips.d.ts#Compare
type Compare = Extract<FilterExpression, {
    kind: 'compare';
}>;

// @wolfmcnally/hielo-core/dist/filter/chips.d.ts#ComparisonGroup
type ComparisonGroup = Extract<FilterExpression, {
    readonly kind: FilterJoin;
}>;

// @wolfmcnally/hielo-core/dist/filter/chips.d.ts#GroupedComparisonRefusal
type GroupedComparisonRefusal = {
    readonly status: 'unsupported' | 'stale' | 'invalid-path';
};

// @wolfmcnally/hielo-core/dist/filter/chips.d.ts#ProposedGroupedComparison
type ProposedGroupedComparison = {
    readonly status: 'proposed';
    readonly filter: FilterExpression;
};

// @wolfmcnally/hielo-core/dist/selection/classified-page.d.ts#ClassifiedPageGroup
export interface ClassifiedPageGroup<Key extends string> {
    readonly key: Key;
    readonly memberIds: readonly ResourceId[];
    readonly eligibleIds: readonly ResourceId[];
}
```
