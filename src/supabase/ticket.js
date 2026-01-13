import { supabase } from './client'

export async function getTicketsBySchedule(scheduleId, filters = {}) {
  try {
    let query = supabase
      .from('ticket')
      .select(`
        *,
        trip:trip(*),
        order:order(*),
        schedule:schedule(*)
      `)
      .eq('id_schedule', scheduleId)

    if (filters.status) {
      query = query.eq('status', filters.status)
    }
    if (filters.availableOnly) {
      query = query.eq('status', 1).is('id_order', null)
    }

    const { data, error } = await query

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Get tickets error:', error)
    return { data: null, error }
  }
}

export async function getTicketsByTrip(tripId) {
  try {
    const { data, error } = await supabase
      .from('ticket')
      .select(`
        *,
        trip:trip(*),
        schedule:schedule(*)
      `)
      .eq('id_trip', tripId)

    if (error) throw error

    const grouped = data?.reduce((acc, ticket) => {
      const parts = ticket.id_seat?.split(';') || []
      if (parts.length >= 4) {
        const [, category, row, seat] = parts
        if (!acc[category]) acc[category] = {}
        if (!acc[category][row]) acc[category][row] = {}
        acc[category][row][seat] = ticket
      }
      return acc
    }, {})

    return { data: grouped || {}, error: null }
  } catch (error) {
    console.error('Get tickets by trip error:', error)
    return { data: null, error }
  }
}

export async function checkTicket(code) {
  try {
    const cleanCode = code ? String(code).trim() : ''
    
    if (!cleanCode) {
      return { 
        data: null, 
        error: { message: 'Ticket code is required', code: '400' } 
      }
    }
    
    const { data, error } = await supabase
      .from('ticket')
      .select(`
        *,
        order:order(*),
        schedule:schedule(*),
        trip:trip(*)
      `)
      .eq('code', cleanCode)
      .maybeSingle()

    if (error) {
      console.error('❌ Error fetching ticket:', error)
      
      if (error.code === 'PGRST116') {
        return { 
          data: null, 
          error: { message: 'Ticket not found', code: '404' } 
        }
      }
      throw error
    }
    
    if (!data) {
      console.log('❌ Ticket not found for code:', cleanCode)
      return { 
        data: null, 
        error: { message: 'Ticket not found', code: '404' } 
      }
    }

    const isPaid = data.status === 3 ||
      (data.id_order && data.order?.id_order_status === 2 && data.order?.pay_datetime)

    if (!isPaid) {
      return { 
        data: null, 
        code: '404',
        error: { message: 'Ticket not paid', code: '404' } 
      }
    }

    const formattedData = {
      status: data.status?.toString() || '0',
      b_state: data.order?.id_order_status?.toString() || '0', 
      b_payment_datetime: data.order?.pay_datetime || null,
      t_id: data.id_trip?.toString() || '', 
      pass: data.pass ? '1' : '0', 
      id_trip_seat: data.id_trip_seat,
      id_seat: data.id_seat,
      row: data.row,
      seat: data.seat,
      ...data 
    }

    return { 
      data: formattedData, 
      code: '200',
      error: null 
    }
  } catch (error) {
    console.error('Check ticket error:', error)
    return { data: null, error }
  }
}

export async function updateTicketPass(ticketId, seatId, passed) {
  try {
    const updateData = {
      pass: passed, 
      updated_at: new Date().toISOString()
    }
    
    if (passed) {
      updateData.pass_datetime = new Date().toISOString()
    }

    const { error } = await supabase
      .from('ticket')
      .update(updateData)
      .eq('id_trip', ticketId)
      .eq('id_seat', seatId)
      .select()
      .single()

    if (error) throw error
    
    return { 
      data: { code: '200' }, 
      code: '200',
      error: null 
    }
  } catch (error) {
    console.error('Update ticket pass error:', error)
    return { 
      data: null, 
      code: '500',
      error 
    }
  }
}

export async function getAvailableSeats(scheduleId, tripId) {
  try {
    const { data: tickets, error: ticketsError } = await supabase
      .from('ticket')
      .select('*')
      .eq('id_schedule', scheduleId)
      .eq('id_trip', tripId)

    if (ticketsError) throw ticketsError

    const { data: trip, error: tripError } = await supabase
      .from('trip')
      .select('*')
      .eq('id_trip', tripId)
      .single()

    if (tripError) throw tripError

    const seats_sold = {}
    const prices = trip.json?.price || []

    tickets?.forEach(ticket => {
      const parts = ticket.id_seat?.split(';') || []
      if (parts.length >= 4) {
        const [, category, row, seat] = parts
        if (!seats_sold[category]) seats_sold[category] = {}
        if (!seats_sold[category][row]) seats_sold[category][row] = {}

        const seatOptions = []
        if (ticket.tariff) {
          const priceIndex = prices.findIndex(p => 
            p.includes(ticket.tariff) && p.includes(ticket.currency)
          )
          seatOptions.push(priceIndex >= 0 ? priceIndex : null)
        }
        if (ticket.id_order) {
          seatOptions.push(2) 
        }
        const cartBooking = ticket.booking_limit
        if (cartBooking) {
          seatOptions.push(3) 
        }

        seats_sold[category][row][seat] = seatOptions
      }
    })

    return {
      data: {
        seats_sold,
        price: prices
      },
      error: null
    }
  } catch (error) {
    console.error('Get available seats error:', error)
    return { data: null, error }
  }
}

