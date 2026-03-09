import { useStreamStore } from '@/store/streamStore';

export const useStream = () => {
  const store = useStreamStore();
  return store;
};
