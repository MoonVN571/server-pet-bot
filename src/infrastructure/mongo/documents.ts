/** Entities are stored under their own id, as `_id`. */
export type Document<T extends { id: string }> = Omit<T, 'id'> & { _id: string };

export function toDocument<T extends { id: string }>({ id, ...rest }: T): Document<T> {
  return { _id: id, ...rest };
}

export function fromDocument<T extends { id: string }>({ _id, ...rest }: Document<T>): T {
  return { id: _id, ...rest } as unknown as T;
}
