import { Ec2Instance, Ec2State, InstanceAction } from './instance.model';

/** Shared presentation helpers for the directory and the existing dialogs. */
export function instanceStatusLabel(state: Ec2State): string {
  return {
    running: 'Running',
    stopped: 'Stopped',
    pending: 'Starting',
    'shutting-down': 'Shutting Down',
    stopping: 'Stopping',
    terminated: 'Terminated',
  }[state];
}

export function instanceActionLabel(action: InstanceAction): string {
  return { start: 'Start', stop: 'Stop', reboot: 'Reboot', terminate: 'Terminate' }[action];
}

export function primaryInstanceAction(instance: Ec2Instance): InstanceAction | null {
  if (instance.state === 'stopped' && instance.permittedActions.includes('start')) return 'start';
  if (instance.state === 'running' && instance.permittedActions.includes('stop')) return 'stop';
  return null;
}

/** UI hint only; the API Gateway/Lambda backend must authorize each action again. */
export function canPerformInstanceAction(
  instance: Ec2Instance,
  action: InstanceAction,
  isAnyInstanceBusy: boolean,
): boolean {
  if (
    isAnyInstanceBusy ||
    instance.protectedReason ||
    !instance.permittedActions.includes(action)
  ) {
    return false;
  }
  return action === 'start' ? instance.state === 'stopped' : instance.state === 'running';
}
