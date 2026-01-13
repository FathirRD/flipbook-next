export type AuditLog = {
  id: string
  actorId: string
  action: string
  entity: string
  entityId: string
  payload?: Record<string, unknown>
  createdAt: string
}
