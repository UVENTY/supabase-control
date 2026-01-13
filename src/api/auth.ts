import { signIn, getCurrentUser } from '../supabase/auth'

export async function getTokens(auth_hash: string) {
  return { token: null, u_hash: null }
}

export async function getUser(id?: number) {
  const { data: user, error } = await getCurrentUser()
  if (error || !user) {
    return { data: null }
  }

  return {
    data: {
      user: {
        [user.id_user || user.id]: {
          u_id: user.id_user || user.id,
          u_name: user.name || user.email,
          u_role: user.id_role || user.role,
          sc_id: user.id_schedule || null, 
          ...user
        }
      }
    }
  }
}

export default async function login(params: FormData) {
  const login = params.get('login') as string
  const password = params.get('password') as string
  
  if (!login || !password) {
    throw new Error('Login and password are required')
  }

  const { data, error } = await signIn({ 
    email: login, 
    password 
  })

  if (error) {
    throw new Error((error as any)?.message || 'Login failed')
  }

  if (!data) {
    throw new Error('Login failed: no data returned')
  }

  const userData = (data as any).userData
  const user = userData || data.user
  
  const userRole = user?.id_role || user?.role || userData?.id_role
  const roleNum = typeof userRole === 'string' ? parseInt(userRole, 10) : userRole
    
  if (!user || roleNum !== 6) {
    throw new Error('wrong role, access denied')
  }

  return {
    token: 'supabase-session', 
    u_hash: 'supabase-session', 
    user: {
      u_id: user.id_user || user.id,
      u_name: user.name || user.email,
      u_role: user.id_role,
      sc_id: user.sc_id || null,
      ...user
    }
  }
}