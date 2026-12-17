import { Ec2Instance, InstanceAction } from './instance.model';

export type DirectoryStateFilter = 'all' | 'running' | 'stopped' | 'transitioning';
export type DirectorySort = 'name' | 'state' | 'account';

export interface InstanceDirectoryFilters {
  readonly search: string;
  readonly account: string;
  readonly state: DirectoryStateFilter;
  readonly sort: DirectorySort;
}

export const DEFAULT_INSTANCE_DIRECTORY_FILTERS: InstanceDirectoryFilters = {
  search: '',
  account: 'all',
  state: 'all',
  sort: 'name',
};

export interface InstanceActionRequest {
  readonly instance: Ec2Instance;
  readonly action: InstanceAction;
}
