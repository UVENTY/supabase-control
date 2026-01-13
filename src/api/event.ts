import { getScheduleById } from '../supabase/schedule'

export default async function getEvent(id: number | string) {
  const { data: event, error } = await getScheduleById(id)
  if (error || !event) {
    console.warn('Could not load event details:', (error as any)?.message || 'Event not found')
    return { id }
  }
  return { 
    id: event.id_schedule || id, 
    ...event 
  }
}