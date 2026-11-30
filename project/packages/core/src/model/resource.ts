/**
 * A stable, provider-defined resource identity. Never a visible array index. Namespace it
 * when the same key can occur in two providers or collections.
 */
export type ResourceId = string;

/** One resource as the collection engine sees it. */
export interface ResourceRecord<T> {
  readonly id: ResourceId;
  readonly value: T;
  /** The parent's identity; omitted for a root. */
  readonly parentId?: ResourceId;
  /**
   * `true` when the resource has children, loaded or not; `false` when it has none; omitted
   * when unknown, which is normal for remote trees.
   */
  readonly hasChildren?: boolean;
}
