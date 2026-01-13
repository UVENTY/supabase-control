import { useCallback, useEffect, useState } from 'react';
import './App.css';
import Login from './containers/login';
import Search from './containers/search';
import { getUser } from './api/auth';
import getEvent from './api/event';
import { checkTicket, updateTicket } from './api/ticket';
import { vibrate } from './utils/vibration';

function App() {
  const [ searchType, setSearchType ] = useState<'scan' | 'input'>('scan')
  const [ user, setUser ] = useState<any>(null)
  const [ event, setEvent ] = useState<any>(null)
  const [ loading, setLoading ] = useState(false)
  const [ ticket, setTicket ] = useState<any>(null)
  const [ currentSearch, setCurrentSearch ] = useState<string>('')

  const onLogin = useCallback(async (data: any) => {
    localStorage.setItem('token', data.token || 'supabase-session')
    localStorage.setItem('u_hash', data.u_hash || 'supabase-session')
    const response = await getUser()

    const userId = data?.user?.u_id || data?.user?.id_user || data?.user?.id
    const user = response.data?.user?.[userId] || data?.user
    setUser(user)
  }, [])

  useEffect(() => {
    const eventId = user?.sc_id

    if (!eventId) {
      setEvent(null)
      return
    }
    getEvent(eventId).then(setEvent)

  }, [user?.sc_id])

  const handleSearch = (value: string) => {

    const cleanValue = value.trim()
    
    const parts = cleanValue.split(';')
    let id
    let seatId: any
    const ticket: any = { id:seatId }
    if (parts.length === 1) {

      id = cleanValue
    } else {

      const [hallId, category, row, seat, partId] = parts
      id = partId || cleanValue 
      ticket.id = [hallId, category, row, seat].join(';')
      ticket.row = row
      ticket.seat = seat
    }
    
    setLoading(true)
    setCurrentSearch(cleanValue)
    checkTicket(id).then(({ data, code, error }) => {
      if (code === '200' && data) {

        const passed = data?.pass === '1' || data?.pass === true

        const seatId = ticket.id || data?.id_seat
        setTicket({ 
          ...ticket, 
          status: passed ? undefined : 'success', 
          message: passed ? 'Scanned' : 'Valid', 
          t_id: data?.t_id || data?.id_trip, 
          id_seat: seatId, 
          row: data?.row || ticket.row, 
          seat: data?.seat || ticket.seat, 
          section: data?.section || ticket.section, 
          passed 
        })
      } else {
        setTicket({ status: 'error', message: (error as any)?.message || 'Not found' })
      }
      setLoading(false)
    }).catch((error) => {
      console.error('Error checking ticket:', error)
      setTicket({ status: 'error', message: 'Error checking ticket' })
      setLoading(false)
    })
  }

  const handleTogglePassed = useCallback(async (ticket: any, onSuccess?: () => void) => {
    setLoading(true)
    try {
      const response = await updateTicket(ticket.t_id, ticket.id_seat, !ticket.passed)
      if (response.code === '200' || response.data?.code === '200') {
        setTicket((prev: any) => ({
          ...prev,
          status: ticket.passed ? 'success' : undefined,
          message: !ticket.passed ? 'Scanned' : 'Valid',
          passed: !ticket.passed
        }))
        onSuccess?.()
      } else {
        try {
          vibrate([100, 50, 100])
        } catch (e) {

        }
      }
    } catch (error) {

      try {
        vibrate([100, 50, 100])
      } catch (e) {

      }
    } finally {
      setLoading(false)
    }
  }, [])

  return (
    <>
      {!user ?
        <Login
          onSuccess={onLogin}
        /> :
        <Search
          eventId={user && (user.sc_id !== null && user.sc_id !== undefined) ? String(user.sc_id) : 'ALL'}
          username={user?.u_name}
          ticket={ticket}
          isLoading={loading}
          searchType={searchType}
          currentSearch={currentSearch}
          setSearhType={type => {
            setTicket(null)
            setSearchType(type)
          }}
          togglePassed={handleTogglePassed}
          search={handleSearch}
          setTicket={setTicket}
        />
      }
    </>
  );
}

export default App;
