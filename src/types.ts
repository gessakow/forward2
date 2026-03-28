export type Domain = 'Work' | 'Home'

export type TaskStatus = 'bigwin' | 'focus' | 'queue' | 'none'

export type Task = {
  id: string
  user_id: string
  text: string
  domain: Domain
  project: string
  status: TaskStatus
  done: boolean
  done_at: string | null
  created_at: string
  sort_order: number
}

export type Category = {
  id: string
  user_id: string
  name: string
  color_hex: string
  border_hex: string
  domain: Domain
  created_at: string
}
