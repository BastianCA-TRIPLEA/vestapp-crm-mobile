export interface UserRole {
  id: string;
  name: string;
}

export interface UserPermission {
  id: string;
  name: string;
}

export interface UserProject {
  id: string;
  name: string;
}

export interface UserEntity {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: UserRole[];
  permissions: UserPermission[];
  isOwner: boolean;
  owner: { id: string; name: string } | null;
  projects: UserProject[];
  company: { id: string; name: string } | null;
}

export interface BackendAuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserEntity;
}

export interface AuthState {
  user: UserEntity | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
