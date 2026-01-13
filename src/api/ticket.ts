import { checkTicket as checkTicketSupabase, updateTicketPass } from '../supabase/ticket'

export async function checkTicket(tid: string) {
  const result = await checkTicketSupabase(tid)
  return result
}

export async function getNotPurchasedTickets(sc_id: string) {
  return []
}

export async function updateTicket(t_id: string, seat: string, passed: boolean) {
  const result = await updateTicketPass(t_id, seat, passed)
  return result
}