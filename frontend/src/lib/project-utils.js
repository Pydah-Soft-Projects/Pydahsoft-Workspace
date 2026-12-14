export function projectCodeClass() {
  return "border-border bg-muted/60 text-foreground/85"
}

export function formatDate(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)
}

export function isOverdue(deadline, status) {
  if (!deadline) return false
  if (status === "Completed" || status === "Cancelled") return false
  const date = new Date(deadline)
  if (Number.isNaN(date.getTime())) return false
  return date.getTime() < Date.now()
}

export const DEV_STAGE_PRESETS = ["Started", "Progressing", "Testing"]

export function isPresetStage(value) {
  return DEV_STAGE_PRESETS.includes(value)
}

export function getExplicitDevelopers(entity) {
  if (!entity) return []
  const seen = new Set()
  const list = []
  const addDev = (dev) => {
    if (!dev || typeof dev !== "object") return
    const id = String(dev._id || "")
    if (!id || seen.has(id)) return
    seen.add(id)
    list.push(dev)
  }
  if (Array.isArray(entity.assignedDevelopers)) {
    entity.assignedDevelopers.forEach(addDev)
  }
  if (entity.assignedDeveloper) {
    addDev(entity.assignedDeveloper)
  }
  return list
}

export function getEffectiveDevelopers(entity) {
  const explicit = getExplicitDevelopers(entity)
  if (explicit.length > 0) return explicit

  const team = entity?.assignedTeam
  if (!team || typeof team !== "object") return []

  const seen = new Set()
  const list = []
  const addDev = (dev) => {
    if (!dev || typeof dev !== "object") return
    const id = String(dev._id || "")
    if (!id || seen.has(id)) return
    seen.add(id)
    list.push(dev)
  }
  if (team.teamLead) addDev(team.teamLead)
  if (Array.isArray(team.members)) team.members.forEach(addDev)
  return list
}

export function formatDeveloperNames(entity, maxNames = 2) {
  const devs = getEffectiveDevelopers(entity)
  if (devs.length === 0) return "Unassigned"
  const names = devs.map((d) => d.name).filter(Boolean)
  if (names.length === 0) return "Unassigned"
  if (names.length <= maxNames) return names.join(", ")
  return `${names.slice(0, maxNames).join(", ")} +${names.length - maxNames}`
}
