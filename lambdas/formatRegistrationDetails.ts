const asText = (value: unknown): string | undefined => {
  if (value instanceof URL) return value.toString()
  if (typeof value === "string" && value.length > 0) return value
  return undefined
}

const asYesNo = (value: unknown): string | undefined => {
  if (typeof value !== "boolean") return undefined
  return value ? "yes" : "no"
}

export const formatRegistrationDetails = (registration: Record<string, unknown>): string => {
  const lines: string[] = []
  const add = (label: string, value: string | undefined) => {
    if (value !== undefined) lines.push(`${label}: ${value}`)
  }

  add("Name", asText(registration.name))
  add("Email", asText(registration.email))
  add("Pronouns", asText(registration.pronouns))
  add("Profile photo", asText(registration.photo))
  add("Homepage", asText(registration.homepage))
  add("Mastodon", asText(registration.mastodon))
  add("LinkedIn", asText(registration.linkedin))
  add("Matrix", asText(registration.matrix))
  add("GitHub", asText(registration.github))
  add("Public profile", registration.publicProfile === false ? "no" : "yes")
  add("Code of Conduct accepted", asYesNo(registration.codeOfConductAccepted))
  add(
    "Travel party informed about Code of Conduct",
    asYesNo(registration.codeOfConductInformTravelParty),
  )
  add("Visa invitation letter requested", asYesNo(registration.needsInvitationLetter))

  return lines.join("\n")
}
