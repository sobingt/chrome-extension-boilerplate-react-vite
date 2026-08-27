import { useSyncExternalStore } from 'react';
import type { BaseStorageType } from '@extension/storage';

type WrappedPromise = ReturnType<typeof wrapPromise>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const storageMap: Map<BaseStorageType<any>, WrappedPromise> = new Map();
/**
 * Storages that have yielded a value at least once. Tracked per storage rather
 * than per component so a later legitimate `null` is not mistaken for
 * "still loading" and re-suspended.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const settledStorages = new WeakSet<BaseStorageType<any>>();

const wrapPromise = <R,>(promise: Promise<R>) => {
  let status = 'pending';
  let result: R;

  const suspender = promise.then(
    r => {
      status = 'success';
      result = r;
    },
    e => {
      status = 'error';
      result = e;
    },
  );

  return {
    read() {
      switch (status) {
        case 'pending':
          throw suspender;
        case 'error':
          throw result;
        default:
          return result;
      }
    },
  };
};

export const useStorage = <
  Storage extends BaseStorageType<Data>,
  Data = Storage extends BaseStorageType<infer Data> ? Data : unknown,
>(
  storage: Storage,
) => {
  const _data = useSyncExternalStore<Data | null>(storage.subscribe, storage.getSnapshot);

  if (!storageMap.has(storage)) {
    storageMap.set(storage, wrapPromise(storage.get()));
  }

  if (_data || settledStorages.has(storage)) {
    storageMap.set(storage, { read: () => _data });
    settledStorages.add(storage);
  }

  return (_data ?? storageMap.get(storage)!.read()) as Exclude<Data, PromiseLike<unknown>>;
};
