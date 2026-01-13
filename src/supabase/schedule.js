import { supabase } from './client'

export async function getSchedules(filters = {}) {
  try {
    let query = supabase
      .from('schedule')
      .select(`
        *,
        stadium:stadium!id_stadium(*),
        tournament:tournament!id_tournament(*)
      `)
      .eq('active', true)
      .gte('start_datetime', new Date().toISOString())
      .order('start_datetime', { ascending: true })

    if (filters.stadium) {
      query = query.eq('id_stadium', filters.stadium)
    }
    if (filters.tournament) {
      query = query.eq('id_tournament', filters.tournament)
    }

    const { data, error } = await query

    if (error) throw error

    const processedData = data?.map(item => ({
      ...item,
      datetime: item.start_datetime?.split('+')[0] || item.start_datetime
    }))

    return { data: processedData, error: null }
  } catch (error) {
    console.error('Get schedules error:', error)
    return { data: null, error }
  }
}

export async function getScheduleById(id) {
  try {
    const { data, error } = await supabase
      .from('schedule')
      .select(`
        *,
        stadium:stadium!id_stadium(*),
        tournament:tournament!id_tournament(*)
      `)
      .eq('id_schedule', id)
      .single()

    if (error) throw error

    if (data) {
      data.datetime = data.start_datetime?.split('+')[0] || data.start_datetime
    }

    return { data, error: null }
  } catch (error) {
    console.error('Get schedule by id error:', error)
    return { data: null, error }
  }
}

export async function createSchedule(scheduleData) {
  try {
    if (!scheduleData.team1 || !scheduleData.team2) {
      throw new Error('Team1 and Team2 are required')
    }

    const { data, error } = await supabase
      .from('schedule')
      .insert({
        team1: scheduleData.team1,
        team2: scheduleData.team2,
        id_stadium: scheduleData.stadium,
        id_tournament: scheduleData.tournament,
        start_datetime: scheduleData.datetime,
        duration: scheduleData.duration,
        only_date: scheduleData.only_date || false,
        top: scheduleData.top || false,
        time_zone: scheduleData.time_zone || '+03:00',
        currency: scheduleData.currency,
        stripe_account: scheduleData.stripe_account,
        active: true,
        options: scheduleData.options || {}
      })
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Create schedule error:', error)
    return { data: null, error }
  }
}

export async function updateSchedule(id, updates) {
  try {
    const { data, error } = await supabase
      .from('schedule')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id_schedule', id)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Update schedule error:', error)
    return { data: null, error }
  }
}

export async function deleteSchedule(id) {
  try {
    const { data, error } = await supabase
      .from('schedule')
      .update({ active: false })
      .eq('id_schedule', id)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Delete schedule error:', error)
    return { data: null, error }
  }
}

