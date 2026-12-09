export type MemberRole = 'owner' | 'admin' | 'member';

export type TeamOut = {
  id: string;
  name: string;
  description: string;
  owner_id: string;
};

export type TeamCreate = {
  name: string;
  description?: string;
};

export type MemberOut = {
  user_id: string;
  full_name: string;
  role: MemberRole;
};

export type MemberAdd = {
  user_id: string;
  role?: MemberRole;
};