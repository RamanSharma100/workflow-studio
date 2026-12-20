export interface AppUserMetadata {
  full_name?: string;
  display_name?: string;
  organization?: string;
}

export interface AppUser {
  id: string;
  email: string;
  user_metadata?: AppUserMetadata;
  created_at?: string;
}

export interface AppSession {
  access_token: string;
  refresh_token: string;
  token_type?: string;
  expires_at?: number;
  user: AppUser;
}

export interface AuthResponsePayload {
  user: AppUser;
  session: AppSession;
}
