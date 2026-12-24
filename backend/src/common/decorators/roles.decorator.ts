import { SetMetadata } from '@nestjs/common';

export type AppRole = 'patient' | 'doctor' | 'admin';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
