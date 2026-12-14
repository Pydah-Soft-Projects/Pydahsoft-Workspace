const CODE_STYLES = [
  "border-[#a9ece6] bg-[#eff9f7] text-[#00796f] dark:border-[#00c5b5]/30 dark:bg-[#00c5b5]/12 dark:text-[#19d6c6]",
  "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300",
  "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-400/10 dark:text-indigo-300",
  "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300",
  "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300",
  "border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-400/25 dark:bg-cyan-400/10 dark:text-cyan-300",
]

function hashCode(value = "") {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash)
}

export function projectCodeClass(code) {
  return CODE_STYLES[hashCode(String(code || "PRJ")) % CODE_STYLES.length]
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
