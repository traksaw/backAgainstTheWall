// The signed-in user as the browser receives it from /api/auth/me. JSON has no
// ObjectId, so _id arrives as a string - IUser (models/User.ts) is the
// server-side document, where _id is still an ObjectId.
export interface AuthUser {
  _id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  zip_code?: string;
  occupation_status?: string;
  emailVerified: boolean;
}

export interface User {
  _id: string;
  email: string;
  first_name: string;
  last_name: string;
  emailVerified: boolean;
}

export interface Profile {
  first_name: string;
  last_name: string;
}

export interface UserProfile {
  first_name: string;
  last_name: string;
}
